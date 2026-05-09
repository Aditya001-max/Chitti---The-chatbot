import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import { v4 as uuidv4 } from "uuid";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Anthropic from "@anthropic-ai/sdk";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { Redis } from "@upstash/redis";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "20mb" }));

// ---------- Provider setup ----------
const geminiApiKey = process.env.GEMINI_API_KEY;
const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

if (!geminiApiKey && !anthropicApiKey) {
  console.error(
    "\n❌ Neither GEMINI_API_KEY nor ANTHROPIC_API_KEY is set in backend/.env"
  );
  console.error(
    "   Set at least one to run Chitti.\n" +
      "   Gemini key: https://aistudio.google.com/app/apikey\n" +
      "   Anthropic key: https://console.anthropic.com\n"
  );
  process.exit(1);
}

const genAI = geminiApiKey ? new GoogleGenerativeAI(geminiApiKey) : null;
const anthropic = anthropicApiKey
  ? new Anthropic({ apiKey: anthropicApiKey })
  : null;

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-2.5-flash";

function isClaudeModel(name) {
  return typeof name === "string" && name.startsWith("claude-");
}

function isGeminiModel(name) {
  return typeof name === "string" && name.startsWith("gemini-");
}

// ---------- Persistence (Upstash Redis) ----------
// If UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set, all chats and
// projects are persisted to Redis. Otherwise the server runs purely in-memory
// (state lost on restart — fine for local dev).
const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis =
  upstashUrl && upstashToken
    ? new Redis({ url: upstashUrl, token: upstashToken })
    : null;

let persistTimer = null;
function schedulePersist() {
  if (!redis) return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(async () => {
    persistTimer = null;
    try {
      await Promise.all([
        redis.set("chitti:chats", JSON.stringify(chats)),
        redis.set("chitti:projects", JSON.stringify(projects)),
      ]);
    } catch (err) {
      console.error("Redis persist failed:", err.message);
    }
  }, 500);
}

async function loadFromRedis() {
  if (!redis) {
    console.log("📦 Storage: in-memory (no Upstash configured)");
    return;
  }
  try {
    const [savedChats, savedProjects] = await Promise.all([
      redis.get("chitti:chats"),
      redis.get("chitti:projects"),
    ]);
    if (savedChats) {
      const parsed =
        typeof savedChats === "string" ? JSON.parse(savedChats) : savedChats;
      Object.assign(chats, parsed);
    }
    if (savedProjects) {
      const parsed =
        typeof savedProjects === "string"
          ? JSON.parse(savedProjects)
          : savedProjects;
      Object.assign(projects, parsed);
    }
    console.log(
      `📦 Storage: Upstash Redis (loaded ${
        Object.keys(chats).length
      } chats, ${Object.keys(projects).length} projects)`
    );
  } catch (err) {
    console.error("Redis load failed:", err.message);
    console.log("📦 Storage: falling back to in-memory");
  }
}

// ---------- Multer (in-memory, 10 MB limit) ----------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// ---------- In-memory chat store ----------
// chats[chatId] = {
//   id, title, createdAt,
//   messages: [{ role: 'user'|'model', text, ts }],
//   documentText: string|null,
//   documentName: string|null,
//   image: { data: base64, mimeType }|null,
//   imageName: string|null,
//   imageDataUrl: string|null   // cached for previews after reload
// }
const chats = {};

function createChat() {
  const id = uuidv4();
  chats[id] = {
    id,
    title: "New Chat",
    createdAt: Date.now(),
    messages: [],
    documentText: null,
    documentName: null,
    image: null,
    imageName: null,
    imageDataUrl: null,
    projectId: null,
  };
  return chats[id];
}

function publicChat(c) {
  return {
    id: c.id,
    title: c.title,
    createdAt: c.createdAt,
    messages: c.messages,
    documentName: c.documentName,
    imageName: c.imageName,
    imageDataUrl: c.imageDataUrl,
    hasImage: !!c.image,
    hasDocument: !!c.documentText,
    projectId: c.projectId || null,
  };
}

// ---------- Projects (in-memory) ----------
// projects[id] = {
//   id, name, color, createdAt,
//   instructions: string,         // system prompt for every chat in project
//   documents: [{ id, name, text, addedAt }]  // shared knowledge
// }
const projects = {};

