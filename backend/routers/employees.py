from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from typing import List, Optional
import json
import csv
import io
import uuid
from database import database
from models import EmployeeCreate, EmployeeUpdate
from services.auth_service import get_current_user, require_roles

router = APIRouter(prefix="/api/employees", tags=["employees"])

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

def normalize_availability(avail):
    if isinstance(avail, list):
        lower_set = {str(d).strip().lower() for d in avail}
        return {day: (day.lower() in lower_set) for day in DAYS}
    if isinstance(avail, dict):
        return avail
    return {day: True for day in DAYS}

@router.get("/")
async def get_employees(_user: dict = Depends(get_current_user)):
    query = "SELECT * FROM employees ORDER BY created_at DESC"
    rows = await database.fetch_all(query)
    result = []
    for row in rows:
        emp = dict(row)
        emp["skills"] = json.loads(emp.get("skills", "[]"))
        emp["availability"] = json.loads(emp.get("availability", "{}"))
        result.append(emp)
    return result

@router.post("/")
async def create_employee(emp: EmployeeCreate, _user: dict = Depends(require_roles("admin", "manager"))):
    email = (emp.email or "").strip() or f"{emp.name.lower().replace(' ', '.')}.{uuid.uuid4().hex[:6]}@nexora.com"
    avail = normalize_availability(emp.availability)
    query = """
        INSERT INTO employees (name, role, department, email, phone, shift_preference, max_hours_per_week, skills, availability)
        VALUES (:name, :role, :department, :email, :phone, :shift_preference, :max_hours_per_week, :skills, :availability)
    """
    values = {
        "name": emp.name, "role": emp.role, "department": emp.department,
        "email": email, "phone": emp.phone, "shift_preference": emp.shift_preference,
        "max_hours_per_week": emp.max_hours_per_week,
        "skills": json.dumps(emp.skills), "availability": json.dumps(avail)
    }
    try:
        emp_id = await database.execute(query, values)
    except Exception as exc:
        if "UNIQUE" in str(exc).upper():
            raise HTTPException(status_code=400, detail=f"An employee with email '{email}' already exists.")
        raise HTTPException(status_code=400, detail=str(exc))
    return {"id": emp_id, **emp.dict(), "email": email, "availability": avail}

@router.put("/{employee_id}")
async def update_employee(employee_id: int, emp: EmployeeUpdate, _user: dict = Depends(require_roles("admin", "manager"))):
    updates = {k: v for k, v in emp.dict().items() if v is not None}
    if "skills" in updates:
        updates["skills"] = json.dumps(updates["skills"])
    if "availability" in updates:
        updates["availability"] = json.dumps(normalize_availability(updates["availability"]))
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["employee_id"] = employee_id
    await database.execute(f"UPDATE employees SET {set_clause} WHERE id = :employee_id", updates)
    return {"message": "Updated successfully"}

@router.delete("/{employee_id}")
async def delete_employee(employee_id: int, _user: dict = Depends(require_roles("admin", "manager"))):
    await database.execute("DELETE FROM employees WHERE id = :id", {"id": employee_id})
    return {"message": "Deleted"}

@router.post("/upload")
async def upload_employees(file: UploadFile = File(...), _user: dict = Depends(require_roles("admin", "manager"))):
    contents = await file.read()
    added = 0
    if file.filename.endswith(".json"):
        employees = json.loads(contents)
        if isinstance(employees, dict):
            employees = [employees]
    elif file.filename.endswith(".csv"):
        reader = csv.DictReader(io.StringIO(contents.decode()))
        employees = list(reader)
    else:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use JSON or CSV.")

    for emp in employees:
        try:
            query = """
                INSERT OR IGNORE INTO employees (name, role, department, email, phone, shift_preference, max_hours_per_week, skills, availability)
                VALUES (:name, :role, :department, :email, :phone, :shift_preference, :max_hours_per_week, :skills, :availability)
            """
            await database.execute(query, {
                "name": emp.get("name", ""), "role": emp.get("role", "Staff"),
                "department": emp.get("department", "General"),
                "email": emp.get("email", f"emp{added}@nexora.com"),
                "phone": emp.get("phone", ""), "shift_preference": emp.get("shift_preference", "morning"),
                "max_hours_per_week": int(emp.get("max_hours_per_week", 40)),
                "skills": json.dumps(emp.get("skills", [])) if isinstance(emp.get("skills"), list) else emp.get("skills", "[]"),
                "availability": json.dumps(emp.get("availability", {})) if isinstance(emp.get("availability"), dict) else emp.get("availability", "{}")
            })
            added += 1
        except Exception:
            pass
    return {"message": f"Uploaded {added} employees successfully"}
