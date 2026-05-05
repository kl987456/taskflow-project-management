const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

const BCRYPT_ROUNDS = 12;
const TOKEN_EXPIRY = process.env.JWT_EXPIRES_IN || '7d';

async function register({ name, email, password, role = 'member' }) {
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    const err = new Error('Email is already registered');
    err.status = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const result = await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash, role]
  );

  const user = result.rows[0];
  const token = signToken(user.id);
  return { user, token };
}

async function login({ email, password }) {
  const result = await query(
    'SELECT id, name, email, role, password_hash, is_active FROM users WHERE email = $1',
    [email]
  );

  if (result.rowCount === 0) {
    throw authError();
  }

  const user = result.rows[0];

  if (!user.is_active) {
    const err = new Error('Account has been deactivated');
    err.status = 403;
    throw err;
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw authError();

  delete user.password_hash;
  const token = signToken(user.id);
  return { user, token };
}

async function getProfile(userId) {
  const result = await query(
    'SELECT id, name, email, role, avatar_url, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (result.rowCount === 0) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }
  return result.rows[0];
}

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

// Generic error — same message whether email or password is wrong (prevents enumeration)
function authError() {
  const err = new Error('Invalid email or password');
  err.status = 401;
  return err;
}

module.exports = { register, login, getProfile };
