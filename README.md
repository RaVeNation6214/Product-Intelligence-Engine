# 🧠 Product Intelligence Engine (PIE)

> AI-Native Product Discovery & Specification System

---

## Architecture

```
Frontend (Next.js 14 + TypeScript + Tailwind)
        ↓
FastAPI Backend (Python 3.11)
        ↓
Service Layer: Ingestion → Embedding → Clustering → Sentiment → Impact → RICE → PRD → Tickets → Simulation
        ↓
PostgreSQL (pgvector) + Redis
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| Python | 3.11+ |
| Node.js | 18+ |
| PostgreSQL | 15+ with pgvector extension |
| Redis | 7+ |

---

## ⚡ QUICK START (Step-by-Step)

### STEP 1 — Set Up Supabase Database

1. Go to [https://supabase.com](https://supabase.com) → Create account → New project
2. Wait for your project to provision (~2 min)
3. Go to **Database → Extensions** → Enable **vector**
4. Go to **Project Settings → Database** → copy your **Connection String** (URI format)
   - It looks like: `postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres`

---

### STEP 2 — Set Up Backend

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

#### Create `.env` file

```bash
# Copy the example
copy .env.example .env    # Windows
cp .env.example .env      # Mac/Linux
```

Open `backend/.env` and fill in:

```env
# Your Supabase connection string (from Step 1)
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_REF.supabase.co:5432/postgres

# Redis (use localhost if running Redis locally)
REDIS_URL=redis://localhost:6379

# JWT Secret — generate with: python -c "import secrets; print(secrets.token_hex(32))"
SECRET_KEY=your-generated-secret-key-here

# Your Google AI API Key (already provided)
GOOGLE_API_KEY=AIzaSyCMWIAZ6L6aLzMYGeTOWmC31JXUrolVeEU
```

#### Start Redis (Windows — using Docker)

```bash
docker run -d -p 6379:6379 redis:7-alpine
```

#### Run the backend

```bash
# From the /backend directory with venv activated
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

