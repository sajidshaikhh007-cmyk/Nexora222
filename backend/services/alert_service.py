import json
import re
from typing import Dict, List, Any

# Phi-inspired lightweight keyword-based classifier
# In production, replace with actual microsoft/phi-3 model inference
ALERT_CATEGORIES = {
    "meeting": ["meeting", "call", "conference", "sync", "standup", "review"],
    "urgent": ["urgent", "critical", "immediately", "asap", "emergency", "deadline"],
    "announcement": ["announce", "update", "news", "inform", "notify", "reminder"],
    "task": ["task", "assignment", "todo", "complete", "submit", "report"],
    "warning": ["warning", "caution", "attention", "issue", "problem", "concern"],
}

PRIORITY_WEIGHTS = {
    "urgent": "high",
    "meeting": "medium",
    "announcement": "low",
    "task": "medium",
    "warning": "high",
}

def classify_alert(title: str, message: str) -> Dict[str, str]:
    """Lightweight Phi-inspired classification using keyword matching."""
    text = (title + " " + message).lower()
    scores = {}
    for category, keywords in ALERT_CATEGORIES.items():
        score = sum(1 for kw in keywords if kw in text)
        if score > 0:
            scores[category] = score
    if scores:
        predicted_type = max(scores, key=scores.get)
    else:
        predicted_type = "announcement"
    priority = PRIORITY_WEIGHTS.get(predicted_type, "medium")
    return {"type": predicted_type, "priority": priority, "confidence": round(max(scores.values(), default=0) / 6, 2)}

def format_meeting_alert(title: str, meeting_time: str, created_by: str) -> str:
    return f"📅 {created_by} has scheduled a meeting: '{title}' at {meeting_time}. Please confirm your attendance."
