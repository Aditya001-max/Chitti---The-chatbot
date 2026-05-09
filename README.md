# Gemini Chatbot

A full-stack chatbot which supports text conversation, PDF/TXT document upload, PNG/JPG image upload, multi-chat history, and one-click context reset.

**Stack:** Node.js + Express (backend) · React + Vite (frontend) · Google Generative AI SDK

State is held in memory only — no database, no auth, no sessions. Restart the server and you start fresh, exactly as the spec asks.

---
---

## Live Demo

 Deployed on Vercel:  
https://chitti-the-chatbot.vercel.app

---
![Home](./screenshots/home.png)

## ✨ Features

### Such as
-  Natural multi-turn chat with Gemini
-  Upload **PDF** or **TXT** documents and ask questions about them
-  Upload **PNG** or **JPG** images and ask questions about them
-  Per-chat context — messages, uploaded document, and uploaded image are sent to Gemini together
-  **New Chat** button that fully resets context (history + document + image)
-  Multiple chats listed in the sidebar — switch or delete
-  Inline preview of the uploaded image (with click-to-zoom lightbox)
-  Loading indicators for uploads and bot responses (typing dots)
-  Search across your chat list
-  Quick prompt suggestions in the right panel
-  Light markdown rendering for Gemini's replies (bold, italic, lists, code blocks)
-  Enter to send, Shift+Enter for newline, auto-growing composer
-  Responsive layout (right panel hides under 1200px, sidebar hides under 800px)

---

## 📁 Project Structure

```
gemini-chatbot/
├── backend/                  # Node.js + Express API
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
├── frontend/                 # React + Vite UI
│   ├── src/
│   │   ├── App.jsx           # Main component (chat, sidebar, right panel)
│   │   ├── main.jsx          # React entry
│   │   └── index.css         # All styling (dark theme)
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .gitignore
├── package.json              # Convenience scripts
└── README.md
```

---

## 🛠 Prerequisites

- **Node.js 18 or newer** (works on 20+ as well) — for both backend and frontend
- A **Gemini API key** — get one free at https://aistudio.google.com/app/apikey

Check your version with `node -v`.

---

##  Setup & Running

### 1. Clone the repo

```bash
git clone <your-repo-url>
cd gemini-chatbot
```

### 2. Install dependencies

Either run them individually:

```bash
cd backend && npm install
cd ../frontend && npm install
cd ..
```

Or

```bash
npm run install:all
```

### 3. Set your Gemini API key

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and replace the placeholder:

```env
GEMINI_API_KEY=your_actual_api_key_here
GEMINI_MODEL=gemini-1.5-flash    
PORT=5000                         
```

### 4. Run it

You need **two terminals** — one for the backend, one for the frontend dev server.

**Terminal 1 — backend:**

```bash
cd backend
npm start
```

You should see:

```
🤖 Gemini chatbot backend ready on http://localhost:5000
   Using model: gemini-1.5-flash
```

**Terminal 2 — frontend:**

```bash
cd frontend
npm run dev
```

You should see:

```
VITE v5.x.x  ready
➜  Local:   http://localhost:5173/
```

Open **http://localhost:5173** in your browser. The Vite dev server proxies all `/api/*` requests to the backend, so there's no CORS or extra config to worry about.

---

##  Example Usage

### Example 1 — Document Q&A
1. Click the 📄 button in the composer and upload `notes.pdf`.
2. Type *"Summarize the document."* → Gemini replies with a summary.
3. Type *"What was the third point mentioned?"* → Gemini answers using the document plus prior context.

### Example 2 — Image Q&A
1. Click the 🖼️ button and upload a photo.
2. Type *"What's in the image?"* → Gemini describes it.
3. Type *"Is the person smiling?"* → Gemini answers using the same image.
4. Click the image preview in the right panel to enlarge it.

### Example 3 — Context reset
1. Upload a document, chat with it, then ask *"What did I upload earlier?"* → Gemini describes the doc.
2. Click **+ New Chat** in the top-right (or sidebar).
3. Ask the same question → Gemini has no memory of the previous chat or its files.

---

##  API Reference

All endpoints are JSON unless noted.

| Method | Endpoint                            | Description                                     |
|--------|-------------------------------------|-------------------------------------------------|
| GET    | `/api/health`                       | Health check + model info                       |
| POST   | `/api/chats`                        | Create a new chat                               |
| GET    | `/api/chats`                        | List all chats (most recent first)              |
| GET    | `/api/chats/:id`                    | Get one chat (messages + attachments)           |
| DELETE | `/api/chats/:id`                    | Delete a chat                                   |
| POST   | `/api/chats/:id/document`           | Upload PDF or TXT (multipart `file` field)      |
| DELETE | `/api/chats/:id/document`           | Remove the chat's attached document             |
| POST   | `/api/chats/:id/image`              | Upload PNG or JPG (multipart `file` field)      |
| DELETE | `/api/chats/:id/image`              | Remove the chat's attached image                |
| POST   | `/api/chats/:id/messages`           | `{ message: string }` → returns Gemini reply    |

---

##  How context works

When you send a message, the backend builds a Gemini request that includes:

1. **The uploaded document** (if any), injected as the first user/model turn — Gemini sees the doc as background it has already acknowledged.
2. **All prior messages** in this chat, in `user`/`model` alternation.
3. **The uploaded image** (if any), attached inline to the *current* message so follow-up questions about it still work.
4. **The user's new message.**

Documents over 30k characters are truncated (with a note appended) to keep the request size sane. This is a deliberate simplification per the spec — no chunking, no embeddings, no RAG.

When you click **New Chat**, a brand-new `chatId` is created on the backend and the frontend switches to it. The previous chat's messages and uploads are still there in the sidebar (you can switch back), but they're not in the new chat's context.

---

## 🚢 Deployment  (optional)

The repo is structured so you can host the two halves separately:

- **Frontend** →  Vercel. Set the build command to `npm run build` and the publish directory to `frontend/dist`. Configure a rewrite for `/api/*` to your backend's URL, or set a `VITE_API_BASE` env and update `App.jsx`'s `API` constant.
- **Backend** → Railway, . Set `GEMINI_API_KEY` as an env var. The server listens on `process.env.PORT`.

---

## 📜 License

MIT