✅ Backend running at: [http://localhost:8000](http://localhost:8000)
✅ API Docs at: [http://localhost:8000/docs](http://localhost:8000/docs)

---

### STEP 3 — Set Up Frontend

```bash
# Navigate to frontend (in a new terminal)
cd frontend

# Install dependencies
npm install

# Copy env file
copy .env.example .env.local    # Windows
cp .env.example .env.local      # Mac/Linux
```

Open `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

#### Run the frontend

```bash
npm run dev
```

✅ Frontend running at: [http://localhost:3000](http://localhost:3000)

---

## 🔑 How to Add Your API Key

Your Google Gemini API key is: `AIzaSyCMWIAZ6L6aLzMYGeTOWmC31JXUrolVeEU`

It's already pre-filled in `backend/.env.example`. After copying to `.env`, it will be active.

The key is used for:
- **AI Reasoning** — Structured product analysis per cluster
- **PRD Generation** — Full product requirement documents
- **Ticket Generation** — Engineering-ready tickets (Epic/Story/Task)
- **Cluster Labeling** — Human-readable cluster names

---

## 🐳 Docker Deployment (Backend + Redis)

```bash
# From the root directory
# Create a .env in the root with your DATABASE_URL, SECRET_KEY, GOOGLE_API_KEY
docker compose up -d
```

---

## 🚀 Deploy to Production

### Backend → Railway.app

1. Push your code to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Select `/backend` as root
4. Set environment variables (same as `.env`)
5. Railway auto-detects Dockerfile

### Frontend → Vercel

1. Push to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project → Import repo
3. Set root to `/frontend`
4. Add env variable: `NEXT_PUBLIC_API_URL=https://your-railway-backend.up.railway.app`
5. Deploy

---

## 📖 Usage Guide

### 1. Register & Login
- Open [http://localhost:3000](http://localhost:3000)
- Create an account → Sign in

### 2. Create a Project
- Dashboard → Click **"New Project"**
- Enter a name (e.g., "Mobile App Q4 Feedback")

### 3. Upload Feedback
- Go to **Upload** page
- Select your project
- Choose source type (Interview Transcript, Review, Support Ticket, Analytics)
- Drag & drop files: `.pdf`, `.txt`, `.csv`, `.json`
- Click **Upload**

### 4. Run Analysis
- Go to **Dashboard**
- Select your project
- Click **"Run Analysis"**
- The system will:
  - Score sentiment for all feedback
  - Generate embeddings (768-dim vectors)
  - Cluster with HDBSCAN
  - Score impact with the formula
  - Calculate RICE/ICE scores
  - Generate AI analysis via Gemini

### 5. Generate PRDs
- Go to **Feature Lab**
- Click **"PRD"** on any feature
- AI generates a full structured PRD
- Export as Markdown

### 6. Generate Tickets
- In Feature Lab, click **"Tickets"** on any feature
- AI generates Epic → Stories → Tasks hierarchy
- Export as Jira-compatible CSV

### 7. Simulate Business Impact
- Go to **Simulator**
- Adjust sliders for conversion rate, retention, users, adoption, ARPU
- Click **Simulate** to see revenue/retention/MAU projections
- Click **Chart** for sensitivity analysis

---

## 📁 Project Structure

```
product-intelligence-engine/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry point
│   │   ├── config.py            # Settings (reads .env)
│   │   ├── database.py          # SQLAlchemy + pgvector setup
│   │   ├── models/models.py     # All DB models
│   │   ├── schemas/schemas.py   # Pydantic request/response schemas
│   │   ├── routers/             # API route handlers
│   │   │   ├── auth.py
│   │   │   ├── projects.py
│   │   │   ├── feedback.py
│   │   │   ├── analysis.py
│   │   │   ├── features.py
│   │   │   ├── tickets.py
│   │   │   └── simulation.py
│   │   └── services/            # Core AI/ML service layer
│   │       ├── auth_service.py
│   │       ├── ingestion_engine.py
│   │       ├── embedding_service.py
│   │       ├── clustering_engine.py
│   │       ├── sentiment_engine.py
│   │       ├── impact_scoring.py
│   │       ├── prioritization_engine.py
│   │       ├── ai_reasoning.py
│   │       ├── prd_generator.py
│   │       ├── ticket_generator.py
│   │       └── simulation_engine.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx            # Login / Register
│   │   │   ├── dashboard/page.tsx  # Main dashboard
│   │   │   ├── upload/page.tsx     # File upload center
│   │   │   ├── features/page.tsx   # Feature Lab (RICE/ICE)
│   │   │   ├── prd/page.tsx        # PRD Editor
│   │   │   └── simulator/page.tsx  # Business Simulator
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── ClusterBubbleGraph.tsx   # D3.js bubble chart
│   │   │   ├── SentimentChart.tsx       # Recharts pie + histogram
│   │   │   ├── FeatureTable.tsx         # Sortable feature table
│   │   │   └── UploadZone.tsx           # Drag-and-drop upload
│   │   └── lib/
│   │       ├── api.ts     # All API calls (axios)
│   │       ├── types.ts   # TypeScript interfaces
│   │       └── utils.ts   # Utility functions
│   └── package.json
│
└── docker-compose.yml
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login & get JWT |
| GET | `/api/projects/` | List projects |
| POST | `/api/projects/` | Create project |
| POST | `/api/feedback/upload/{pid}` | Upload file |
| POST | `/api/analysis/run-sync/{pid}` | Run full pipeline |
| GET | `/api/analysis/clusters/{pid}` | Get clusters |
| GET | `/api/features/{pid}` | Get ranked features |
| POST | `/api/features/generate-prd/{fid}` | Generate PRD |
| POST | `/api/tickets/generate/{fid}` | Generate tickets |
| POST | `/api/simulation/run` | Run simulation |
| POST | `/api/simulation/sensitivity` | Sensitivity analysis |

Full interactive docs: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Impact Formula

```
Impact = (Cluster Frequency  × 0.4)
       + (Sentiment Severity × 0.3)
       + (Usage Correlation  × 0.2)
       + (Revenue Proxy      × 0.1)
```

## RICE Score

```
RICE = (Reach × Impact × Confidence) / Effort
```

## ICE Score

```
ICE = Impact × Confidence × Ease
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `pgvector not found` | Enable the vector extension in Supabase: Database → Extensions → vector |
| `ModuleNotFoundError` | Run `pip install -r requirements.txt` with venv activated |
| `401 Unauthorized` | Check that `.env` has `SECRET_KEY` set |
| `GOOGLE_API_KEY error` | Ensure key is in `.env` and not expired |
| Frontend 404 on API | Verify `NEXT_PUBLIC_API_URL=http://localhost:8000` in `.env.local` |
| Models slow on first run | SentenceTransformers + DistilBERT download ~500MB on first use — this is normal |

---

## Tech Stack

**Backend**: Python 3.11 · FastAPI · SQLAlchemy · PostgreSQL · pgvector · Redis · SentenceTransformers (all-mpnet-base-v2) · HDBSCAN · scikit-learn · Google Gemini 1.5 Flash

**Frontend**: Next.js 14 (App Router) · TypeScript · Tailwind CSS · Recharts · D3.js · Axios · Zustand

**Deployment**: Docker · Supabase · Vercel · Railway
