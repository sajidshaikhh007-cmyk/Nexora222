from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import json
import os

from database import database, init_db
from routers import employees, roster, alerts, chat, dashboard, auth
from services.auth_service import seed_default_auth_users

@asynccontextmanager
async def lifespan(app: FastAPI):
    await database.connect()
    await init_db()
    await seed_default_auth_users()
    # Seed sample employees if DB is empty
    count = await database.fetch_one("SELECT COUNT(*) as cnt FROM employees")
    if count["cnt"] == 0:
        await seed_sample_data()
    yield
    await database.disconnect()

async def seed_sample_data():
    sample_path = os.path.join(os.path.dirname(__file__), "data", "sample_employees.json")
    if not os.path.exists(sample_path):
        return
    with open(sample_path) as f:
        employees = json.load(f)
    for emp in employees:
        try:
            await database.execute("""
                INSERT OR IGNORE INTO employees (name, role, department, email, phone, shift_preference, max_hours_per_week, skills, availability)
                VALUES (:name, :role, :department, :email, :phone, :shift_preference, :max_hours_per_week, :skills, :availability)
            """, {
                "name": emp["name"], "role": emp["role"], "department": emp["department"],
                "email": emp["email"], "phone": emp.get("phone", ""),
                "shift_preference": emp.get("shift_preference", "morning"),
                "max_hours_per_week": emp.get("max_hours_per_week", 40),
                "skills": json.dumps(emp.get("skills", [])),
                "availability": json.dumps(emp.get("availability", {}))
            })
        except Exception:
            pass

app = FastAPI(title="Nexora API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(employees.router)
app.include_router(roster.router)
app.include_router(alerts.router)
app.include_router(chat.router)
app.include_router(dashboard.router)

@app.get("/")
def root():
    return {"message": "Nexora API is running", "version": "1.0.0"}
