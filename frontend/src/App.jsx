import { useEffect, useRef, useState, useMemo } from "react";

// In production (Vercel), set VITE_API_URL to your Render backend URL
// e.g. VITE_API_URL=https://chitti-backend.onrender.com
// In local dev, leave it unset and Vite proxies /api -> localhost:5000
const API = (import.meta.env.VITE_API_URL || "") + "/api";

// ---------- Inline SVG icons (no external icon lib needed) ----------
const Icon = {
  Plus: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Send: () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M3.4 20.4l17.45-7.48a1 1 0 0 0 0-1.84L3.4 3.6a1 1 0 0 0-1.4.92V9.5l13 1.5L2 12.5v5a1 1 0 0 0 1.4.9z" />
    </svg>
  ),
  Doc: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="14" y2="17" />
    </svg>
  ),
  Image: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  ),
  Trash: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  Close: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Search: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.6" y2="16.6" />
    </svg>
  ),
  Sparkle: () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l1.7 5.3L19 9l-5.3 1.7L12 16l-1.7-5.3L5 9l5.3-1.7L12 2zM19 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6zM5 15l.7 2 2 .7-2 .7L5 20.4l-.7-2-2-.7 2-.7L5 15z" />
    </svg>
  ),
  Check: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Chat: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  ),
  Folder: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Settings: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  More: () => (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </svg>
  ),
  Sun: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  ),
  Moon: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
  Menu: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  ),
  Info: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
};

// ---------- Helpers ----------
function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function claudeLabel(id) {
  const map = {
    "claude-opus-4-7": "Claude Opus 4.7 (most capable)",
    "claude-sonnet-4-6": "Claude Sonnet 4.6 (balanced)",
    "claude-haiku-4-5": "Claude Haiku 4.5 (fastest)",
  };
  return map[id] || id;
}

function formatRelative(ts) {
  if (!ts) return "";
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// ---------- Markdown-lite renderer ----------
// Handles **bold**, *italic*, `code`, code blocks, and bullet lists — enough
// for Gemini's typical responses without pulling in a full md library.
function renderRich(text) {
  // Split out fenced code blocks first
  const blocks = text.split(/```([\s\S]*?)```/g);
  return blocks.map((block, i) => {
    if (i % 2 === 1) {
      return (
        <pre key={i} className="codeblock">
          <code>{block.replace(/^\w+\n/, "")}</code>
        </pre>
      );
    }
    return <InlineMd key={i} text={block} />;
  });
}

function InlineMd({ text }) {
  // Process line-by-line so bullets/numbering work
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, idx) => {
        const bulletMatch = line.match(/^(\s*)([-*•])\s+(.*)/);
        const numMatch = line.match(/^(\s*)(\d+\.)\s+(.*)/);
        if (bulletMatch) {
          return (
            <div key={idx} className="md-li">
              <span className="md-bullet">•</span>
              <span>{formatInline(bulletMatch[3])}</span>
            </div>
          );
        }
        if (numMatch) {
          return (
            <div key={idx} className="md-li">
              <span className="md-bullet">{numMatch[2]}</span>
              <span>{formatInline(numMatch[3])}</span>
            </div>
          );
        }
        return (
          <div key={idx} className="md-line">
            {formatInline(line) || "\u00A0"}
          </div>
        );
      })}
    </>
  );
}

