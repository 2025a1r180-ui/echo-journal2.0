
import sqlite3
from pathlib import Path

# Database file location
DB_PATH = Path(__file__).resolve().parent / "echo_journal.db"


def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Text journal table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS journal_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            emotion TEXT NOT NULL,
            confidence REAL NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Facial emotion table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS face_emotion_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            emotion TEXT NOT NULL,
            confidence REAL NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Voice emotion table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS voice_emotion_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            emotion TEXT NOT NULL,
            confidence REAL NOT NULL,
            duration_seconds REAL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    conn.close()


# Save text journal entry
def save_journal_entry(text, emotion, confidence):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO journal_entries (text, emotion, confidence)
        VALUES (?, ?, ?)
    """, (text, emotion, confidence))

    conn.commit()
    conn.close()


# Get text journal entries
def get_journal_entries():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("""
        SELECT * FROM journal_entries
        ORDER BY created_at DESC
    """)

    entries = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return entries


# Save facial emotion entry
def save_face_emotion(emotion, confidence):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO face_emotion_entries (emotion, confidence)
        VALUES (?, ?)
    """, (emotion, confidence))

    conn.commit()
    conn.close()


# Get facial emotion history
def get_face_emotion_entries():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("""
        SELECT * FROM face_emotion_entries
        ORDER BY created_at DESC
    """)

    entries = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return entries


# Save voice emotion entry
def save_voice_emotion(emotion, confidence, duration_seconds=None):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO voice_emotion_entries
        (emotion, confidence, duration_seconds)
        VALUES (?, ?, ?)
    """, (emotion, confidence, duration_seconds))

    conn.commit()
    conn.close()


# Get voice emotion history
def get_voice_emotion_entries():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("""
        SELECT * FROM voice_emotion_entries
        ORDER BY created_at DESC
    """)

    entries = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return entries
