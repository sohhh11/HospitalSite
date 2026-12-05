// Validation rules shared by the server (the final check) and the browser (instant feedback).
// Every checkX() returns an error message, or '' when the value is fine.

export const LIMITS = { name: 100, email: 254, phone: 16, reason: 500, subject: 150, message: 2000, password: 200 };
export const BOOK_AHEAD_DAYS = 60;
export const MAX_UPCOMING_PER_PHONE = 3;

// Invisible / control characters that have no place in form text
// (keeps tab and newline; removes zero-width and text-direction tricks).
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁠-⁤﻿]/g;

// Tidy user text. Returns null if the value is not text at all (e.g. an object sent by a script).
export function cleanText(value, { multiline = false } = {}) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  let s = String(value).normalize('NFC').replace(CONTROL, '');
  s = multiline
    ? s.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n')
    : s.replace(/\s+/g, ' ');
  return s.trim();
}

// Names: letters in any language (Hindi, Marathi, English...), spaces, dot, hyphen, apostrophe.
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
export function checkName(s) {
  if (!s) return 'Please enter the name.';
  if (s.length < 2) return 'Name is too short.';
  if (s.length > LIMITS.name) return `Name must be at most ${LIMITS.name} characters.`;
  if (!NAME_RE.test(s)) return 'Name can only contain letters, spaces, dots, hyphens and apostrophes.';
  if (!/\p{L}.*\p{L}/u.test(s)) return 'Please enter a real name.';
  return '';
}

// Indian mobile numbers. Accepts "98765 43210", "+91 98765-43210", "098765 43210".
export function normalizePhone(s) {
  let d = String(s).replace(/[\s\-().]/g, '');
  if (/^\+91\d{10}$/.test(d)) d = d.slice(3);
  else if (/^91\d{10}$/.test(d)) d = d.slice(2);
  else if (/^0\d{10}$/.test(d)) d = d.slice(1);
  return d;
}
export function checkPhone(s) {
  if (!s) return 'Please enter a mobile number.';
  if (s.length > LIMITS.phone) return 'Mobile number is too long.';
  const d = normalizePhone(s);
  if (!/^\d+$/.test(d)) return 'Mobile number can only contain digits.';
  if (!/^[6-9]\d{9}$/.test(d)) return 'Please enter a valid 10-digit Indian mobile number.';
  if (/^(\d)\1{9}$/.test(d)) return 'Please enter a real mobile number.';
  return '';
}

const EMAIL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,24}$/;
export function checkEmail(s, { required = false } = {}) {
  if (!s) return required ? 'Please enter your email address.' : '';
  if (s.length > LIMITS.email) return 'Email address is too long.';
  if (!EMAIL_RE.test(s)) return 'Please enter a valid email address, like name@example.com.';
  return '';
}

// Dates are "YYYY-MM-DD" strings; today is passed in so server and browser can each use their own clock.
export function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
export function isRealDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return false;
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return dt.getUTCFullYear() === +m[1] && dt.getUTCMonth() + 1 === +m[2] && dt.getUTCDate() === +m[3];
}
export function checkBookingDate(s, today) {
  if (!s) return 'Please choose a date.';
  if (!isRealDate(s)) return 'Please choose a valid date.';
  if (s < today) return 'Please choose a date from today onwards.';
  if (s > addDays(today, BOOK_AHEAD_DAYS)) return `Appointments can be booked up to ${BOOK_AHEAD_DAYS} days ahead.`;
  return '';
}

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export function checkTime(s) {
  if (!s) return 'Please choose a time.';
  if (!TIME_RE.test(s)) return 'Please choose a valid time.';
  return '';
}

// Positive whole-number IDs (doctor, appointment). Returns the number, or null.
export function parseId(v) {
  if (typeof v === 'number') return Number.isSafeInteger(v) && v > 0 ? v : null;
  if (typeof v === 'string' && /^[1-9]\d{0,8}$/.test(v.trim())) return Number(v.trim());
  return null;
}

// Free text (reason for visit, subject, message).
export function checkText(s, { label, min = 0, max, required = false }) {
  if (!s) return required ? `Please enter ${label}.` : '';
  if (s.length < min) return `${label[0].toUpperCase() + label.slice(1)} is too short (at least ${min} characters).`;
  if (s.length > max) return `${label[0].toUpperCase() + label.slice(1)} must be at most ${max} characters.`;
  const links = (s.match(/https?:\/\/|www\./gi) || []).length;
  if (links > 2) return 'Please remove the links from your text.';
  return '';
}
