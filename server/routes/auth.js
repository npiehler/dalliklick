const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function userResponse(user) {
  return { id: user.id, username: user.username, email: user.email, role: user.role };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Alle Felder sind erforderlich' });
  }
  if (username.length < 3 || username.length > 50) {
    return res.status(400).json({ error: 'Benutzername muss 3–50 Zeichen lang sein' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Passwort muss mindestens 8 Zeichen lang sein' });
  }

  try {
    // First user becomes admin
    const [countRows] = await pool.query('SELECT COUNT(*) as cnt FROM users');
    const isFirst = countRows[0].cnt === 0;

    const hash = await bcrypt.hash(password, 12);
    const role = isFirst ? 'admin' : 'player';

    const [result] = await pool.query(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username.trim(), email.trim().toLowerCase(), hash, role]
    );

    const user = { id: result.insertId, username: username.trim(), email: email.trim().toLowerCase(), role };
    return res.status(201).json({ token: createToken(user), user: userResponse(user) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      if (err.message.includes('username')) {
        return res.status(400).json({ error: 'Benutzername bereits vergeben' });
      }
      return res.status(400).json({ error: 'E-Mail-Adresse bereits vergeben' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'E-Mail und Passwort erforderlich' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    const user = rows[0];
    if (!user) return res.status(401).json({ error: 'Ungültige Anmeldedaten' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Ungültige Anmeldedaten' });

    return res.json({ token: createToken(user), user: userResponse(user) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, email, role FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Benutzer nicht gefunden' });
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverfehler' });
  }
});

module.exports = router;
