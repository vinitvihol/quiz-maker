# Quiz Studio — AI Quiz Maker

An editorial telemetry quiz platform that turns any topic, pasted study notes, or PDF document into timed, server-graded quizzes powered by Google Gemini and PostgreSQL.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-0F0C0A?style=for-the-badge&logo=vercel&logoColor=FAF5EF)](https://quiz-maker-ruby.vercel.app)
[![React 19](https://img.shields.io/badge/React-19-F05A28?style=for-the-badge&logo=react&logoColor=FAF5EF)](https://react.dev)
[![Express 5](https://img.shields.io/badge/Node.js_%2F_Express-5-0F0C0A?style=for-the-badge&logo=express&logoColor=FAF5EF)](https://expressjs.com)
[![PostgreSQL](https://img.shields.io/badge/Neon-PostgreSQL-FFB347?style=for-the-badge&logo=postgresql&logoColor=0F0C0A)](https://neon.tech)
[![Google Gemini](https://img.shields.io/badge/AI-Google_Gemini-F05A28?style=for-the-badge&logo=googlegemini&logoColor=FAF5EF)](https://ai.google.dev)

> ![Quiz Studio Dashboard](docs/screenshot.png)
> *UI Preview — Add your dashboard screenshot at `docs/screenshot.png`.*

---

## Live Demo

- **Frontend (Vercel):** [https://quiz-maker-ruby.vercel.app](https://quiz-maker-ruby.vercel.app)
- **Backend API (Railway):** [https://quiz-maker-production-d753c545.up.railway.app](https://quiz-maker-production-d753c545.up.railway.app)
- **API Health Check:** [https://quiz-maker-production-d753c545.up.railway.app/api/health](https://quiz-maker-production-d753c545.up.railway.app/api/health)

---

## Key Features

- **Three AI Quiz Creation Modes:** Generate decks from **16 curated or custom topics**, **pasted notes** (up to 15,000 characters), or **client-side PDF uploads** (`pdfjs-dist` extraction capped at 10 pages / 10 MB with scanned-PDF detection).
- **Protected Answers & Server-Side Grading:** Correct option indexes and explanations stay strictly in PostgreSQL until submission—quizzes are graded server-side via `POST /api/quizzes/:quizId/submit`.
- **Configurable Difficulty & Timed Play:** Choose `Easy`, `Medium`, or `Hard` difficulty and `3`, `5`, or `10` questions in the UI (`3–15` supported by the API), complete with a 30-second radial countdown ring per question and keyboard shortcuts (`1–4`, `Enter`).
- **Custom JWT Auth + Guest Pass:** Register or sign in with email and password (`bcryptjs` + `jsonwebtoken`), or launch an instant temporary **Guest Pass** session with one click.
- **Persistent Telemetry & Mastery Gauge:** Track live Mastery Score, average accuracy, daily study streaks, and an interactive score trajectory curve persisted in Neon PostgreSQL.
- **Beat My Score Challenges & Weak Spots:** Share any quiz via a unique `/challenge/:slug` URL, compete on global or per-quiz leaderboards, and drill missed questions through the `/play/weak-spots` retry deck.

---

## Tech Stack

| Layer | Technology | Hosting / Purpose |
| :--- | :--- | :--- |
| **Frontend** | React `19`, Vite `8`, Tailwind CSS `v4`, Framer Motion `15`, React Router `7`, `lucide-react`, `pdfjs-dist`, `canvas-confetti` | Deployed on **Vercel** (`frontend/` root) |
| **Backend** | Node.js `20`, Express `5`, Zod `4`, `helmet`, `cors`, `express-rate-limit` | Containerized via `Dockerfile` and deployed on **Railway** |
| **Database** | PostgreSQL (`pg` connection pool, SQL schema in `backend/schema.sql`) | Hosted on **Neon Postgres** |
| **Authentication** | Custom JWT (`jsonwebtoken`) + `bcryptjs` password hashing + Guest Pass flow | Stateless Bearer token auth (`7d` expiry) |
| **AI Provider** | Google Gemini API (`gemini-3.5-flash-lite` via `GEMINI_MODEL` env var, native `fetch` to Gemini OpenAI-compatible endpoint) | Structured JSON quiz generation validated by Zod |

---

## Architecture Overview

```mermaid
flowchart LR
    U[Browser Client] -->|HTTPS + JWT| V[Vercel Frontend<br/>React 19 + Vite]
    V -->|REST API + CORS| R[Railway Backend<br/>Express 5 + Zod + Rate Limiter]
    R -->|SQL / pg Pool| N[(Neon PostgreSQL<br/>users, quizzes, questions,<br/>attempts, attempt_answers)]
    R -->|Chat Completions + JSON Mode| G[Google Gemini API<br/>gemini-3.5-flash-lite]
```

---

## Project Structure

```text
quiz-maker/
├── backend/
│   ├── middleware/
│   │   └── auth.js             # JWT signing, optionalAuth, requireAuth middleware
│   ├── routes/
│   │   ├── auth.js             # /register, /login, /guest, /me
│   │   └── quizzes.js          # Gemini generation, grading, dashboard, weak spots, leaderboard
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile              # node:20-alpine production container
│   ├── db.js                   # pg Pool with production/Neon SSL detection
│   ├── index.js                # Express app, helmet, CORS, /api/health
│   ├── package.json
│   └── schema.sql              # PostgreSQL tables and indexes
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── motion/         # Reusable Framer Motion primitives & DustAura canvas
│   │   │   ├── AuthModal.jsx
│   │   │   ├── CreateQuizModal.jsx
│   │   │   ├── HistoryPanel.jsx
│   │   │   ├── ScoreGauge.jsx
│   │   │   └── TopicGallery.jsx
│   │   ├── lib/
│   │   │   ├── api.js          # Typed fetch client using VITE_API_URL
│   │   │   ├── auth.jsx        # AuthProvider context
│   │   │   ├── topics.js       # 16 preset topic definitions
│   │   │   └── useAuth.js
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx   # Bento overview, radial gauge, topic gallery, history drawer
│   │   │   ├── History.jsx     # Filterable attempt log
│   │   │   ├── Leaderboard.jsx # Global & per-quiz top 10 rankings
│   │   │   └── PlayQuiz.jsx    # Active stage, 30s timer, /challenge/:slug & results view
│   │   ├── App.jsx
│   │   ├── index.css           # Tailwind v4 @theme tokens & Editorial Telemetry styles
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json             # SPA fallback rewrite rules
│   └── vite.config.js
├── .gitignore
├── package.json
└── README.md
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | Server port (defaults to `3001`; Railway injects automatically). |
| `DATABASE_URL` | **Yes** | PostgreSQL connection string (e.g., Neon Postgres URI with `?sslmode=require`). |
| `GEMINI_API_KEY` | **Yes** | Google Gemini API key from Google AI Studio. |
| `GEMINI_MODEL` | No | Gemini model name (defaults to `gemini-2.5-flash` if unset; set to `gemini-3.5-flash-lite` in production). |
| `JWT_SECRET` | **Yes** (Prod) | Long random secret used to sign and verify JWTs (required when `NODE_ENV=production`). |
| `ALLOWED_ORIGINS` | **Yes** (Prod) | Comma-separated list of allowed CORS origins (e.g., `https://quiz-maker-ruby.vercel.app`). `http://localhost:5173` is allowed automatically in non-production. |
| `NODE_ENV` | No | Set to `production` in deployed environments to enforce strict CORS, SSL, and `JWT_SECRET`. |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | **Yes** | Base URL of the Express backend (e.g., `http://localhost:3001` locally or your Railway URL in production). |

---

## Local Development Setup

### Prerequisites

- Node.js `20+` and npm
- A PostgreSQL database (local Postgres or free [Neon](https://neon.tech) branch)
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/vinitvihol/quiz-maker.git
cd quiz-maker
```

### 2. Initialize the PostgreSQL schema

Run [backend/schema.sql](backend/schema.sql) against your database:

```bash
psql "$DATABASE_URL" -f backend/schema.sql
```

### 3. Configure and start the backend

```bash
cd backend
npm install
cp .env.example .env
# Fill in DATABASE_URL, GEMINI_API_KEY, GEMINI_MODEL, JWT_SECRET, and ALLOWED_ORIGINS
npm start
```

The API listens on `http://localhost:3001` (verify with `GET /api/health`).

### 4. Configure and start the frontend

In a new terminal from the repository root:

```bash
cd frontend
npm install
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:3001
npm run dev
```

Open `http://localhost:5173`. You can also run quality checks in `frontend/`:

```bash
npm run lint
npm run build
```

---

## API Endpoints

| Method | Route | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check returning `{ ok: true }`. |
| `POST` | `/api/auth/register` | Public | Register an email/password account and return `{ token, user }`. |
| `POST` | `/api/auth/login` | Public | Authenticate user credentials and return `{ token, user }`. |
| `POST` | `/api/auth/guest` | Public | Create a temporary guest user and return `{ token, user }`. |
| `GET` | `/api/auth/me` | Bearer JWT | Fetch the authenticated user's profile. |
| `POST` | `/api/generate-quiz` | Optional JWT | Rate-limited (20 req/15 min). Generates a quiz from pasted text or PDF content (`max 15,000` chars) without exposing answers. |
| `POST` | `/api/generate-quiz-topic` | Optional JWT | Rate-limited (20 req/15 min). Generates a quiz from a topic string (`3–15` questions) without exposing answers. |
| `GET` | `/api/quizzes/:shareSlug` | Public | Load a shared quiz by slug for `/challenge/:slug` links (answers excluded). |
| `POST` | `/api/quizzes/:quizId/submit` | Optional JWT | Grades submitted answers server-side (supports UUID `quizId` and `weak-spots`), saves attempt history, and returns explanations. |
| `GET` | `/api/dashboard` | Bearer JWT | Returns Mastery Score, total quizzes, average accuracy, streak days, weak-spot count, recent quiz, and recent history. |
| `GET` | `/api/weak-spots` | Bearer JWT | Returns up to 10 of the user's most recently missed questions as a playable retry deck. |
| `GET` | `/api/history` | Bearer JWT | Returns up to 50 recent quiz attempts for the signed-in user. |
| `GET` | `/api/leaderboard` | Public | Returns the top 10 highest-scoring attempts (supports optional `?quizId=<uuid>` filter). |

---

## Deployment Notes

- **Frontend (Vercel):** Set the Vercel project **Root Directory** to `frontend`. Vite builds to `dist/`, and [`frontend/vercel.json`](frontend/vercel.json) rewrites all routes to `/index.html` so deep links like `/play/:id` and `/challenge/:slug` work on refresh. Set `VITE_API_URL` to your Railway backend URL.
- **Backend (Railway):** Set the Railway service **Root Directory** to `backend` (uses [`backend/Dockerfile`](backend/Dockerfile) with `node:20-alpine` and `npm ci --omit=dev`). Configure `DATABASE_URL` (Neon Postgres), `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `JWT_SECRET`, and `NODE_ENV=production`.
- **CORS (`ALLOWED_ORIGINS`):** Set `ALLOWED_ORIGINS=https://quiz-maker-ruby.vercel.app` on Railway (comma-separated if adding preview/custom domains) so browser requests from Vercel pass Express CORS validation.

---

## License & Author

- **Author:** Vinit Vihol — [@vinitvihol](https://github.com/vinitvihol)
- **License:** Open source under the MIT License.
