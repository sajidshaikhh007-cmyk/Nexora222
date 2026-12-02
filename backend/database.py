from databases import Database
import aiosqlite

DATABASE_URL = "sqlite:///./nexora.db"
database = Database(DATABASE_URL)

async def init_db():
    async with aiosqlite.connect("nexora.db") as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS employees (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                department TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                phone TEXT,
                shift_preference TEXT DEFAULT 'morning',
                max_hours_per_week INTEGER DEFAULT 40,
                skills TEXT DEFAULT '[]',
                availability TEXT DEFAULT '{}',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS schedules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                week_start DATE NOT NULL,
                employee_id INTEGER NOT NULL,
                day TEXT NOT NULL,
                shift_start TEXT NOT NULL,
                shift_end TEXT NOT NULL,
                hours REAL NOT NULL,
                FOREIGN KEY (employee_id) REFERENCES employees(id)
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                type TEXT DEFAULT 'info',
                priority TEXT DEFAULT 'medium',
                target_roles TEXT DEFAULT '[]',
                meeting_time TEXT,
                created_by TEXT,
                is_read INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS chat_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT UNIQUE NOT NULL,
                title TEXT DEFAULT 'New Business Chat',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS chat_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                sources TEXT DEFAULT '[]',
                fallback_used INTEGER DEFAULT 0,
                guardrail_blocked INTEGER DEFAULT 0,
                retrieval_score REAL DEFAULT 0.0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        # Safe migrations for existing SQLite databases
        for alter_sql in [
            "ALTER TABLE chat_sessions ADD COLUMN title TEXT DEFAULT 'New Business Chat'",
            "ALTER TABLE chat_messages ADD COLUMN guardrail_blocked INTEGER DEFAULT 0",
            "ALTER TABLE chat_messages ADD COLUMN retrieval_score REAL DEFAULT 0.0",
        ]:
            try:
                await db.execute(alter_sql)
            except Exception:
                pass

        await db.execute("""
            CREATE TABLE IF NOT EXISTS auth_users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS profiles (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                employee_id TEXT UNIQUE,
                role TEXT NOT NULL DEFAULT 'employee',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (id) REFERENCES auth_users(id)
            )
        """)
        await db.commit()



