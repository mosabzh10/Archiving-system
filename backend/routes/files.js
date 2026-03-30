const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

// Setup uploads directory
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueName + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('نوع الملف غير مدعوم. يُسمح فقط بـ PDF و Word'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// Extract text from file
async function extractText(filePath, mimeType) {
  const ext = path.extname(filePath).toLowerCase();
  try {
    if (ext === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      return data.text || '';
    } else if (ext === '.docx' || ext === '.doc') {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value || '';
    }
  } catch (err) {
    console.error('Error extracting text:', err);
    return '';
  }
  return '';
}

// Upload file
router.post('/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'لم يتم رفع أي ملف' });
    }

    const { doc_title, doc_content, doc_ending } = req.body;

    if (!doc_title) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'عنوان الوثيقة مطلوب' });
    }

    // Extract text from file
    const extractedText = await extractText(req.file.path, req.file.mimetype);

    // Combine all text for full-text search
    const fullText = [doc_title, doc_content, doc_ending, extractedText]
      .filter(Boolean)
      .join(' ');

    // Save to database
    const result = db.prepare(`
      INSERT INTO files (user_id, original_name, file_path, file_type, file_size, doc_title, doc_content, doc_ending, full_text)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      req.file.originalname,
      req.file.filename,
      path.extname(req.file.originalname).toLowerCase().replace('.', ''),
      req.file.size,
      doc_title,
      doc_content || '',
      doc_ending || '',
      fullText
    );

    const file = db.prepare(`
      SELECT f.*, u.name as uploader_name 
      FROM files f 
      JOIN users u ON f.user_id = u.id 
      WHERE f.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ message: 'تم رفع الملف بنجاح', file });
  } catch (err) {
    console.error(err);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'خطأ في رفع الملف' });
  }
});

// Get all files
router.get('/', authenticateToken, (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const files = db.prepare(`
      SELECT f.id, f.original_name, f.file_type, f.file_size, f.doc_title, 
             f.doc_content, f.doc_ending, f.uploaded_at, u.name as uploader_name, f.user_id
      FROM files f
      JOIN users u ON f.user_id = u.id
      ORDER BY f.uploaded_at DESC
      LIMIT ? OFFSET ?
    `).all(Number(limit), Number(offset));

    const total = db.prepare('SELECT COUNT(*) as count FROM files').get();

    res.json({ files, total: total.count, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'خطأ في جلب الملفات' });
  }
});

// Get single file
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const file = db.prepare(`
      SELECT f.*, u.name as uploader_name 
      FROM files f 
      JOIN users u ON f.user_id = u.id 
      WHERE f.id = ?
    `).get(req.params.id);

    if (!file) return res.status(404).json({ message: 'الملف غير موجود' });
    res.json(file);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'خطأ في جلب الملف' });
  }
});

// Download file
router.get('/:id/download', authenticateToken, (req, res) => {
  try {
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id);
    if (!file) return res.status(404).json({ message: 'الملف غير موجود' });

    const filePath = path.join(uploadsDir, file.file_path);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'الملف غير موجود على الخادم' });
    }

    res.download(filePath, file.original_name);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'خطأ في تحميل الملف' });
  }
});

// Delete file
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id);
    if (!file) return res.status(404).json({ message: 'الملف غير موجود' });

    if (file.user_id !== req.user.id) {
      return res.status(403).json({ message: 'غير مصرح لك بحذف هذا الملف' });
    }

    // Delete physical file
    const filePath = path.join(uploadsDir, file.file_path);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    // Delete from database
    db.prepare('DELETE FROM files WHERE id = ?').run(req.params.id);

    res.json({ message: 'تم حذف الملف بنجاح' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'خطأ في حذف الملف' });
  }
});

module.exports = router;
