import json
import random
from datetime import datetime, timedelta
from typing import List, Dict, Any

def get_dashboard_stats(employees: List[Dict], schedules: List[Dict], alerts: List[Dict]) -> Dict[str, Any]:
    total_employees = len(employees)
    active_alerts = len([a for a in alerts if not a.get("is_read")])
    total_schedules = len(schedules)

    # Department distribution
    dept_counts = {}
    for emp in employees:
        dept = emp.get("department", "Unknown")
        dept_counts[dept] = dept_counts.get(dept, 0) + 1

    # Shift distribution
    shift_counts = {"morning": 0, "afternoon": 0, "night": 0}
    for s in schedules:
        shift = s.get("shift", "morning")
        shift_counts[shift] = shift_counts.get(shift, 0) + 1

    # Weekly hours trend (mock)
    today = datetime.now()
    weekly_trend = []
    for i in range(7):
        day = today - timedelta(days=6 - i)
        weekly_trend.append({
            "day": day.strftime("%a"),
            "hours": random.randint(40, 80),
            "employees": random.randint(8, 15)
        })

    # Alert type breakdown
    alert_types = {}
    for alert in alerts:
        t = alert.get("type", "info")
        alert_types[t] = alert_types.get(t, 0) + 1

    return {
        "total_employees": total_employees,
        "active_alerts": active_alerts,
        "total_schedules": total_schedules,
        "department_distribution": [{"name": k, "value": v} for k, v in dept_counts.items()],
        "shift_distribution": [{"name": k, "value": v} for k, v in shift_counts.items()],
        "weekly_trend": weekly_trend,
        "alert_breakdown": [{"type": k, "count": v} for k, v in alert_types.items()],
        "coverage_rate": round((len(set(s.get("employee_id") for s in schedules)) / max(total_employees, 1)) * 100, 1),
    }
