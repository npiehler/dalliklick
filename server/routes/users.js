const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require admin
router.use(requireAuth, requireAdmin);

// GET /api/users
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.username, u.email, u.role, u.created_at,
        (SELECT COUNT(*) FROM images WHERE user_id = u.id) AS image_count,
        (SELECT COUNT(*) FROM sequences WHERE user_id = u.id) AS sequence_count
      FROM users u
      ORDER BY u.created_at ASC
    `);
    return res.json({ users: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// POST /api/users (admin creates a user)
router.post('/', async (req, res) => {
  const { username, email, password, role } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Alle Felder erforderlich' });
  }
  if (!['player', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Ungültige Rolle' });
  }

  try {
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username.trim(), email.trim().toLowerCase(), hash, role || 'player']
    );
    const [rows] = await pool.query(
      'SELECT id, username, email, role, created_at FROM users WHERE id = ?',
      [result.insertId]
    );
    return res.status(201).json({ user: rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Benutzername oder E-Mail bereits vergeben' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// PUT /api/users/:id/role
router.put('/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['player', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Ungültige Rolle' });
  }
  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Eigene Rolle kann nicht geändert werden' });
  }

  try {
    await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
    const [rows] = await pool.query(
      'SELECT id, username, email, role, created_at FROM users WHERE id = ?',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Benutzer nicht gefunden' });
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// DELETE /api/users/:id
router.delete('/:id', async (req, res) => {
  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Eigener Account kann nicht gelöscht werden' });
  }

  try {
    const [rows] = await pool.query('SELECT id FROM users WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Benutzer nicht gefunden' });

    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    return res.json({ message: 'Benutzer gelöscht' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

module.exports = router;
