const express = require('express');
const { pool } = require('../db');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

async function fetchSequenceDetail(id) {
  const [seqRows] = await pool.query(`
    SELECT s.*, u.username AS owner_username
    FROM sequences s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ?
  `, [id]);
  if (!seqRows[0]) return null;

  const seq = seqRows[0];
  const [imgRows] = await pool.query(`
    SELECT si.id AS sequence_image_id, si.position,
           i.id AS image_id, i.filename, i.original_name, i.width, i.height
    FROM sequence_images si
    JOIN images i ON i.id = si.image_id
    WHERE si.sequence_id = ?
    ORDER BY si.position ASC
  `, [id]);

  return { ...seq, images: imgRows };
}

// GET /api/sequences/public
router.get('/public', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT s.id, s.title, s.is_public, s.grid_size, s.reveal_mode, s.game_mode,
             s.created_at, u.username AS owner_username,
             (SELECT COUNT(*) FROM sequence_images WHERE sequence_id = s.id) AS image_count
      FROM sequences s
      JOIN users u ON u.id = s.user_id
      WHERE s.is_public = TRUE
      ORDER BY s.created_at DESC
    `);
    return res.json({ sequences: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// GET /api/sequences/mine
router.get('/mine', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT s.id, s.title, s.is_public, s.grid_size, s.reveal_mode, s.game_mode,
             s.created_at, u.username AS owner_username,
             (SELECT COUNT(*) FROM sequence_images WHERE sequence_id = s.id) AS image_count
      FROM sequences s
      JOIN users u ON u.id = s.user_id
      WHERE s.user_id = ?
      ORDER BY s.updated_at DESC
    `, [req.user.id]);
    return res.json({ sequences: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// GET /api/sequences/:id
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const seq = await fetchSequenceDetail(req.params.id);
    if (!seq) return res.status(404).json({ error: 'Bilderreihe nicht gefunden' });

    if (!seq.is_public) {
      if (!req.user) return res.status(403).json({ error: 'Bilderreihe ist privat' });
      if (req.user.id !== seq.user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Bilderreihe ist privat' });
      }
    }

    return res.json({ sequence: seq });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// POST /api/sequences
router.post('/', requireAuth, async (req, res) => {
  const { title, is_public, grid_size, reveal_mode, auto_speed_ms, game_mode, countdown_s, image_ids } = req.body;

  if (!title?.trim()) return res.status(400).json({ error: 'Titel erforderlich' });
  if (!Array.isArray(image_ids) || image_ids.length === 0) {
    return res.status(400).json({ error: 'Mindestens ein Bild erforderlich' });
  }
  if (image_ids.length > 20) {
    return res.status(400).json({ error: 'Maximal 20 Bilder pro Reihe' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO sequences (user_id, title, is_public, grid_size, reveal_mode, auto_speed_ms, game_mode, countdown_s)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title.trim(),
        is_public ? 1 : 0,
        grid_size || 'medium',
        reveal_mode || 'auto',
        auto_speed_ms || 2000,
        game_mode || 'unlimited',
        countdown_s || 60,
      ]
    );

    const seqId = result.insertId;
    const values = image_ids.map((imgId, i) => [seqId, imgId, i]);
    await conn.query(
      'INSERT INTO sequence_images (sequence_id, image_id, position) VALUES ?',
      [values]
    );

    await conn.commit();

    const seq = await fetchSequenceDetail(seqId);
    return res.status(201).json({ sequence: seq });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  } finally {
    conn.release();
  }
});

// PUT /api/sequences/:id
router.put('/:id', requireAuth, async (req, res) => {
  const { title, is_public, grid_size, reveal_mode, auto_speed_ms, game_mode, countdown_s, image_ids } = req.body;

  if (!title?.trim()) return res.status(400).json({ error: 'Titel erforderlich' });
  if (!Array.isArray(image_ids) || image_ids.length === 0) {
    return res.status(400).json({ error: 'Mindestens ein Bild erforderlich' });
  }

  const conn = await pool.getConnection();
  try {
    const [seqRows] = await conn.query('SELECT user_id FROM sequences WHERE id = ?', [req.params.id]);
    if (!seqRows[0]) return res.status(404).json({ error: 'Bilderreihe nicht gefunden' });
    if (seqRows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Zugriff verweigert' });
    }

    await conn.beginTransaction();

    await conn.query(
      `UPDATE sequences SET title=?, is_public=?, grid_size=?, reveal_mode=?, auto_speed_ms=?, game_mode=?, countdown_s=?
       WHERE id=?`,
      [title.trim(), is_public ? 1 : 0, grid_size, reveal_mode, auto_speed_ms, game_mode, countdown_s, req.params.id]
    );

    await conn.query('DELETE FROM sequence_images WHERE sequence_id = ?', [req.params.id]);
    if (image_ids.length > 0) {
      const values = image_ids.map((imgId, i) => [req.params.id, imgId, i]);
      await conn.query(
        'INSERT INTO sequence_images (sequence_id, image_id, position) VALUES ?',
        [values]
      );
    }

    await conn.commit();

    const seq = await fetchSequenceDetail(req.params.id);
    return res.json({ sequence: seq });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  } finally {
    conn.release();
  }
});

// DELETE /api/sequences/:id
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT user_id FROM sequences WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Bilderreihe nicht gefunden' });
    if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Zugriff verweigert' });
    }

    await pool.query('DELETE FROM sequences WHERE id = ?', [req.params.id]);
    return res.json({ message: 'Bilderreihe gelöscht' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

module.exports = router;
