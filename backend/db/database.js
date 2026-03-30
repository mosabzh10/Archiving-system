const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(path.join(dbDir, 'archive.db'));

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create files table
db.exec(`
  CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    original_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size INTEGER,
    doc_title TEXT,
    doc_content TEXT,
    doc_ending TEXT,
    full_text TEXT,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

// Create FTS5 virtual table for full-text search (standalone - rowid = file.id)
db.exec(`
  CREATE VIRTUAL TABLE IF NOT EXISTS files_fts USING fts5(
    doc_title,
    doc_content,
    doc_ending,
    full_text,
    tokenize='unicode61'
  )
`);

// Triggers to keep FTS in sync with files table
db.exec(`
  CREATE TRIGGER IF NOT EXISTS files_ai AFTER INSERT ON files BEGIN
    INSERT INTO files_fts(rowid, doc_title, doc_content, doc_ending, full_text)
    VALUES (new.id, new.doc_title, new.doc_content, new.doc_ending, new.full_text);
  END;
`);

db.exec(`
  CREATE TRIGGER IF NOT EXISTS files_ad AFTER DELETE ON files BEGIN
    INSERT INTO files_fts(files_fts, rowid, doc_title, doc_content, doc_ending, full_text)
    VALUES ('delete', old.id, old.doc_title, old.doc_content, old.doc_ending, old.full_text);
  END;
`);

db.exec(`
  CREATE TRIGGER IF NOT EXISTS files_au AFTER UPDATE ON files BEGIN
    INSERT INTO files_fts(files_fts, rowid, doc_title, doc_content, doc_ending, full_text)
    VALUES ('delete', old.id, old.doc_title, old.doc_content, old.doc_ending, old.full_text);
    INSERT INTO files_fts(rowid, doc_title, doc_content, doc_ending, full_text)
    VALUES (new.id, new.doc_title, new.doc_content, new.doc_ending, new.full_text);
  END;
`);

module.exports = db;
