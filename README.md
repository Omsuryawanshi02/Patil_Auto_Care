# Patil Auto Care — Service Centre Operations (Phase 1)

Web application for managing two-wheeler job cards, live bay status, customer extra-work approvals, parts inventory, *udhaar* payments, and monthly reporting.

## Tech Stack
- **Frontend:** Next.js (React, TypeScript, Tailwind CSS)
- **Backend:** FastAPI (Python 3.12, SQLAlchemy, Pydantic)
- **Database:** PostgreSQL on Supabase (or SQLite for local development)

---

## Environment Variables

A single common `.env` file at the project root configures both the backend and frontend (copy `.env.example` to `.env`):

### Root (`.env`)
- `DATABASE_URL` — PostgreSQL on Supabase connection string (or `sqlite:///./patil_auto_care.db` for local development)
- `SUPABASE_URL` — Supabase project URL (optional until Supabase Auth is linked)
- `SUPABASE_ANON_KEY` — Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key
- `SUPABASE_JWT_SECRET` — Supabase JWT secret for verifying Supabase Auth tokens
- `JWT_SECRET` — Local JWT fallback secret
- `CORS_ORIGINS` — Comma-separated allowed frontend origins (e.g. `http://localhost:3000`)
- `LLM_API_KEY` — Optional LLM API key for AI Chatbot (falls back to built-in workshop assistant if empty)
- `NEXT_PUBLIC_API_URL` — Base URL of the FastAPI backend (e.g. `http://localhost:8000`)

---

## Setup & Run

### 1. Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Copy environment template and configure values
copy .env.example .env

# Optional: initialize & seed sample data
python -m app.seed

# Start FastAPI server (Swagger UI available at http://localhost:8000/docs)
uvicorn app.main:app --reload --port 8000
```

### 2. Backend Tests
```bash
cd backend
.\.venv\Scripts\python -m pytest -v
```

### 3. Frontend (Next.js)
```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Open `http://localhost:3000` in Chrome.
