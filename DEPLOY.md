# Chitti — Run & Deploy Guide

This guide assumes you're not super technical. Follow it top-to-bottom.

---

## 1. Run on your laptop (local development)

### One-time setup

Open a terminal in this folder and run:

```bash
npm run install:all
```

That installs dependencies for the root project, the backend, and the frontend.

Then open `backend/.env` (it already exists) and make sure at least one of these has a real key:

```dotenv
GEMINI_API_KEY=...           # https://aistudio.google.com/app/apikey
ANTHROPIC_API_KEY=...        # https://console.anthropic.com
```

(Optional — for chats that survive restarts) add Upstash Redis credentials:

```dotenv
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
```

Get them free at <https://upstash.com> — sign in with Google, click **Create Database**, pick the closest region, then open the **REST API** tab and copy the two values.

### Daily — start everything with one command

```bash
npm run dev
```

This starts both servers in one terminal:

- **Backend** at <http://localhost:5000> (logs prefixed with `BE`)
- **Frontend** at <http://localhost:5173> (logs prefixed with `FE`)

Open <http://localhost:5173> in your browser. Press `Ctrl+C` to stop both at once.

### Other handy commands

| Command | What it does |
|---|---|
| `npm run dev` | Start frontend + backend together for local development |
| `npm run dev:backend` | Backend only (port 5000) |
| `npm run dev:frontend` | Frontend only (port 5173) |
| `npm run build` | Build the production frontend (output: `frontend/dist`) |
| `npm start` | Run the backend in production mode |
| `npm run install:all` | Install / refresh all dependencies |

---

## 2. Deploy publicly (Vercel + Render)

You'll do **3 things in this order**:

1. Set up free Upstash Redis (so chats persist).
2. Deploy the backend to Render.
3. Deploy the frontend to Vercel.

### Step A — Push the code to GitHub

Both Vercel and Render deploy by reading from a GitHub repo.

1. Create a new GitHub repo at <https://github.com/new>. Name it whatever you like (e.g. `chitti`).
2. In a terminal, in this folder, run:

   ```bash
   git init
   git add -A
   git commit -m "Initial Chitti commit"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<REPO_NAME>.git
   git push -u origin main
   ```

   ⚠️ **The `.gitignore` file already excludes `.env`** — your API keys never go to GitHub. Good.

### Step B — Create a free Upstash Redis database

1. Go to <https://upstash.com> and sign in with Google.
2. Click **Create Database** → name it `chitti` → pick the region closest to where you'll deploy (Render lets you pick Oregon or Frankfurt).
3. Open the database → click the **REST API** tab.
4. Copy these two values somewhere safe:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

You'll paste them into Render in the next step.

### Step C — Deploy the backend to Render

1. Go to <https://render.com> → **Sign in with GitHub**.
2. Click **New +** → **Web Service** → connect your GitHub repo.
3. Render will detect the `render.yaml` file and pre-fill most settings. Verify:
   - **Name:** `chitti-backend` (or anything)
   - **Region:** closest to your users
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** `Free`
4. Scroll to **Environment Variables** and add these (one at a time):

   | Key | Value |
   |---|---|
   | `GEMINI_API_KEY` | your Gemini key |
   | `ANTHROPIC_API_KEY` | your Anthropic key |
   | `GEMINI_MODEL` | `gemini-2.5-flash` |
   | `UPSTASH_REDIS_REST_URL` | from Step B |
   | `UPSTASH_REDIS_REST_TOKEN` | from Step B |

5. Click **Create Web Service**. First deploy takes ~3 minutes.
6. When it's live, copy the URL Render gives you (e.g. `https://chitti-backend.onrender.com`). You'll need this for Vercel.

> **Free tier note:** Render's free web services sleep after 15 minutes of no traffic. The first request after a sleep takes ~30 seconds to wake up. The chats and projects survive (because they're in Upstash). Upgrade to the $7/month "Starter" plan to keep it always-on.

### Step D — Deploy the frontend to Vercel

1. Go to <https://vercel.com> → **Sign in with GitHub**.
2. Click **Add New** → **Project** → import your GitHub repo.
3. Vercel will auto-detect Vite. Verify the settings (the `vercel.json` does most of this for you):
   - **Framework Preset:** Vite
   - **Root Directory:** leave at `./` (the `vercel.json` handles `frontend/`)
   - **Build Command:** comes from `vercel.json` — leave it
   - **Output Directory:** `frontend/dist` (from `vercel.json`)
4. Open **Environment Variables** and add **one** variable:

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | the Render URL from Step C, e.g. `https://chitti-backend.onrender.com` |

   ⚠️ **Do NOT** put your Gemini or Anthropic API keys here. Those live on Render only — the frontend never sees them.

5. Click **Deploy**. Vercel finishes in ~1 minute.
6. Open the URL Vercel gives you (e.g. `chitti.vercel.app`). It's live!

---

## 3. Updating after the first deploy

Both Vercel and Render auto-redeploy when you push to GitHub:

```bash
# After making code changes locally:
git add -A
git commit -m "describe what you changed"
git push
```

Within a minute or two, both Render and Vercel will rebuild and update.

---

## 4. Common problems

| Symptom | Likely cause | Fix |
|---|---|---|
| Frontend loads but says "Cannot reach backend" | `VITE_API_URL` on Vercel is missing or wrong | Vercel project → Settings → Environment Variables → set it to the Render URL → redeploy |
| Render shows "Application failed to respond" | Backend crashed on startup | Open Render → your service → **Logs** tab. Usually means a missing env var. |
| First request after a long pause is slow | Render free tier sleeping | Wait ~30 seconds, or upgrade Render to Starter ($7/mo) |
| Chats disappear between sessions | Upstash env vars not set on Render | Render → service → Environment → add `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` → redeploy |
| Claude says it can't answer, falls back to Gemini | Anthropic key invalid or out of quota | Check key at <https://console.anthropic.com>. The fallback banner is expected behavior — your message still got answered. |

---

## 5. Rough costs at low usage

| Service | Free tier limit | If you exceed |
|---|---|---|
| Vercel | 100 GB bandwidth/month | Pro plan $20/mo |
| Render | 750 hours/mo (1 service free, sleeps after 15 min idle) | Starter $7/mo (always-on) |
| Upstash | 10,000 commands/day, 256 MB | Pay-as-you-go pennies |
| Gemini API | 1,500 requests/day on free tier | Paid tier from $0.10/1M tokens |
| Anthropic | Pay-as-you-go (no free tier) | $3/1M Sonnet input tokens, ~$0.001 per chat reply |

For a personal project with light use, you can run all of this for **$0/month**.
