# 🚀 Quick Start (2 minutes)

## 1. Get a Gemini API key

Go to https://aistudio.google.com/app/apikey → click **Create API Key** → copy it.

## 2. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

## 3. Add your API key

```bash
cd ../backend
cp .env.example .env
```

Open `backend/.env` in any editor and replace `your_gemini_api_key_here` with your real key.

## 4. Run it

You need TWO terminals.

**Terminal 1:**
```bash
cd backend
npm start
```
You'll see: `🤖 Gemini chatbot backend ready on http://localhost:5000`

**Terminal 2:**
```bash
cd frontend
npm run dev
```
You'll see: `Local: http://localhost:5173/`

## 5. Open in browser

Go to **http://localhost:5173**

You're done! Try:
- Type "Hello, who are you?" and press Enter
- Click the 📄 button to upload a PDF or TXT file, then ask questions about it
- Click the 🖼️ button to upload a PNG or JPG, then ask "What's in this image?"
- Click **+ New Chat** to start fresh

---

## Screenshots

See the `screenshots/` folder for what the UI looks like:
- `01-empty-state.png` — clean opening view
- `02-with-attachments.png` — with a document and image attached

---

## Troubleshooting

**"Cannot reach backend"** → Make sure Terminal 1 is still running.

**"GEMINI_API_KEY is not set"** → Did you create `backend/.env`? Did you put your key in it? Restart `npm start` after editing.

**"Address already in use"** → Something else is using port 5000 or 5173. Either close it, or change `PORT` in `backend/.env` and update `frontend/vite.config.js`.

**Port 5173 not loading** → Wait ~5 seconds after `npm run dev`. Vite takes a moment to start.

For full docs see [README.md](./README.md).
