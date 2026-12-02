from fastapi import APIRouter, HTTPException, Depends
from typing import List
import json
from database import database
from models import RosterRequest
from services.roster_service import generate_roster
from services.auth_service import get_current_user, require_roles

router = APIRouter(prefix="/api/roster", tags=["roster"])

@router.post("/generate")
async def create_roster(req: RosterRequest, _user: dict = Depends(require_roles("admin", "manager"))):
    if req.employee_ids:
        query = f"SELECT * FROM employees WHERE id IN ({','.join(map(str, req.employee_ids))})"
    else:
        query = "SELECT * FROM employees"
    rows = await database.fetch_all(query)
    employees = []
    for row in rows:
        emp = dict(row)
        emp["skills"] = json.loads(emp.get("skills", "[]"))
        emp["availability"] = json.loads(emp.get("availability", "{}"))
        employees.append(emp)
    if not employees:
        raise HTTPException(status_code=404, detail="No employees found")
    result = generate_roster(
        employees, req.week_start, req.min_shift_hours,
        req.max_shift_hours, req.employees_per_day
    )
    # Save schedule to DB
    if result["schedule"]:
        for s in result["schedule"]:
            await database.execute("""
                INSERT INTO schedules (week_start, employee_id, day, shift_start, shift_end, hours)
                VALUES (:week_start, :employee_id, :day, :shift_start, :shift_end, :hours)
            """, {
                "week_start": s["week_start"], "employee_id": s["employee_id"],
                "day": s["day"], "shift_start": s["shift_start"],
                "shift_end": s["shift_end"], "hours": s["hours"]
            })
    return result

@router.get("/schedules")
async def get_schedules(week_start: str = None, _user: dict = Depends(get_current_user)):
    if week_start:
        rows = await database.fetch_all(
            "SELECT s.*, e.name, e.role, e.department FROM schedules s JOIN employees e ON s.employee_id = e.id WHERE s.week_start = :week_start",
            {"week_start": week_start}
        )
    else:
        rows = await database.fetch_all(
            "SELECT s.*, e.name, e.role, e.department FROM schedules s JOIN employees e ON s.employee_id = e.id ORDER BY s.week_start DESC LIMIT 200"
        )
    return [dict(r) for r in rows]

@router.get("/weeks")
async def get_scheduled_weeks(_user: dict = Depends(get_current_user)):
    rows = await database.fetch_all("SELECT DISTINCT week_start FROM schedules ORDER BY week_start DESC")
    return [r["week_start"] for r in rows]
