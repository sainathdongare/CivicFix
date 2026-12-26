const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../config/db');
const { signToken, authenticate } = require('../middleware/auth');

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setAuthCookie(res, token) {
  res.cookie('civicfix_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
  });
}

// POST /api/auth/register — Registers a new citizen account
router.post('/register', (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const neighborhood = String(req.body.neighborhood || '').trim();

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ error: 'Please enter a valid full name (2–80 characters).' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (neighborhood.length > 100) {
      return res.status(400).json({ error: 'Neighborhood name is too long (max 100 characters).' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Security: public registration always creates a citizen role
    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role, neighborhood) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, passwordHash, 'citizen', neighborhood);

    const user = db
      .prepare('SELECT id, name, email, role, neighborhood, created_at FROM users WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (err) {
    console.error('Register error:', err.message);
    return res.status(500).json({ error: 'Unable to create account right now. Please try again.' });
  }
});

// POST /api/auth/login — Authenticates citizen or admin
router.post('/login', (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!EMAIL_RE.test(email) || !password) {
      return res.status(400).json({ error: 'Please enter both a valid email and password.' });
    }

    const userRow = db
      .prepare('SELECT id, name, email, password_hash, role, neighborhood, created_at FROM users WHERE email = ?')
      .get(email);

    if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      neighborhood: userRow.neighborhood,
      created_at: userRow.created_at,
    };

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.json({
      message: 'Signed in successfully.',
      token,
      user,
    });
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
  }
});

// POST /api/auth/logout — Clears session cookie
router.post('/logout', (_req, res) => {
  res.clearCookie('civicfix_token');
  return res.json({ message: 'Signed out successfully.' });
});

// GET /api/auth/me — Returns currently authenticated user profile
router.get('/me', authenticate, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;

