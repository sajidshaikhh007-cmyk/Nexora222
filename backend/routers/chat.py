import json
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from langchain_core.messages import AIMessage, HumanMessage

from database import database
from models import ChatMessage
from services.auth_service import get_current_user
from services.rag_service import (
    add_document_to_store,
    clear_session_memory,
    get_memory_stats,
    hydrate_session_memory,
    is_guardrail_active,
    process_chat_query,
)

router = APIRouter(prefix="/api/chat", tags=["chat"], dependencies=[Depends(get_current_user)])


async def _build_business_context() -> str:
    """Summarize live Nexora workforce, schedule, and alert records for business Q&A."""
    try:
        emp_rows = await database.fetch_all(
            "SELECT name, role, department, shift_preference, max_hours_per_week, skills FROM employees ORDER BY id ASC"
        )
        sched_rows = await database.fetch_all(
            "SELECT s.week_start, s.day, s.shift_start, s.shift_end, s.hours, e.name, e.department "
            "FROM schedules s JOIN employees e ON s.employee_id = e.id ORDER BY s.week_start DESC LIMIT 100"
        )
        alert_rows = await database.fetch_all(
            "SELECT title, message, type, priority, is_read FROM alerts ORDER BY created_at DESC LIMIT 15"
        )
    except Exception:
        return ""

    parts = []
    if emp_rows:
        dept_counts = {}
        shift_counts = {}
        emp_lines = []
        for r in emp_rows:
            d = dict(r)
            dept = d.get("department", "Unknown")
            pref = d.get("shift_preference", "morning")
            dept_counts[dept] = dept_counts.get(dept, 0) + 1
            shift_counts[pref] = shift_counts.get(pref, 0) + 1
            skills = d.get("skills", "[]")
            emp_lines.append(
                f"- {d.get('name')} | Role: {d.get('role')} | Dept: {dept} | Shift Pref: {pref} | Max Hrs/Wk: {d.get('max_hours_per_week')} | Skills: {skills}"
            )
        parts.append(
            f"Total Employees: {len(emp_rows)} | Departments: {json.dumps(dept_counts)} | Shift Preferences: {json.dumps(shift_counts)}\n"
            + "\n".join(emp_lines[:30])
        )

    if sched_rows:
        hours_by_emp = {}
        for r in sched_rows:
            d = dict(r)
            name = d.get("name", "Unknown")
            hours_by_emp[name] = hours_by_emp.get(name, 0) + float(d.get("hours", 0))
        parts.append(
            f"Scheduled Shifts Count (recent): {len(sched_rows)} | Scheduled Hours by Employee: {json.dumps(hours_by_emp)}"
        )

    if alert_rows:
        unread = sum(1 for r in alert_rows if not dict(r).get("is_read"))
        alert_lines = [
            f"- [{dict(r).get('priority', 'medium').upper()}/{dict(r).get('type', 'info')}] {dict(r).get('title')}: {dict(r).get('message')}"
            for r in alert_rows[:8]
        ]
        parts.append(f"Recent Alerts ({len(alert_rows)} shown, {unread} unread):\n" + "\n".join(alert_lines))

    return "\n\n".join(parts)


@router.post("/session")
async def create_session():
    session_id = str(uuid.uuid4())
    await database.execute(
        "INSERT INTO chat_sessions (session_id, title) VALUES (:session_id, :title)",
        {"session_id": session_id, "title": "New Business Chat"},
    )
    return {"session_id": session_id, "title": "New Business Chat", "guardrail_active": is_guardrail_active()}


@router.get("/sessions")
async def list_sessions():
    rows = await database.fetch_all(
        """
        SELECT
            s.session_id,
            COALESCE(s.title, 'New Business Chat') AS title,
            s.created_at,
            COUNT(m.id) AS message_count,
            MAX(m.created_at) AS last_activity
        FROM chat_sessions s
        LEFT JOIN chat_messages m ON s.session_id = m.session_id
        GROUP BY s.session_id
        ORDER BY COALESCE(MAX(m.created_at), s.created_at) DESC
        LIMIT 30
        """
    )
    return [dict(r) for r in rows]


@router.delete("/session/{session_id}")
async def delete_session(session_id: str):
    await database.execute("DELETE FROM chat_messages WHERE session_id = :session_id", {"session_id": session_id})
    await database.execute("DELETE FROM chat_sessions WHERE session_id = :session_id", {"session_id": session_id})
    clear_session_memory(session_id)
    return {"message": "Session deleted", "session_id": session_id}


