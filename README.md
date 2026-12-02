# Nexora

> Workforce Intelligence Platform — Smart Scheduling, Alerts & RAG-powered AI Chat

## Quick Start

### Option A — One command (opens two terminals)
```powershell
.\start-nexora.ps1
```

### Option B — Manual (run in two separate terminals)

**Terminal 1 — Backend:**
```powershell
.\start-backend.ps1
```

**Terminal 2 — Frontend:**
```powershell
.\start-frontend.ps1
```

Then open → **http://localhost:3000**

---

## First-time Backend Setup (manual)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The backend auto-seeds **18 sample employees** on first run.

---

## Features

### Dashboard
- Live stat cards: total employees, active alerts, schedules, coverage rate
- Charts: department distribution (Pie), shift breakdown (Bar), weekly trend (Line)

### Smart Roster — Google OR-Tools CP-SAT
- **Employees tab**: Add / edit / delete employees; bulk upload via CSV or JSON
- **Generate Roster tab**: Pick a week, set parameters → OR-Tools generates an optimized schedule respecting shift preferences, day-off availability, and max weekly hours
- **Schedules tab**: View any past week's calendar grid

### Alerts & Notifications — Phi-lite Classifier
- Create alerts with title, message, type, priority, target roles, and optional meeting time
- AI auto-classifies type (meeting / urgent / announcement / task / warning) and priority
- Meeting alerts auto-formatted: "📅 Manager has scheduled a meeting…"
- Feed with unread badge, color-coded cards, mark read / delete

### AI Chat — RAG + Web Fallback
- Upload PDF / DOCX / TXT documents → chunked and embedded into ChromaDB
- Similarity threshold: **0.65**
  - Score ≥ 0.65 → answer from your documents
  - Score < 0.65 → BeautifulSoup web scrape (DuckDuckGo) → fallback answer
- Each answer shows: retrieval score, source chips, `📄 From Documents` or `🌐 Web Fallback` badge

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS + Recharts |
| Backend | FastAPI + Uvicorn |
| Database | SQLite (aiosqlite) |
| Scheduler | Google OR-Tools (CP-SAT) |
| Vector Store | ChromaDB + sentence-transformers |
| Web Fallback | BeautifulSoup4 + requests |
| Alert AI | Phi-inspired keyword classifier |

---

## API Reference
Interactive docs: **http://localhost:8000/docs**

| Endpoint | Description |
|----------|-------------|
| `GET /api/employees/` | List all employees |
| `POST /api/employees/` | Create employee |
| `POST /api/employees/upload` | Bulk upload (CSV/JSON) |
| `POST /api/roster/generate` | Generate optimized roster |
| `GET /api/roster/schedules` | View schedules |
| `GET /api/alerts/` | List alerts |
| `POST /api/alerts/` | Create alert (auto-classified) |
| `POST /api/chat/session` | New chat session |
| `POST /api/chat/upload-doc` | Index document |
| `POST /api/chat/message` | Send message (RAG) |
| `GET /api/dashboard/stats` | Dashboard metrics |

---

## Sample Employee Data
Located at `backend/data/sample_employees.json` — 18 employees across:
- **Departments**: Engineering, HR, Operations, Sales, Finance, Design
- **Shift preferences**: morning, afternoon, night
- **Skills**: varied per role
- **Availability**: realistic day-off patterns (Mon–Sun)