function publicProject(p) {
  const chatCount = Object.values(chats).filter(
    (c) => c.projectId === p.id
  ).length;
  return {
    id: p.id,
    name: p.name,
    color: p.color,
    createdAt: p.createdAt,
    instructions: p.instructions || "",
    documents: (p.documents || []).map((d) => ({
      id: d.id,
      name: d.name,
      characters: d.text.length,
      addedAt: d.addedAt,
    })),
    chatCount,
  };
}

// ---------- Routes ----------

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", model: MODEL_NAME });
});

app.post("/api/chats", (_req, res) => {
  const chat = createChat();
  schedulePersist();
  res.json(publicChat(chat));
});

app.get("/api/chats", (req, res) => {
  const { projectId } = req.query;
  let items = Object.values(chats);
  if (projectId === "none") {
    items = items.filter((c) => !c.projectId);
  } else if (projectId) {
    items = items.filter((c) => c.projectId === projectId);
  }
  const list = items
    .map((c) => ({
      id: c.id,
      title: c.title,
      createdAt: c.createdAt,
      messageCount: c.messages.length,
      lastMessage:
        c.messages.length > 0
          ? c.messages[c.messages.length - 1].text.slice(0, 60)
          : null,
      hasDocument: !!c.documentText,
      hasImage: !!c.image,
      projectId: c.projectId || null,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(list);
});

// ---------- Projects routes ----------
app.get("/api/projects", (_req, res) => {
  const list = Object.values(projects)
    .map(publicProject)
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(list);
});

app.post("/api/projects", (req, res) => {
  const { name, color } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: "Project name is required" });
  }
  const id = uuidv4();
  projects[id] = {
    id,
    name: name.trim().slice(0, 60),
    color: color || "#1f2230",
    createdAt: Date.now(),
    instructions: "",
    documents: [],
  };
  schedulePersist();
  res.json(publicProject(projects[id]));
});

app.get("/api/projects/:id", (req, res) => {
  const project = projects[req.params.id];
  if (!project) return res.status(404).json({ error: "Project not found" });
  res.json(publicProject(project));
});

app.put("/api/projects/:id", (req, res) => {
  const project = projects[req.params.id];
  if (!project) return res.status(404).json({ error: "Project not found" });
  const { name, instructions, color } = req.body || {};
  if (typeof name === "string" && name.trim()) {
    project.name = name.trim().slice(0, 60);
  }
  if (typeof instructions === "string") {
    project.instructions = instructions.slice(0, 10000);
  }
  if (typeof color === "string") {
    project.color = color;
  }
  schedulePersist();
  res.json(publicProject(project));
});

app.delete("/api/projects/:id", (req, res) => {
  const project = projects[req.params.id];
  if (!project) return res.status(404).json({ error: "Project not found" });
  Object.values(chats).forEach((c) => {
    if (c.projectId === req.params.id) c.projectId = null;
  });
  delete projects[req.params.id];
  schedulePersist();
  res.json({ ok: true });
});

// Project knowledge — upload a doc shared by every chat in the project
app.post(
  "/api/projects/:id/documents",
  upload.single("file"),
  async (req, res) => {
    try {
      const project = projects[req.params.id];
      if (!project) return res.status(404).json({ error: "Project not found" });
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });

      const { mimetype, originalname, buffer } = req.file;
      let text = "";
      if (
        mimetype === "application/pdf" ||
        originalname.toLowerCase().endsWith(".pdf")
      ) {
        const data = await pdfParse(buffer);
        text = data.text;
      } else if (
        mimetype === "text/plain" ||
        originalname.toLowerCase().endsWith(".txt")
      ) {
        text = buffer.toString("utf-8");
      } else {
        return res
          .status(400)
          .json({ error: "Unsupported file type. Please upload PDF or TXT." });
      }

      if (!text.trim()) {
        return res.status(400).json({
          error:
            "The document appears to be empty or contains no extractable text.",
        });
      }

      project.documents = project.documents || [];
      const doc = {
        id: uuidv4(),
        name: originalname,
        text,
        addedAt: Date.now(),
      };
      project.documents.push(doc);
      schedulePersist();
      res.json({
        ok: true,
        document: { id: doc.id, name: doc.name, characters: text.length },
      });
    } catch (err) {
      console.error("Project document upload error:", err);
      res
        .status(500)
        .json({ error: "Failed to process document: " + err.message });
    }
  }
);

