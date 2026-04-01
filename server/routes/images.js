const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const sizeOf = require('image-size');
const { pool } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Ungültiger Dateityp. Erlaubt: JPEG, PNG, WebP, GIF'));
    }
  },
});

// GET /api/images
router.get('/', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, filename, original_name, width, height, size_bytes, created_at FROM images WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json({ images: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// POST /api/images/upload
router.post('/upload', requireAuth, (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Datei zu groß (max. 10 MB)' });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
}, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Keine Datei hochgeladen' });
  }

  try {
    // Check image limit
    const [countRows] = await pool.query(
      'SELECT COUNT(*) as cnt FROM images WHERE user_id = ?',
      [req.user.id]
    );
    if (countRows[0].cnt >= 100) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'Maximum von 100 Bildern erreicht' });
    }

    // Get image dimensions
    const dims = sizeOf.imageSize(req.file.path);

    const [result] = await pool.query(
      'INSERT INTO images (user_id, filename, original_name, width, height, size_bytes) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, req.file.filename, req.file.originalname, dims.width, dims.height, req.file.size]
    );

    const [rows] = await pool.query(
      'SELECT id, filename, original_name, width, height, size_bytes, created_at FROM images WHERE id = ?',
      [result.insertId]
    );

    return res.status(201).json({ image: rows[0] });
  } catch (err) {
    fs.unlink(req.file.path, () => {});
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// DELETE /api/images/:id
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, filename, user_id FROM images WHERE id = ?',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Bild nicht gefunden' });
    if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Zugriff verweigert' });
    }

    const filename = rows[0].filename;
    await pool.query('DELETE FROM images WHERE id = ?', [req.params.id]);

    // Delete file from disk
    const filePath = path.join(__dirname, '../uploads', filename);
    fs.unlink(filePath, () => {});

    return res.json({ message: 'Bild gelöscht' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

module.exports = router;