@router.get("/memory/{session_id}")
async def get_session_memory_state(session_id: str):
    rows = await database.fetch_all(
        "SELECT role, content FROM chat_messages WHERE session_id = :session_id ORDER BY created_at ASC, id ASC",
        {"session_id": session_id},
    )
    memory = hydrate_session_memory(session_id, [dict(r) for r in rows])
    return {
        "session_id": session_id,
        "stats": get_memory_stats(session_id),
        "messages": [
            {
                "type": "HumanMessage" if isinstance(m, HumanMessage) else "AIMessage" if isinstance(m, AIMessage) else m.type,
                "content": m.content,
            }
            for m in memory.messages
        ],
    }


@router.post("/upload-doc")
async def upload_document(session_id: str, file: UploadFile = File(...)):
    contents = await file.read()
    chunks_added = add_document_to_store(contents, file.filename, session_id)
    if chunks_added == 0:
        raise HTTPException(status_code=400, detail="Could not extract text from file")
    return {
        "message": f"Document '{file.filename}' processed",
        "filename": file.filename,
        "chunks_indexed": chunks_added,
    }


@router.post("/message")
async def send_message(msg: ChatMessage):
    # Ensure session record exists
    await database.execute(
        "INSERT OR IGNORE INTO chat_sessions (session_id, title) VALUES (:session_id, :title)",
        {"session_id": msg.session_id, "title": "New Business Chat"},
    )

    # Hydrate LangChain InMemoryChatMessageHistory from SQLite so all prior HumanMessage/AIMessage turns are remembered
    rows = await database.fetch_all(
        "SELECT role, content FROM chat_messages WHERE session_id = :session_id ORDER BY created_at ASC, id ASC",
        {"session_id": msg.session_id},
    )
    hydrate_session_memory(msg.session_id, [dict(r) for r in rows])

    business_context = await _build_business_context()
    result = await process_chat_query(msg.message, msg.session_id, business_context=business_context)

    # Auto-title the session on its first message
    if len(rows) == 0:
        clean_title = " ".join(msg.message.strip().split())[:48]
        if len(msg.message.strip()) > 48:
            clean_title += "…"
        if clean_title:
            await database.execute(
                "UPDATE chat_sessions SET title = :title WHERE session_id = :session_id",
                {"title": clean_title, "session_id": msg.session_id},
            )

    # Persist HumanMessage & AIMessage to SQLite
    await database.execute(
        """
        INSERT INTO chat_messages (session_id, role, content, sources, fallback_used, guardrail_blocked, retrieval_score)
        VALUES (:session_id, :role, :content, :sources, :fallback_used, :guardrail_blocked, :retrieval_score)
        """,
        {
            "session_id": msg.session_id,
            "role": "user",
            "content": msg.message,
            "sources": "[]",
            "fallback_used": 0,
            "guardrail_blocked": 0,
            "retrieval_score": 0.0,
        },
    )
    await database.execute(
        """
        INSERT INTO chat_messages (session_id, role, content, sources, fallback_used, guardrail_blocked, retrieval_score)
        VALUES (:session_id, :role, :content, :sources, :fallback_used, :guardrail_blocked, :retrieval_score)
        """,
        {
            "session_id": msg.session_id,
            "role": "assistant",
            "content": result["answer"],
            "sources": json.dumps(result["sources"]),
            "fallback_used": 1 if result["fallback_used"] else 0,
            "guardrail_blocked": 1 if result["guardrail_blocked"] else 0,
            "retrieval_score": float(result.get("retrieval_score", 0.0)),
        },
    )
    return result


@router.get("/history/{session_id}")
async def get_history(session_id: str):
    rows = await database.fetch_all(
        "SELECT * FROM chat_messages WHERE session_id = :session_id ORDER BY created_at ASC, id ASC",
        {"session_id": session_id},
    )
    result = []
    for row in rows:
        m = dict(row)
        m["sources"] = json.loads(m.get("sources", "[]"))
        m["fallback_used"] = bool(m.get("fallback_used", 0))
        m["guardrail_blocked"] = bool(m.get("guardrail_blocked", 0))
        m["message_type"] = "HumanMessage" if m.get("role") == "user" else "AIMessage"
        result.append(m)
    return result
