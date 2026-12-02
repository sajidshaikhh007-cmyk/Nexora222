from fastapi import APIRouter, UploadFile, File, HTTPException
import uuid
import json
from database import database
from models import ChatMessage
from services.rag_service import (
    add_document_to_store,
    process_chat_query,
    hydrate_session_memory,
)

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("/session")
async def create_session():
    session_id = str(uuid.uuid4())
    await database.execute(
        "INSERT INTO chat_sessions (session_id) VALUES (:session_id)",
        {"session_id": session_id},
    )
    return {"session_id": session_id}


@router.post("/upload-doc")
async def upload_document(session_id: str, file: UploadFile = File(...)):
    contents = await file.read()
    chunks_added = add_document_to_store(contents, file.filename, session_id)
    if chunks_added == 0:
        raise HTTPException(status_code=400, detail="Could not extract text from file")
    return {"message": f"Document '{file.filename}' processed", "chunks_indexed": chunks_added}


@router.post("/message")
async def send_message(msg: ChatMessage):
    # Ensure LangChain memory is hydrated with existing SQLite history for this session
    rows = await database.fetch_all(
        "SELECT role, content FROM chat_messages WHERE session_id = :session_id ORDER BY created_at ASC",
        {"session_id": msg.session_id},
    )
    hydrate_session_memory(msg.session_id, [dict(r) for r in rows])

    result = process_chat_query(msg.message, msg.session_id)

    # Persist HumanMessage & AIMessage to SQLite
    await database.execute(
        """
        INSERT INTO chat_messages (session_id, role, content, sources, fallback_used)
        VALUES (:session_id, :role, :content, :sources, :fallback_used)
        """,
        {
            "session_id": msg.session_id,
            "role": "user",
            "content": msg.message,
            "sources": "[]",
            "fallback_used": 0,
        },
    )
    await database.execute(
        """
        INSERT INTO chat_messages (session_id, role, content, sources, fallback_used)
        VALUES (:session_id, :role, :content, :sources, :fallback_used)
        """,
        {
            "session_id": msg.session_id,
            "role": "assistant",
            "content": result["answer"],
            "sources": json.dumps(result["sources"]),
            "fallback_used": 1 if result["fallback_used"] else 0,
        },
    )
    return result


@router.get("/history/{session_id}")
async def get_history(session_id: str):
    rows = await database.fetch_all(
        "SELECT * FROM chat_messages WHERE session_id = :session_id ORDER BY created_at ASC",
        {"session_id": session_id},
    )
    result = []
    for row in rows:
        m = dict(row)
        m["sources"] = json.loads(m.get("sources", "[]"))
        m["message_type"] = "HumanMessage" if m.get("role") == "user" else "AIMessage"
        result.append(m)
    return result
