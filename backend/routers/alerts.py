from fastapi import APIRouter, Depends
from typing import List, Optional
from database import database
from models import AlertCreate
from services.alert_service import classify_alert, format_meeting_alert
from services.auth_service import get_current_user, require_roles
import json

router = APIRouter(prefix="/api/alerts", tags=["alerts"])

@router.get("/")
async def get_alerts(unread_only: bool = False, _user: dict = Depends(get_current_user)):
    query = "SELECT * FROM alerts ORDER BY created_at DESC"
    if unread_only:
        query = "SELECT * FROM alerts WHERE is_read = 0 ORDER BY created_at DESC"
    rows = await database.fetch_all(query)
    result = []
    for row in rows:
        a = dict(row)
        a["target_roles"] = json.loads(a.get("target_roles", "[]"))
        result.append(a)
    return result

@router.post("/")
async def create_alert(alert: AlertCreate, _user: dict = Depends(require_roles("admin", "manager"))):
    # AI classification using Phi-inspired classifier
    classification = classify_alert(alert.title, alert.message)

    # Format meeting message if meeting_time provided
    message = alert.message
    if alert.meeting_time:
        message = format_meeting_alert(alert.title, alert.meeting_time, alert.created_by)

    # Use AI classification if type not explicitly set
    alert_type = alert.type if alert.type != "info" else classification["type"]
    priority = alert.priority if alert.priority != "medium" else classification["priority"]

    query = """
        INSERT INTO alerts (title, message, type, priority, target_roles, meeting_time, created_by)
        VALUES (:title, :message, :type, :priority, :target_roles, :meeting_time, :created_by)
    """
    alert_id = await database.execute(query, {
        "title": alert.title, "message": message, "type": alert_type,
        "priority": priority, "target_roles": json.dumps(alert.target_roles),
        "meeting_time": alert.meeting_time, "created_by": alert.created_by
    })
    return {
        "id": alert_id, "classification": classification,
        "type": alert_type, "priority": priority, "message": message
    }

@router.patch("/{alert_id}/read")
async def mark_read(alert_id: int, _user: dict = Depends(get_current_user)):
    await database.execute("UPDATE alerts SET is_read = 1 WHERE id = :id", {"id": alert_id})
    return {"message": "Marked as read"}

@router.delete("/{alert_id}")
async def delete_alert(alert_id: int, _user: dict = Depends(require_roles("admin", "manager"))):
    await database.execute("DELETE FROM alerts WHERE id = :id", {"id": alert_id})
    return {"message": "Deleted"}