app.delete("/api/projects/:id/documents/:docId", (req, res) => {
  const project = projects[req.params.id];
  if (!project) return res.status(404).json({ error: "Project not found" });
  project.documents = (project.documents || []).filter(
    (d) => d.id !== req.params.docId
  );
  schedulePersist();
  res.json({ ok: true });
});

app.post("/api/chats/:id/project", (req, res) => {
  const chat = chats[req.params.id];
  if (!chat) return res.status(404).json({ error: "Chat not found" });
  const { projectId } = req.body || {};
  if (projectId && !projects[projectId]) {
    return res.status(400).json({ error: "Unknown project" });
  }
  chat.projectId = projectId || null;
  schedulePersist();
  res.json({ ok: true, projectId: chat.projectId });
});

app.get("/api/chats/:id", (req, res) => {
  const chat = chats[req.params.id];
  if (!chat) return res.status(404).json({ error: "Chat not found" });
  res.json(publicChat(chat));
});

app.delete("/api/chats/:id", (req, res) => {
  delete chats[req.params.id];
  schedulePersist();
  res.json({ ok: true });
});

app.delete("/api/chats", (_req, res) => {
  Object.keys(chats).forEach((k) => delete chats[k]);
  schedulePersist();
  res.json({ ok: true });
});

const GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
];

const CLAUDE_MODELS = [
  "claude-opus-4-7",
  "claude-sonnet-4-6",
  "claude-haiku-4-5",
];

const ALLOWED_MODELS = [
  ...(genAI ? GEMINI_MODELS : []),
  ...(anthropic ? CLAUDE_MODELS : []),
];

app.get("/api/config", (_req, res) => {
  res.json({
    defaultModel: anthropic ? "claude-opus-4-7" : MODEL_NAME,
    allowedModels: ALLOWED_MODELS,
    providers: {
      gemini: !!genAI,
      anthropic: !!anthropic,
    },
  });
});

// Document upload (PDF or TXT)
app.post(
  "/api/chats/:id/document",
  upload.single("file"),
  async (req, res) => {
    try {
      const chat = chats[req.params.id];
      if (!chat) return res.status(404).json({ error: "Chat not found" });
      if (!req.file)
        return res.status(400).json({ error: "No file uploaded" });

      const { mimetype, originalname, buffer } = req.file;
      let text = "";

      if (
        mimetype === "application/pdf" ||
        originalname.toLowerCase().endsWith(".pdf")
      ) {
        const data = await pdfParse(buffer);
        text = data.text;
      } else if (
        mimetype === "text/plain" ||
        originalname.toLowerCase().endsWith(".txt")
      ) {
        text = buffer.toString("utf-8");
      } else {
        return res.status(400).json({
          error: "Unsupported file type. Please upload PDF or TXT.",
        });
      }

      if (!text.trim()) {
        return res.status(400).json({
          error:
            "The document appears to be empty or contains no extractable text (scanned PDFs are not supported).",
        });
      }

      chat.documentText = text;
      chat.documentName = originalname;
      schedulePersist();

      res.json({
        ok: true,
        documentName: originalname,
        characters: text.length,
        preview: text.slice(0, 200),
      });
    } catch (err) {
      console.error("Document upload error:", err);
      res
        .status(500)
        .json({ error: "Failed to process document: " + err.message });
    }
  }
);

// Image upload (PNG/JPG)
app.post("/api/chats/:id/image", upload.single("file"), (req, res) => {
  try {
    const chat = chats[req.params.id];
    if (!chat) return res.status(404).json({ error: "Chat not found" });
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const { mimetype, originalname, buffer } = req.file;
    const allowed = ["image/png", "image/jpeg", "image/jpg"];
    if (!allowed.includes(mimetype)) {
      return res
        .status(400)
        .json({ error: "Unsupported image type. Please upload PNG or JPG." });
    }

    const base64 = buffer.toString("base64");
    chat.image = { data: base64, mimeType: mimetype };
    chat.imageName = originalname;
    chat.imageDataUrl = `data:${mimetype};base64,${base64}`;
    schedulePersist();

    res.json({
      ok: true,
      imageName: originalname,
      mimeType: mimetype,
      dataUrl: chat.imageDataUrl,
    });
  } catch (err) {
    console.error("Image upload error:", err);
    res
      .status(500)
      .json({ error: "Failed to process image: " + err.message });
  }
});

