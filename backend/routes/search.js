const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

// Full-text search by content
router.get('/', authenticateToken, (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;

    if (!q || q.trim() === '') {
      return res.status(400).json({ message: 'يرجى إدخال نص للبحث' });
    }

    const searchTerm = q.trim();
    const offset = (page - 1) * limit;

    // Use FTS5 for full-text search (rowid = file.id)
    const results = db.prepare(`
      SELECT 
        f.id, f.original_name, f.file_type, f.file_size,
        f.doc_title, f.doc_content, f.doc_ending,
        f.uploaded_at, f.user_id,
        u.name as uploader_name,
        snippet(files_fts, 0, '<mark>', '</mark>', '...', 32) as title_snippet,
        snippet(files_fts, 1, '<mark>', '</mark>', '...', 64) as content_snippet,
        snippet(files_fts, 2, '<mark>', '</mark>', '...', 32) as ending_snippet,
        snippet(files_fts, 3, '<mark>', '</mark>', '...', 64) as text_snippet,
        rank
      FROM files_fts
      JOIN files f ON files_fts.rowid = f.id
      JOIN users u ON f.user_id = u.id
      WHERE files_fts MATCH ?
      ORDER BY rank
      LIMIT ? OFFSET ?
    `).all(searchTerm, Number(limit), Number(offset));

    // Count total results
    const total = db.prepare(`
      SELECT COUNT(*) as count
      FROM files_fts
      JOIN files f ON files_fts.rowid = f.id
      WHERE files_fts MATCH ?
    `).get(searchTerm);

    res.json({
      results,
      total: total.count,
      query: searchTerm,
      page: Number(page),
      limit: Number(limit)
    });
  } catch (err) {
    console.error('Search error:', err);
    // Fallback to LIKE search if FTS fails
    try {
      const { q, page = 1, limit = 20 } = req.query;
      const searchTerm = `%${q.trim()}%`;
      const offset = (page - 1) * limit;

      const results = db.prepare(`
        SELECT f.id, f.original_name, f.file_type, f.file_size,
               f.doc_title, f.doc_content, f.doc_ending,
               f.uploaded_at, f.user_id,
               u.name as uploader_name
        FROM files f
        JOIN users u ON f.user_id = u.id
        WHERE f.doc_title LIKE ? 
           OR f.doc_content LIKE ? 
           OR f.doc_ending LIKE ?
           OR f.full_text LIKE ?
        ORDER BY f.uploaded_at DESC
        LIMIT ? OFFSET ?
      `).all(searchTerm, searchTerm, searchTerm, searchTerm, Number(limit), Number(offset));

      const total = db.prepare(`
        SELECT COUNT(*) as count FROM files
        WHERE doc_title LIKE ? OR doc_content LIKE ? OR doc_ending LIKE ? OR full_text LIKE ?
      `).get(searchTerm, searchTerm, searchTerm, searchTerm);

      res.json({
        results,
        total: total.count,
        query: q.trim(),
        page: Number(page),
        limit: Number(limit)
      });
    } catch (fallbackErr) {
      console.error('Fallback search error:', fallbackErr);
      res.status(500).json({ message: 'خطأ في البحث' });
    }
  }
});

module.exports = router;
