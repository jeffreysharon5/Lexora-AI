import sqlite3
import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
from app.config import settings

logger = logging.getLogger("lexora.database")

def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(settings.DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    
    # Cases table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        jurisdiction TEXT,
        case_type TEXT,
        case_number TEXT,
        status TEXT DEFAULT 'draft',
        created_at TEXT,
        updated_at TEXT
    )
    """)
    
    # Documents table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        file_path TEXT NOT NULL,
        file_size INTEGER,
        file_type TEXT,
        extracted_text TEXT,
        structured_data TEXT,
        uploaded_at TEXT,
        FOREIGN KEY(case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
    """)
    
    # Agent tasks table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS agent_tasks (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        agent_name TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        output_data TEXT,
        logs TEXT,
        started_at TEXT,
        completed_at TEXT,
        FOREIGN KEY(case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
    """)
    
    # Case reports table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS case_reports (
        id TEXT PRIMARY KEY,
        case_id TEXT UNIQUE NOT NULL,
        summary TEXT,
        key_issues TEXT,
        legal_sources TEXT,
        timeline TEXT,
        evidence_gaps TEXT,
        arguments TEXT,
        verification TEXT,
        uncertainties TEXT,
        created_at TEXT,
        FOREIGN KEY(case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
    """)
    
    conn.commit()
    conn.close()
    logger.info("SQLite database tables initialized successfully at " + str(settings.DB_PATH))

# Initialize database on import
init_db()
