from ortools.sat.python import cp_model
from typing import List, Dict, Any, Optional
import json

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
SHIFTS = {
    "morning": ("08:00", "16:00", 8),
    "afternoon": ("12:00", "20:00", 8),
    "night": ("20:00", "04:00", 8),
}

def generate_roster(
    employees: List[Dict],
    week_start: str,
    min_shift_hours: int = 8,
    max_shift_hours: int = 10,
    employees_per_day: int = 3,
) -> Dict[str, Any]:
    model = cp_model.CpModel()
    num_employees = len(employees)
    num_days = 7
    num_shifts = 3  # morning, afternoon, night

    if num_employees == 0:
        return {"schedule": [], "stats": {}}

    shift_names = list(SHIFTS.keys())

    # Decision variables: shift_vars[e][d][s] = 1 if employee e works shift s on day d
    shift_vars = {}
    for e in range(num_employees):
        for d in range(num_days):
            for s in range(num_shifts):
                shift_vars[(e, d, s)] = model.NewBoolVar(f"shift_e{e}_d{d}_s{s}")

    # Constraint 1: Each employee works at most 1 shift per day
    for e in range(num_employees):
        for d in range(num_days):
            model.AddAtMostOne(shift_vars[(e, d, s)] for s in range(num_shifts))

    # Constraint 2: At least employees_per_day employees per day (at least 1 per shift)
    for d in range(num_days):
        for s in range(num_shifts):
            model.Add(
                sum(shift_vars[(e, d, s)] for e in range(num_employees)) >= 1
            )

    # Constraint 3: Respect shift preferences
    for e, emp in enumerate(employees):
        pref = emp.get("shift_preference", "morning")
        pref_idx = shift_names.index(pref) if pref in shift_names else 0
        # Soft preference: maximize preferred shifts
        # Hard constraint: don't assign unavailable days
        availability = emp.get("availability", {})
        for d, day in enumerate(DAYS):
            if not availability.get(day, True):
                for s in range(num_shifts):
                    model.Add(shift_vars[(e, d, s)] == 0)

    # Constraint 4: Max hours per week
    for e, emp in enumerate(employees):
        max_hours = emp.get("max_hours_per_week", 40)
        max_days = max_hours // 8
        model.Add(
            sum(shift_vars[(e, d, s)] for d in range(num_days) for s in range(num_shifts))
            <= max_days
        )

    # Objective: maximize coverage and preference satisfaction
    objective_terms = []
    for e, emp in enumerate(employees):
        pref = emp.get("shift_preference", "morning")
        pref_idx = shift_names.index(pref) if pref in shift_names else 0
        for d in range(num_days):
            objective_terms.append(shift_vars[(e, d, pref_idx)])

    model.Maximize(sum(objective_terms))

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10.0
    status = solver.Solve(model)

    schedule = []
    stats = {
        "total_shifts": 0,
        "employees_scheduled": set(),
        "coverage_by_day": {},
        "hours_by_employee": {}
    }

    if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        for e, emp in enumerate(employees):
            emp_hours = 0
            for d, day in enumerate(DAYS):
                for s, shift_name in enumerate(shift_names):
                    if solver.Value(shift_vars[(e, d, s)]) == 1:
                        shift_info = SHIFTS[shift_name]
                        schedule.append({
                            "employee_id": emp["id"],
                            "employee_name": emp["name"],
                            "department": emp.get("department", ""),
                            "role": emp.get("role", ""),
                            "day": day,
                            "shift": shift_name,
                            "shift_start": shift_info[0],
                            "shift_end": shift_info[1],
                            "hours": shift_info[2],
                            "week_start": week_start,
                        })
                        stats["total_shifts"] += 1
                        stats["employees_scheduled"].add(emp["id"])
                        stats["coverage_by_day"][day] = stats["coverage_by_day"].get(day, 0) + 1
                        emp_hours += shift_info[2]
            stats["hours_by_employee"][emp["name"]] = emp_hours

    stats["employees_scheduled"] = list(stats["employees_scheduled"])
    return {"schedule": schedule, "stats": stats, "solver_status": solver.StatusName(status)}
