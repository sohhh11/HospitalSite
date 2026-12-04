import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';

// Simple staff login: one admin password from the ADMIN_PASSWORD env variable,
// sessions kept in memory (they reset when the server restarts).
const sessions = new Map(); // token -> expiry time (ms)
const SESSION_MS = 8 * 60 * 60 * 1000;
const COOKIE = 'admin_session';

function sha(s) {
  return createHash('sha256').update(String(s)).digest();
}

export function checkPassword(given) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  return timingSafeEqual(sha(given), sha(real));
}

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export function login(res) {
  const token = randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + SESSION_MS);
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_MS,
  });
}

export function logout(req, res) {
  const token = readCookie(req, COOKIE);
  if (token) sessions.delete(token);
  res.clearCookie(COOKIE);
}

export function isLoggedIn(req) {
  const token = readCookie(req, COOKIE);
  const expiry = token && sessions.get(token);
  if (!expiry) return false;
  if (expiry < Date.now()) {
    sessions.delete(token);
    return false;
  }
  return true;
}

export function requireAdmin(req, res, next) {
  if (isLoggedIn(req)) return next();
  res.status(401).json({ error: 'Please log in.' });
}