app.delete("/api/chats/:id/document", (req, res) => {
  const chat = chats[req.params.id];
  if (!chat) return res.status(404).json({ error: "Chat not found" });
  chat.documentText = null;
  chat.documentName = null;
  schedulePersist();
  res.json({ ok: true });
});

app.delete("/api/chats/:id/image", (req, res) => {
  const chat = chats[req.params.id];
  if (!chat) return res.status(404).json({ error: "Chat not found" });
  chat.image = null;
  chat.imageName = null;
  chat.imageDataUrl = null;
  schedulePersist();
  res.json({ ok: true });
});

// Send a message
app.post("/api/chats/:id/messages", async (req, res) => {
  try {
    const chat = chats[req.params.id];
    if (!chat) return res.status(404).json({ error: "Chat not found" });

    const { message, model: requestedModel } = req.body;
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }
    const useModel =
      requestedModel && ALLOWED_MODELS.includes(requestedModel)
        ? requestedModel
        : MODEL_NAME;

    // Build the conversation history for Gemini.
    // Gemini chat history must be: [{ role: 'user'|'model', parts: [...] }, ...]
    // and must alternate starting with 'user'. We inject project context first
    // (if any), then the chat-specific document, then the running messages.
    const history = [];

    const project = chat.projectId ? projects[chat.projectId] : null;
    if (project && (project.instructions || (project.documents || []).length)) {
      let contextText = `You are working inside a project called "${project.name}".`;
      if (project.instructions && project.instructions.trim()) {
        contextText +=
          "\n\nProject instructions (follow these for every reply in this project):\n" +
          project.instructions.trim();
      }
      const docs = project.documents || [];
      if (docs.length) {
        const MAX_PER_DOC = 20000;
        contextText +=
          "\n\nProject knowledge (shared across every chat in this project):";
        for (const d of docs) {
          const slice = d.text.slice(0, MAX_PER_DOC);
          contextText += `\n\n--- ${d.name} ---\n${slice}`;
          if (d.text.length > MAX_PER_DOC) {
            contextText += "\n[document truncated for length]";
          }
        }
      }
      history.push({ role: "user", parts: [{ text: contextText }] });
      history.push({
        role: "model",
        parts: [
          {
            text: `Got it. I'll follow the "${project.name}" project's instructions and refer to its knowledge for every reply.`,
          },
        ],
      });
    }

    if (chat.documentText) {
      const docPreview = chat.documentText.slice(0, 30000);
      history.push({
        role: "user",
        parts: [
          {
            text:
              `The user has uploaded a document named "${chat.documentName}". ` +
              `Use this document as context for the rest of the conversation when relevant. ` +
              `Document content:\n\n${docPreview}` +
              (chat.documentText.length > 30000
                ? "\n\n[document truncated for length]"
                : ""),
          },
        ],
      });
      history.push({
        role: "model",
        parts: [
          {
            text: `Got it. I've read "${chat.documentName}" and will refer to it when answering.`,
          },
        ],
      });
    }

    for (const m of chat.messages) {
      history.push({ role: m.role, parts: [{ text: m.text }] });
    }

    // ---------- Provider call helpers (throw on failure) ----------
    async function callClaude(claudeModel) {
      if (!anthropic) throw new Error("Anthropic key not configured");

      let systemText =
        "You are Chitti, a thoughtful and helpful AI assistant. Be concise and accurate.";

      if (project && (project.instructions || (project.documents || []).length)) {
        systemText += `\n\nYou are working inside a project called "${project.name}".`;
        if (project.instructions && project.instructions.trim()) {
          systemText +=
            "\n\nProject instructions (follow these for every reply in this project):\n" +
            project.instructions.trim();
        }
        const docs = project.documents || [];
        if (docs.length) {
          const MAX_PER_DOC = 20000;
          systemText +=
            "\n\nProject knowledge (shared across every chat in this project):";
          for (const d of docs) {
            const slice = d.text.slice(0, MAX_PER_DOC);
            systemText += `\n\n--- ${d.name} ---\n${slice}`;
            if (d.text.length > MAX_PER_DOC) {
              systemText += "\n[document truncated for length]";
            }
          }
        }
      }

      if (chat.documentText) {
        const docPreview = chat.documentText.slice(0, 30000);
        systemText +=
          `\n\nThe user has also attached a document for this chat: "${chat.documentName}". ` +
          `Refer to it when relevant.\n\nDocument content:\n${docPreview}` +
          (chat.documentText.length > 30000
            ? "\n[document truncated for length]"
            : "");
      }

      const claudeMessages = chat.messages.map((m) => ({
        role: m.role === "model" ? "assistant" : "user",
        content: [{ type: "text", text: m.text }],
      }));

      const userContent = [];
      if (chat.image) {
        userContent.push({
          type: "image",
          source: {
            type: "base64",
            media_type: chat.image.mimeType,
            data: chat.image.data,
          },
        });
      }
      userContent.push({ type: "text", text: message });
      claudeMessages.push({ role: "user", content: userContent });

      const systemParam =
        systemText.length > 600
          ? [
              {
                type: "text",
                text: systemText,
                cache_control: { type: "ephemeral" },
              },
            ]
          : systemText;

      const response = await anthropic.messages.create({
        model: claudeModel,
        max_tokens: 4096,
        system: systemParam,
        messages: claudeMessages,
      });

      return response.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("");
    }

    async function callGemini(geminiModel) {
      if (!genAI) throw new Error("Gemini key not configured");
      const model = genAI.getGenerativeModel({ model: geminiModel });

      let result;
      if (chat.image) {
        const contents = [
          ...history,
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: chat.image.mimeType,
                  data: chat.image.data,
                },
              },
              { text: message },
            ],
          },
        ];
        result = await model.generateContent({ contents });
      } else {
        const chatSession = model.startChat({ history });
        result = await chatSession.sendMessage(message);
      }
      return result.response.text();
    }

    // ---------- Orchestrate: primary then fallback ----------
    async function callProvider(modelName) {
      if (isClaudeModel(modelName)) return await callClaude(modelName);
      if (isGeminiModel(modelName)) return await callGemini(modelName);
      throw new Error(`Unknown provider for model "${modelName}"`);
    }

    function pickFallbackModel(primary) {
      if (isClaudeModel(primary) && genAI) return "gemini-2.5-flash";
      if (isGeminiModel(primary) && anthropic) return "claude-haiku-4-5";
      return null;
    }

    let reply;
    let modelUsed = useModel;
    let fellBack = false;
    let fallbackReason = null;

    try {
      reply = await callProvider(useModel);
    } catch (primaryErr) {
      console.error(
        `Primary provider failed (${useModel}): ${primaryErr.message}`
      );
      const fallbackModel = pickFallbackModel(useModel);
      if (!fallbackModel) {
        throw primaryErr;
      }
      try {
        reply = await callProvider(fallbackModel);
        modelUsed = fallbackModel;
        fellBack = true;
        fallbackReason = primaryErr.message;
        console.log(`✅ Fell back to ${fallbackModel}`);
      } catch (fallbackErr) {
        console.error(
          `Fallback (${fallbackModel}) also failed: ${fallbackErr.message}`
        );
        const e = new Error(
          `Both providers failed. ${useModel}: ${primaryErr.message}. ${fallbackModel}: ${fallbackErr.message}`
        );
        e.bothFailed = true;
        throw e;
      }
    }

    const now = Date.now();
    chat.messages.push({ role: "user", text: message, ts: now });
    chat.messages.push({ role: "model", text: reply, ts: now });

    if (chat.title === "New Chat" && chat.messages.length <= 2) {
      chat.title =
        message.slice(0, 40) + (message.length > 40 ? "..." : "");
    }

    schedulePersist();
    res.json({
      reply,
      messages: chat.messages,
      modelUsed,
      fellBack,
      fallbackReason,
    });
  } catch (err) {
    console.error("Message error:", err);
    res.status(500).json({
      error: "Failed to get response: " + err.message,
    });
  }
});

async function start() {
  await loadFromRedis();
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🤖 Chitti backend ready on http://localhost:${PORT}`);
    console.log(`   Default Gemini model: ${MODEL_NAME}`);
    if (anthropic) console.log("   Claude (Anthropic): enabled");
    if (genAI) console.log("   Gemini (Google): enabled");
    console.log("");
  });
}

start().catch((err) => {
  console.error("Failed to start backend:", err);
  process.exit(1);
});