function formatInline(text) {
  // **bold**, *italic*, `code`
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let match;
  let key = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const m = match[0];
    if (m.startsWith("**")) parts.push(<strong key={key++}>{m.slice(2, -2)}</strong>);
    else if (m.startsWith("*")) parts.push(<em key={key++}>{m.slice(1, -1)}</em>);
    else if (m.startsWith("`")) parts.push(<code key={key++} className="inline-code">{m.slice(1, -1)}</code>);
    last = match.index + m.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

// =====================================================================
// App
// =====================================================================
export default function App() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(null); // 'document' | 'image' | null
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showImageLightbox, setShowImageLightbox] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState(null);

  // ---------- Sidebar view + projects ----------
  const [view, setView] = useState("chats"); // "chats" | "projects"
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [activeProject, setActiveProject] = useState(null); // full detail
  const [creatingProject, setCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [projectUploading, setProjectUploading] = useState(false);
  const projectDocInputRef = useRef(null);

  // ---------- Modals + dropdowns ----------
  const [showSettings, setShowSettings] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // ---------- Responsive drawers ----------
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);

  // ---------- Theme + model ----------
  const [theme, setTheme] = useState(
    () => localStorage.getItem("chitti.theme") || "light"
  );
  const [model, setModel] = useState(
    () => localStorage.getItem("chitti.model") || "gemini-2.5-flash"
  );
  const [availableModels, setAvailableModels] = useState([
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
    "gemini-1.5-flash",
    "gemini-1.5-pro",
  ]);

  const docInputRef = useRef(null);
  const imgInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const composerRef = useRef(null);
  const attachMenuRef = useRef(null);
  const moreMenuRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!showAttachMenu) return;
    function onClick(e) {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target)) {
        setShowAttachMenu(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [showAttachMenu]);

  useEffect(() => {
    if (!showMoreMenu) return;
    function onClick(e) {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setShowMoreMenu(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [showMoreMenu]);

  // Apply theme to document
  useEffect(() => {
    document.body.dataset.theme = theme;
    localStorage.setItem("chitti.theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("chitti.model", model);
  }, [model]);

  // Load projects + config on mount
  useEffect(() => {
    refreshProjects();
    fetch(`${API}/config`)
      .then((r) => r.json())
      .then((d) => {
        if (d.allowedModels?.length) {
          setAvailableModels(d.allowedModels);
          setModel((current) => {
            if (d.allowedModels.includes(current)) return current;
            return d.defaultModel || d.allowedModels[0];
          });
        }
      })
      .catch(() => {});
  }, []);

  async function refreshProjects() {
    try {
      const list = await fetch(`${API}/projects`).then((r) => r.json());
      setProjects(list);
    } catch {
      /* ignore */
    }
  }

  async function createProject() {
    const name = newProjectName.trim();
    if (!name) return;
    await fetch(`${API}/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setNewProjectName("");
    setCreatingProject(false);
    await refreshProjects();
  }

  async function deleteProject(id, e) {
    e?.stopPropagation();
    if (!confirm("Delete this project? Its chats will move back to All chats."))
      return;
    await fetch(`${API}/projects/${id}`, { method: "DELETE" });
    if (activeProjectId === id) setActiveProjectId(null);
    await refreshProjects();
    await refreshChatList();
  }

  async function assignChatToProject(chatId, projectId) {
    await fetch(`${API}/chats/${chatId}/project`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId }),
    });
    await refreshChatList();
    await refreshProjects();
    if (activeProjectId) await loadProjectDetail(activeProjectId);
  }

  async function loadProjectDetail(id) {
    try {
      const p = await fetch(`${API}/projects/${id}`).then((r) => r.json());
      setActiveProject(p);
      return p;
    } catch {
      return null;
    }
  }

  async function selectProject(id) {
    setActiveProjectId(id);
    setActiveId(null);
    setActiveChat(null);
    setView("projects");
    await loadProjectDetail(id);
    if (window.innerWidth <= 1024) setSidebarOpen(false);
  }

  async function updateProject(patch) {
    if (!activeProjectId) return;
    const updated = await fetch(`${API}/projects/${activeProjectId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then((r) => r.json());
    setActiveProject(updated);
    await refreshProjects();
  }

  async function uploadProjectDocument(file) {
    if (!activeProjectId || !file) return;
    setProjectUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(
        `${API}/projects/${activeProjectId}/documents`,
        { method: "POST", body: fd }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      await loadProjectDetail(activeProjectId);
    } catch (e) {
      setError(e.message);
    } finally {
      setProjectUploading(false);
      if (projectDocInputRef.current) projectDocInputRef.current.value = "";
    }
  }

  async function removeProjectDocument(docId) {
    if (!activeProjectId) return;
    await fetch(
      `${API}/projects/${activeProjectId}/documents/${docId}`,
      { method: "DELETE" }
    );
    await loadProjectDetail(activeProjectId);
  }

  async function startChatInProject() {
    setView("chats");
    await newChat();
  }

  async function clearAllChats() {
    if (
      !confirm(
        "Delete ALL chats? This cannot be undone. Projects will be kept."
      )
    )
      return;
    await fetch(`${API}/chats`, { method: "DELETE" });
    await refreshChatList();
    await refreshProjects();
    await newChat();
  }

  // ---------- Load on mount ----------
  useEffect(() => {
    (async () => {
      try {
        const list = await fetch(`${API}/chats`).then((r) => r.json());
        if (list.length === 0) {
          await newChat();
        } else {
          setChats(list);
          await selectChat(list[0].id);
        }
      } catch (e) {
        setError("Cannot reach backend. Is it running on port 5000?");
      }
    })();
  }, []);

  // ---------- Auto-scroll on message change ----------
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.messages?.length, sending]);

  // ---------- Auto-grow textarea ----------
  useEffect(() => {
    const ta = composerRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  }, [input]);

  // ---------- API helpers ----------
  async function refreshChatList() {
    const list = await fetch(`${API}/chats`).then((r) => r.json());
    setChats(list);
  }

  async function newChat() {
    setError("");
    const chat = await fetch(`${API}/chats`, { method: "POST" }).then((r) =>
      r.json()
    );
    if (activeProjectId) {
      await fetch(`${API}/chats/${chat.id}/project`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: activeProjectId }),
      });
      chat.projectId = activeProjectId;
    }
    setActiveId(chat.id);
    setActiveChat(chat);
    setInput("");
    await refreshChatList();
    await refreshProjects();
    if (window.innerWidth <= 1024) setSidebarOpen(false);
  }

  async function selectChat(id) {
    setError("");
    const chat = await fetch(`${API}/chats/${id}`).then((r) => r.json());
    setActiveId(id);
    setActiveChat(chat);
    setInput("");
    if (window.innerWidth <= 1024) setSidebarOpen(false);
  }

  async function deleteChat(id, e) {
    e?.stopPropagation();
    if (!confirm("Delete this chat?")) return;
    await fetch(`${API}/chats/${id}`, { method: "DELETE" });
    const list = await fetch(`${API}/chats`).then((r) => r.json());
    setChats(list);
    if (id === activeId) {
      if (list.length === 0) await newChat();
      else await selectChat(list[0].id);
    }
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || !activeId || sending) return;
    setSending(true);
    setError("");

    const optimistic = { role: "user", text, ts: Date.now() };
    setActiveChat((c) => ({ ...c, messages: [...(c?.messages || []), optimistic] }));
    setInput("");

    try {
      const res = await fetch(`${API}/chats/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, model }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setActiveChat((c) => ({ ...c, messages: data.messages }));
      if (data.fellBack && data.modelUsed) {
        setFallbackNotice({
          attempted: model,
          used: data.modelUsed,
          reason: data.fallbackReason || "primary provider failed",
        });
      } else {
        setFallbackNotice(null);
      }
      await refreshChatList();
    } catch (e) {
      setError(e.message);
      setActiveChat((c) => ({
        ...c,
        messages: (c?.messages || []).slice(0, -1),
      }));
      setInput(text);
    } finally {
      setSending(false);
    }
  }

  async function uploadDocument(file) {
    if (!activeId || !file) return;
    setError("");
    setUploading("document");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API}/chats/${activeId}/document`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setActiveChat((c) => ({
        ...c,
        documentName: data.documentName,
        hasDocument: true,
      }));
      await refreshChatList();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(null);
      if (docInputRef.current) docInputRef.current.value = "";
    }
  }

  async function uploadImage(file) {
    if (!activeId || !file) return;
    setError("");
    setUploading("image");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API}/chats/${activeId}/image`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setActiveChat((c) => ({
        ...c,
        imageName: data.imageName,
        imageDataUrl: data.dataUrl,
        hasImage: true,
      }));
      await refreshChatList();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(null);
      if (imgInputRef.current) imgInputRef.current.value = "";
    }
  }

  async function clearDocument() {
    if (!activeId) return;
    await fetch(`${API}/chats/${activeId}/document`, { method: "DELETE" });
    setActiveChat((c) => ({ ...c, documentName: null, hasDocument: false }));
    await refreshChatList();
  }

  async function clearImage() {
    if (!activeId) return;
    await fetch(`${API}/chats/${activeId}/image`, { method: "DELETE" });
    setActiveChat((c) => ({
      ...c,
      imageName: null,
      imageDataUrl: null,
      hasImage: false,
    }));
    await refreshChatList();
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  const filteredChats = useMemo(() => {
    return chats.filter((c) => {
      if (activeProjectId && c.projectId !== activeProjectId) return false;
      return c.title.toLowerCase().includes(search.toLowerCase());
    });
  }, [chats, search, activeProjectId]);

  return (
    <div className="app">
      {/* ============== TOP BAR ============== */}
      <header className="topbar">
        <button
          className="topbar-menu-btn"
          onClick={() => setSidebarOpen((v) => !v)}
          title="Menu"
        >
          <Icon.Menu />
        </button>
        <div className="brand">
          <div className="brand-logo">
            <Icon.Sparkle />
          </div>
          <span>Chitti</span>
        </div>
        <div className="topbar-spacer" />
        <button
          className="topbar-context-btn"
          onClick={() => setRightPanelOpen((v) => !v)}
          title="Context"
        >
          <Icon.Info />
        </button>
        <div className="status-pill">
          <span className="status-dot" /> Connected
        </div>
      </header>

      <div className="layout">
        {sidebarOpen && (
          <div
            className="drawer-backdrop"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        {/* ============== LEFT SIDEBAR ============== */}
        <aside
          className={"sidebar" + (sidebarOpen ? " sidebar-open" : "")}
        >
          <nav className="nav-rail">
            <button
              className="nav-item nav-item-primary"
              onClick={() => {
                setView("chats");
                newChat();
              }}
            >
              <span className="nav-icon"><Icon.Plus /></span>
              <span className="nav-label">New chat</span>
            </button>
            <button
              className="nav-item"
              onClick={() => {
                setView("chats");
                setTimeout(() => searchInputRef.current?.focus(), 0);
              }}
            >
              <span className="nav-icon"><Icon.Search /></span>
              <span className="nav-label">Search</span>
            </button>
            <button
              className={"nav-item" + (view === "chats" ? " active" : "")}
              onClick={() => {
                setView("chats");
                setActiveProjectId(null);
              }}
            >
              <span className="nav-icon"><Icon.Chat /></span>
              <span className="nav-label">Chats</span>
            </button>
            <button
              className={"nav-item" + (view === "projects" ? " active" : "")}
              onClick={() => setView("projects")}
            >
              <span className="nav-icon"><Icon.Folder /></span>
              <span className="nav-label">Projects</span>
              {projects.length > 0 && (
                <span className="nav-count">{projects.length}</span>
              )}
            </button>
          </nav>

          <div className="sidebar-divider" />

          <div className="sidebar-section-label">
            {view === "projects"
              ? "Projects"
              : activeProjectId
              ? projects.find((p) => p.id === activeProjectId)?.name || "Project"
              : "Recents"}
          </div>

          {view === "chats" && (
            <div className="search-wrap sidebar-search">
              <Icon.Search />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search chats..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          {view === "chats" && (
            <div className="chat-list">
              {filteredChats.length === 0 && (
                <div className="empty-list">No chats yet</div>
              )}
              {filteredChats.map((c) => (
                <ChatRow
                  key={c.id}
                  chat={c}
                  projects={projects}
                  active={c.id === activeId}
                  onClick={() => selectChat(c.id)}
                  onDelete={(e) => deleteChat(c.id, e)}
                  onAssignProject={(pid) => assignChatToProject(c.id, pid)}
                />
              ))}
            </div>
          )}

          {view === "projects" && (
            <div className="project-list">
              <button
                className="project-create-btn"
                onClick={() => setCreatingProject(true)}
              >
                <Icon.Plus />
                <span>New project</span>
              </button>
              {creatingProject && (
                <div className="project-create-form">
                  <input
                    autoFocus
                    type="text"
                    placeholder="Project name"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") createProject();
                      if (e.key === "Escape") {
                        setCreatingProject(false);
                        setNewProjectName("");
                      }
                    }}
                  />
                  <div className="project-form-actions">
                    <button
                      className="project-cancel"
                      onClick={() => {
                        setCreatingProject(false);
                        setNewProjectName("");
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      className="project-save"
                      onClick={createProject}
                      disabled={!newProjectName.trim()}
                    >
                      Create
                    </button>
                  </div>
                </div>
              )}
              {projects.length === 0 && !creatingProject && (
                <div className="empty-list">No projects yet</div>
              )}
              {projects.map((p) => (
                <ProjectRow
                  key={p.id}
                  project={p}
                  active={activeProjectId === p.id}
                  onClick={() => selectProject(p.id)}
                  onDelete={(e) => deleteProject(p.id, e)}
                />
              ))}
            </div>
          )}

          <div className="sidebar-footer">
            <button
              className="nav-item"
              onClick={() => setShowSettings(true)}
            >
              <span className="nav-icon"><Icon.Settings /></span>
              <span className="nav-label">Customize</span>
            </button>
            <div className="more-wrap" ref={moreMenuRef}>
              <button
                className="nav-item"
                onClick={() => setShowMoreMenu((v) => !v)}
              >
                <span className="nav-icon"><Icon.More /></span>
                <span className="nav-label">More</span>
              </button>
              {showMoreMenu && (
                <div className="more-menu">
                  <button
                    className="more-item"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setShowAbout(true);
                    }}
                  >
                    <Icon.Sparkle />
                    <span>About Chitti</span>
                  </button>
                  <button
                    className="more-item"
                    onClick={() => {
                      setShowMoreMenu(false);
                      window.open(
                        "https://aistudio.google.com/app/apikey",
                        "_blank"
                      );
                    }}
                  >
                    <Icon.Doc />
                    <span>Help & API key</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ============== MAIN CHAT ============== */}
        <main className="chat-main">
        {activeProjectId && !activeId ? (
          <ProjectHome
            project={activeProject}
            chats={chats.filter((c) => c.projectId === activeProjectId)}
            uploading={projectUploading}
            onSelectChat={(id) => selectChat(id)}
            onStartChat={startChatInProject}
            onUpdate={updateProject}
            onUploadDoc={() => projectDocInputRef.current?.click()}
            onRemoveDoc={removeProjectDocument}
            onDeleteChat={deleteChat}
          />
        ) : (
        <>
          <div className="chat-header">
            <div className="chat-avatar">
              <Icon.Sparkle />
            </div>
            <div>
              <div className="chat-title-line">
                {activeChat?.title || "New Chat"}
              </div>
              <div className="chat-subtitle">
                {activeChat?.projectId ? (
                  <button
                    className="chat-project-badge"
                    onClick={() => selectProject(activeChat.projectId)}
                  >
                    <Icon.Folder />
                    {projects.find((p) => p.id === activeChat.projectId)?.name ||
                      "Project"}
                  </button>
                ) : (
                  "Your AI assistant"
                )}
                {activeChat?.messages?.length
                  ? ` · ${activeChat.messages.length} messages`
                  : ""}
              </div>
            </div>
            <div style={{ flex: 1 }} />
            <button
              className="ghost-btn"
              onClick={newChat}
              title="Start a fresh chat"
            >
              <Icon.Plus /> New Chat
            </button>
          </div>

          <div className="messages">
            {(!activeChat || activeChat.messages.length === 0) && (
              <EmptyState />
            )}

            {activeChat?.messages?.map((m, i) => (
              <Message key={i} message={m} />
            ))}

            {sending && (
              <div className="msg msg-model">
                <div className="msg-avatar">
                  <Icon.Sparkle />
                </div>
                <div className="msg-bubble msg-bubble-model typing">
                  <span /><span /><span />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="error-banner">
              <span>{error}</span>
              <button onClick={() => setError("")}><Icon.Close /></button>
            </div>
          )}

          {fallbackNotice && (
            <div className="fallback-banner">
              <Icon.Info />
              <span>
                <strong>{fallbackNotice.attempted}</strong> couldn't answer, so{" "}
                <strong>{fallbackNotice.used}</strong> took over.
              </span>
              <button onClick={() => setFallbackNotice(null)}>
                <Icon.Close />
              </button>
            </div>
          )}

          {/* Attachment chips above the composer */}
          {(activeChat?.documentName || activeChat?.imageName) && (
            <div className="attachments-bar">
              {activeChat?.documentName && (
                <div className="attach-chip">
                  <Icon.Doc />
                  <span className="chip-name">{activeChat.documentName}</span>
                  <span className="chip-meta">attached to chat</span>
                  <button onClick={clearDocument} title="Remove document">
                    <Icon.Close />
                  </button>
                </div>
              )}
              {activeChat?.imageName && (
                <div className="attach-chip">
                  <Icon.Image />
                  <span className="chip-name">{activeChat.imageName}</span>
                  <span className="chip-meta">attached to chat</span>
                  <button onClick={clearImage} title="Remove image">
                    <Icon.Close />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Composer */}
          <div className="composer">
            <div className="attach-wrap" ref={attachMenuRef}>
              <button
                className={"round-btn attach-trigger" + (showAttachMenu ? " open" : "")}
                onClick={() => setShowAttachMenu((v) => !v)}
                disabled={uploading !== null || sending}
                title="Add attachment"
              >
                {uploading ? <Spinner /> : <Icon.Plus />}
              </button>
              {showAttachMenu && (
                <div className="attach-menu" role="menu">
                  <div className="attach-menu-label">Attach to chat</div>
                  <button
                    className="attach-item"
                    onClick={() => {
                      setShowAttachMenu(false);
                      docInputRef.current?.click();
                    }}
                  >
                    <span className="attach-item-icon"><Icon.Doc /></span>
                    <span className="attach-item-body">
                      <span className="attach-item-title">Document</span>
                      <span className="attach-item-meta">PDF or TXT</span>
                    </span>
                  </button>
                  <button
                    className="attach-item"
                    onClick={() => {
                      setShowAttachMenu(false);
                      imgInputRef.current?.click();
                    }}
                  >
                    <span className="attach-item-icon"><Icon.Image /></span>
                    <span className="attach-item-body">
                      <span className="attach-item-title">Image</span>
                      <span className="attach-item-meta">PNG or JPG</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
            <textarea
              ref={composerRef}
              className="composer-input"
              placeholder="Say something..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              disabled={sending}
            />
            <div className="composer-actions">
              <button
                className="round-btn send"
                onClick={sendMessage}
                disabled={!input.trim() || sending}
                title="Send"
              >
                <Icon.Send />
              </button>
            </div>
            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              style={{ display: "none" }}
              onChange={(e) => uploadDocument(e.target.files?.[0])}
            />
            <input
              ref={imgInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              style={{ display: "none" }}
              onChange={(e) => uploadImage(e.target.files?.[0])}
            />
          </div>
        </>
        )}
        <input
          ref={projectDocInputRef}
          type="file"
          accept=".pdf,.txt,application/pdf,text/plain"
          style={{ display: "none" }}
          onChange={(e) => uploadProjectDocument(e.target.files?.[0])}
        />
        </main>

        {rightPanelOpen && (
          <div
            className="drawer-backdrop drawer-backdrop-right"
            onClick={() => setRightPanelOpen(false)}
          />
        )}
        {/* ============== RIGHT PANEL ============== */}
        <aside
          className={"rightpanel" + (rightPanelOpen ? " rightpanel-open" : "")}
        >
          <div className="panel-card">
            <h4>Context</h4>
            <p className="panel-hint">
              Anything you upload here is shared with Chitti for this chat
              only. Click <strong>New Chat</strong> to start fresh.
            </p>

            <div className="ctx-row">
              <div className="ctx-icon">
                <Icon.Doc />
              </div>
              <div className="ctx-body">
                <div className="ctx-label">Document</div>
                <div className="ctx-value">
                  {activeChat?.documentName || "None attached"}
                </div>
              </div>
              {activeChat?.documentName && (
                <button className="ctx-clear" onClick={clearDocument} title="Remove">
                  <Icon.Trash />
                </button>
              )}
            </div>

            <div className="ctx-row">
              <div className="ctx-icon">
                <Icon.Image />
              </div>
              <div className="ctx-body">
                <div className="ctx-label">Image</div>
                <div className="ctx-value">
                  {activeChat?.imageName || "None attached"}
                </div>
              </div>
              {activeChat?.imageName && (
                <button className="ctx-clear" onClick={clearImage} title="Remove">
                  <Icon.Trash />
                </button>
              )}
            </div>

            {activeChat?.imageDataUrl && (
              <div
                className="image-preview"
                onClick={() => setShowImageLightbox(true)}
                title="Click to enlarge"
              >
                <img src={activeChat.imageDataUrl} alt={activeChat.imageName} />
              </div>
            )}
          </div>

          <div className="panel-card">
            <h4>Quick prompts</h4>
            <div className="prompt-list">
              {[
                "Summarize the document",
                "What's in this image?",
                "List the key points",
                "Explain this in simple terms",
              ].map((p) => (
                <button
                  key={p}
                  className="prompt-chip"
                  onClick={() => setInput(p)}
                  disabled={sending}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="panel-card tips">
            <h4>Tips</h4>
            <ul>
              <li>Upload a PDF or TXT to ask questions about it</li>
              <li>Upload a PNG or JPG to have Chitti describe it</li>
              <li>Press <kbd>Enter</kbd> to send, <kbd>Shift+Enter</kbd> for newline</li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Lightbox */}
      {showImageLightbox && activeChat?.imageDataUrl && (
        <div className="lightbox" onClick={() => setShowImageLightbox(false)}>
          <button className="lightbox-close">
            <Icon.Close />
          </button>
          <img src={activeChat.imageDataUrl} alt={activeChat.imageName} />
        </div>
      )}

      {/* Settings modal */}
      {showSettings && (
        <Modal title="Customize" onClose={() => setShowSettings(false)}>
          <div className="modal-section">
            <div className="modal-label">Appearance</div>
            <div className="theme-toggle">
              <button
                className={"theme-card" + (theme === "light" ? " active" : "")}
                onClick={() => setTheme("light")}
              >
                <Icon.Sun />
                <span>Light</span>
              </button>
              <button
                className={"theme-card" + (theme === "dark" ? " active" : "")}
                onClick={() => setTheme("dark")}
              >
                <Icon.Moon />
                <span>Dark</span>
              </button>
            </div>
          </div>

          <div className="modal-section">
            <div className="modal-label">Model</div>
            <div className="modal-hint">
              Pick which AI answers your messages. Claude is more thoughtful;
              Gemini is faster and free-tier friendly.
            </div>
            <select
              className="modal-select"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            >
              {availableModels.some((m) => m.startsWith("claude-")) && (
                <optgroup label="Claude (Anthropic)">
                  {availableModels
                    .filter((m) => m.startsWith("claude-"))
                    .map((m) => (
                      <option key={m} value={m}>
                        {claudeLabel(m)}
                      </option>
                    ))}
                </optgroup>
              )}
              {availableModels.some((m) => m.startsWith("gemini-")) && (
                <optgroup label="Gemini (Google)">
                  {availableModels
                    .filter((m) => m.startsWith("gemini-"))
                    .map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="modal-section">
            <div className="modal-label">Danger zone</div>
            <button className="modal-danger-btn" onClick={clearAllChats}>
              Clear all chats
            </button>
          </div>
        </Modal>
      )}

      {/* About modal */}
      {showAbout && (
        <Modal title="About Chitti" onClose={() => setShowAbout(false)}>
          <div className="about-body">
            <div className="about-orb"><Icon.Sparkle /></div>
            <h3>Chitti</h3>
            <p className="about-tag">Your personal AI assistant</p>
            <p>
              Chitti helps you ask questions, summarise documents, and analyse
              images. Upload a PDF, TXT, or image and ask anything about it.
            </p>
            <div className="about-meta">
              <div><span>Version</span><strong>1.0</strong></div>
              <div><span>Model</span><strong>{model}</strong></div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>
            <Icon.Close />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

function ProjectHome({
  project,
  chats,
  uploading,
  onSelectChat,
  onStartChat,
  onUpdate,
  onUploadDoc,
  onRemoveDoc,
  onDeleteChat,
}) {
  const [name, setName] = useState(project?.name || "");
  const [instructions, setInstructions] = useState(project?.instructions || "");
  const [editingName, setEditingName] = useState(false);
  const [savingInst, setSavingInst] = useState(false);

  useEffect(() => {
    setName(project?.name || "");
    setInstructions(project?.instructions || "");
  }, [project?.id]);

  if (!project) {
    return (
      <div className="project-home">
        <div className="project-home-loading">Loading project…</div>
      </div>
    );
  }

  async function saveName() {
    setEditingName(false);
    if (name.trim() && name.trim() !== project.name) {
      await onUpdate({ name: name.trim() });
    } else {
      setName(project.name);
    }
  }

  async function saveInstructions() {
    if (instructions === project.instructions) return;
    setSavingInst(true);
    await onUpdate({ instructions });
    setSavingInst(false);
  }

  return (
    <div className="project-home">
      <div className="project-home-header">
        <div
          className="project-home-icon"
          style={{ background: project.color || "#1f2230" }}
        >
          <Icon.Folder />
        </div>
        <div className="project-home-titles">
          {editingName ? (
            <input
              autoFocus
              className="project-home-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveName();
                if (e.key === "Escape") {
                  setName(project.name);
                  setEditingName(false);
                }
              }}
            />
          ) : (
            <h1
              className="project-home-name"
              onClick={() => setEditingName(true)}
              title="Click to rename"
            >
              {project.name}
            </h1>
          )}
          <div className="project-home-meta">
            {chats.length} {chats.length === 1 ? "chat" : "chats"}
            {project.documents?.length
              ? ` · ${project.documents.length} document${
                  project.documents.length === 1 ? "" : "s"
                }`
              : ""}
          </div>
        </div>
        <button className="project-start-btn" onClick={onStartChat}>
          <Icon.Plus /> Start chat
        </button>
      </div>

      <div className="project-home-body">
        <section className="project-section">
          <div className="project-section-head">
            <h3>Instructions</h3>
            {savingInst && <span className="project-saving">Saving…</span>}
          </div>
          <p className="project-section-hint">
            Tell Chitti how to behave for every chat in this project. (e.g. tone,
            persona, format of answers.)
          </p>
          <textarea
            className="project-instructions"
            placeholder="Example: You are an editor for academic essays. Reply in formal tone. Always end with a 1-line summary."
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            onBlur={saveInstructions}
            rows={5}
          />
        </section>

        <section className="project-section">
          <div className="project-section-head">
            <h3>Project knowledge</h3>
            <button
              className="project-section-action"
              onClick={onUploadDoc}
              disabled={uploading}
            >
              {uploading ? <Spinner /> : <Icon.Plus />}
              <span>Add document</span>
            </button>
          </div>
          <p className="project-section-hint">
            Documents added here are shared with every chat in this project.
            PDF or TXT only.
          </p>
          {(project.documents || []).length === 0 ? (
            <div className="project-empty">No documents yet.</div>
          ) : (
            <div className="project-doc-list">
              {project.documents.map((d) => (
                <div key={d.id} className="project-doc-row">
                  <Icon.Doc />
                  <div className="project-doc-body">
                    <div className="project-doc-name">{d.name}</div>
                    <div className="project-doc-meta">
                      {Math.round(d.characters / 1000)}k characters
                    </div>
                  </div>
                  <button
                    className="project-doc-remove"
                    onClick={() => onRemoveDoc(d.id)}
                    title="Remove"
                  >
                    <Icon.Trash />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="project-section">
          <div className="project-section-head">
            <h3>Chats in this project</h3>
            <button
              className="project-section-action"
              onClick={onStartChat}
            >
              <Icon.Plus />
              <span>New chat</span>
            </button>
          </div>
          {chats.length === 0 ? (
            <div className="project-empty">No chats yet. Start one above.</div>
          ) : (
            <div className="project-chats">
              {chats
                .slice()
                .sort((a, b) => b.createdAt - a.createdAt)
                .map((c) => (
                  <div
                    key={c.id}
                    className="project-chat-card"
                    onClick={() => onSelectChat(c.id)}
                  >
                    <div className="project-chat-title">{c.title}</div>
                    <div className="project-chat-preview">
                      {c.lastMessage || "No messages yet"}
                    </div>
                    <button
                      className="project-chat-delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(c.id, e);
                      }}
                      title="Delete chat"
                    >
                      <Icon.Trash />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ProjectRow({ project, active, onClick, onDelete }) {
  return (
    <div
      className={"project-row" + (active ? " active" : "")}
      onClick={onClick}
    >
      <div
        className="project-row-icon"
        style={{ background: project.color || "#1f2230" }}
      >
        <Icon.Folder />
      </div>
      <div className="project-row-body">
        <div className="project-row-title">{project.name}</div>
        <div className="project-row-meta">
          {project.chatCount} {project.chatCount === 1 ? "chat" : "chats"}
        </div>
      </div>
      <button
        className="project-row-delete"
        onClick={onDelete}
        title="Delete project"
      >
        <Icon.Trash />
      </button>
    </div>
  );
}

// =====================================================================
// Sub-components
// =====================================================================
function ChatRow({ chat, active, onClick, onDelete, projects, onAssignProject }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const initial = (chat.title?.[0] || "C").toUpperCase();
  const palette = ["#c96442", "#a87445", "#7d5a3f", "#8c6e4a", "#b85534", "#5a4a3a"];
  const color = palette[chat.id.charCodeAt(0) % palette.length];

  useEffect(() => {
    if (!menuOpen) return;
    function onClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const currentProject = chat.projectId
    ? projects?.find((p) => p.id === chat.projectId)
    : null;

  return (
    <div className={"chat-row" + (active ? " active" : "")} onClick={onClick}>
      <div className="chat-row-avatar" style={{ background: color }}>
        {initial}
      </div>
      <div className="chat-row-body">
        <div className="chat-row-title">{chat.title}</div>
        <div className="chat-row-preview">
          {currentProject ? (
            <span className="chat-row-project">
              <Icon.Folder /> {currentProject.name}
            </span>
          ) : (
            chat.lastMessage || "No messages yet"
          )}
        </div>
      </div>
      <div className="chat-row-meta">
        <span className="chat-row-time">{formatRelative(chat.createdAt)}</span>
        <div className="chat-row-icons">
          {chat.hasDocument && <span className="mini-badge"><Icon.Doc /></span>}
          {chat.hasImage && <span className="mini-badge"><Icon.Image /></span>}
        </div>
      </div>
      <div
        className="chat-row-actions"
        ref={menuRef}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="chat-row-icon-btn"
          onClick={() => setMenuOpen((v) => !v)}
          title="More"
        >
          <Icon.More />
        </button>
        {menuOpen && projects && (
          <div className="row-menu">
            <div className="row-menu-label">Move to project</div>
            <button
              className={"row-menu-item" + (!chat.projectId ? " active" : "")}
              onClick={() => {
                setMenuOpen(false);
                onAssignProject?.(null);
              }}
            >
              <Icon.Close /> No project
            </button>
            {projects.map((p) => (
              <button
                key={p.id}
                className={
                  "row-menu-item" + (chat.projectId === p.id ? " active" : "")
                }
                onClick={() => {
                  setMenuOpen(false);
                  onAssignProject?.(p.id);
                }}
              >
                <Icon.Folder /> {p.name}
              </button>
            ))}
            <div className="row-menu-divider" />
            <button
              className="row-menu-item row-menu-danger"
              onClick={(e) => {
                setMenuOpen(false);
                onDelete?.(e);
              }}
            >
              <Icon.Trash /> Delete chat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Message({ message }) {
  const isUser = message.role === "user";
  return (
    <div className={"msg " + (isUser ? "msg-user" : "msg-model")}>
      {!isUser && (
        <div className="msg-avatar">
          <Icon.Sparkle />
        </div>
      )}
      <div className="msg-col">
        <div
          className={
            "msg-bubble " + (isUser ? "msg-bubble-user" : "msg-bubble-model")
          }
        >
          {renderRich(message.text)}
        </div>
        <div className="msg-time">{formatTime(message.ts)}</div>
      </div>
      {isUser && <div className="msg-avatar msg-avatar-user">You</div>}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-orb">
        <Icon.Sparkle />
      </div>
      <h2>Hi, I'm Chitti</h2>
      <p>
        Ask me anything, or upload a document or image to get started.
      </p>
    </div>
  );
}

function Spinner() {
  return <div className="spinner" />;
}
