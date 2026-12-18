const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { query } = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  displayName: z.string().trim().min(1, 'Display name is required').max(60),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(255),
  password: z.string().min(1, 'Password is required').max(128),
});

const guestSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
});

function formatUser(row) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    isGuest: Boolean(row.is_guest),
    createdAt: row.created_at,
  };
}

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration payload' });
  }

  const email = parsed.data.email.toLowerCase();
  const { password, displayName } = parsed.data;

  try {
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (email, password_hash, display_name, is_guest)
       VALUES ($1, $2, $3, false)
       RETURNING id, email, display_name, is_guest, created_at`,
      [email, passwordHash, displayName]
    );

    const userRow = result.rows[0];
    const token = signToken(userRow);
    return res.status(201).json({ token, user: formatUser(userRow) });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Failed to create account' });
  }
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login payload' });
  }

  const email = parsed.data.email.toLowerCase();
  const { password } = parsed.data;

  try {
    const result = await query(
      `SELECT id, email, password_hash, display_name, is_guest, created_at
       FROM users
       WHERE email = $1 AND is_guest = false`,
      [email]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const userRow = result.rows[0];
    if (!userRow.password_hash) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(userRow);
    return res.json({ token, user: formatUser(userRow) });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Failed to sign in' });
  }
});

router.post('/guest', async (req, res) => {
  const parsed = guestSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid guest payload' });
  }

  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const displayName = parsed.data.displayName || `Guest ${suffix}`;

  try {
    const result = await query(
      `INSERT INTO users (email, password_hash, display_name, is_guest)
       VALUES (NULL, NULL, $1, true)
       RETURNING id, email, display_name, is_guest, created_at`,
      [displayName]
    );

    const userRow = result.rows[0];
    const token = signToken(userRow);
    return res.status(201).json({ token, user: formatUser(userRow) });
  } catch (err) {
    console.error('Guest login error:', err);
    return res.status(500).json({ error: 'Failed to create guest session' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, email, display_name, is_guest, created_at
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({ user: formatUser(result.rows[0]) });
  } catch (err) {
    console.error('Auth me error:', err);
    return res.status(500).json({ error: 'Failed to fetch current user' });
  }
});

module.exports = router;
