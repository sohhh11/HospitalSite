import express from 'express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';
import { SLOT_MINUTES } from './hospital-data.js';
import { checkPassword, login, logout, isLoggedIn, requireAdmin } from './auth.js';
import { rateLimit } from './limits.js';
import {
  LIMITS, MAX_UPCOMING_PER_PHONE, cleanText, checkName, checkPhone, normalizePhone, checkEmail,
  checkBookingDate, checkTime, parseId, checkText,
} from '../public/js/rules.js';

// The hospital is in India: use Indian time for "today" and past-slot checks,
// even when the server itself runs in another time zone (most hosts use UTC).
process.env.TZ ||= 'Asia/Kolkata';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

// Behind a hosting provider's proxy, set TRUST_PROXY=1 so rate limits see each visitor's real IP.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.disable('x-powered-by');

// API writes must be JSON. This also blocks other websites from posting plain HTML forms to us.
app.use('/api', (req, res, next) => {
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) && !req.is('application/json'))
    return res.status(415).json({ errors: ['Requests must be sent as JSON.'] });
  next();
});
app.use(express.json({ limit: '10kb', strict: true }));
app.use(express.static(publicDir));

// ---------- helpers ----------
const localNow = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
};
const today = () => localNow().slice(0, 10);
const nowTime = () => localNow().slice(11, 16);

const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// The request body as a plain object ({} if it is missing, an array or anything else).
const bodyOf = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});

// Collects field errors; answer with fail(res) when any were found.
class Errors {
  constructor() { this.fields = {}; }
  add(field, message) { if (message && !this.fields[field]) this.fields[field] = message; }
  get any() { return Object.keys(this.fields).length > 0; }
  fail(res, status = 400) { return res.status(status).json({ errors: Object.values(this.fields), fields: this.fields }); }
}
// Read a text field: wrong types (objects, arrays) are reported instead of silently converted.
function textField(body, name, errs, opts) {
  const v = cleanText(body[name], opts);
  if (v === null) { errs.add(name, 'Invalid value.'); return ''; }
  return v;
}

// All slot start times for a doctor's OPD ranges, e.g. 10:00, 10:15, ... 13:45.
function slotsFor(schedule) {
  const out = [];
  for (const [from, to] of schedule) {
    for (let m = toMin(from); m + SLOT_MINUTES <= toMin(to); m += SLOT_MINUTES) out.push(toTime(m));
  }
  return out;
}

const getDoctor = db.prepare('SELECT id, schedule FROM doctors WHERE id = ? AND active = 1');
const bookedTimes = db.prepare(
  `SELECT time FROM appointments WHERE doctor_id = ? AND date = ? AND status != 'cancelled'`
);

// Free slots for a doctor on a date (past slots today are left out).
function freeSlots(doctorId, date) {
  const doc = getDoctor.get(doctorId);
  if (!doc) return null;
  const taken = new Set(bookedTimes.all(doctorId, date).map((r) => r.time));
  const cutoff = date === today() ? nowTime() : '';
  return slotsFor(JSON.parse(doc.schedule)).filter((t) => !taken.has(t) && t > cutoff);
}

// Rate limits for the public forms and the staff login.
const bookingLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 30, message: 'Too many booking attempts. Please try again later or call us.' });
const messageLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: 'Too many messages. Please try again in a few minutes.' });
const readLimit = rateLimit({ windowMs: 60 * 1000, max: 120, message: 'Too many requests. Please slow down.' });

const failedLogins = new Map(); // ip -> [timestamps of wrong passwords]
function tooManyFailedLogins(ip) {
  const now = Date.now();
  const list = (failedLogins.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  failedLogins.set(ip, list);
  return list.length >= 5;
}

// Spam bots fill in every field, including the hidden "website" field real visitors never see.
const isBot = (body) => typeof body.website === 'string' && body.website.trim() !== '';

// ---------- public API ----------
app.get('/api/departments', readLimit, (req, res) => {
  res.json(db.prepare('SELECT id, slug, name, description, icon FROM departments ORDER BY sort').all());
});

app.get('/api/doctors', readLimit, (req, res) => {
  const dept = typeof req.query.department === 'string' ? req.query.department : '';
  if (dept && !/^[a-z0-9-]{1,50}$/.test(dept)) return res.status(400).json({ errors: ['Invalid department.'] });

  const rows = db.prepare(`
    SELECT d.id, d.name, d.qualification, d.schedule,
           dep.name AS department, dep.slug AS department_slug
    FROM doctors d JOIN departments dep ON dep.id = d.department_id
    WHERE d.active = 1
    ORDER BY dep.sort, d.id`).all();
  const extras = db.prepare(`
    SELECT dd.doctor_id, dep.slug, dep.name FROM doctor_departments dd
    JOIN departments dep ON dep.id = dd.department_id ORDER BY dep.sort`).all();

  const doctors = rows.map((d) => {
    const schedule = JSON.parse(d.schedule);
    const more = extras.filter((x) => x.doctor_id === d.id);
    return {
      ...d,
      schedule,
      on_call: schedule.length === 0,
      // every department this doctor is listed in, main one first
      departments: [d.department_slug, ...more.map((x) => x.slug)],
      department_names: [d.department, ...more.map((x) => x.name)],
    };
  });
  res.json(dept ? doctors.filter((d) => d.departments.includes(dept)) : doctors);
});

app.get('/api/slots', readLimit, (req, res) => {
  const errs = new Errors();
  const doctorId = parseId(req.query.doctor_id);
  const date = typeof req.query.date === 'string' ? req.query.date : '';
  if (!doctorId) errs.add('doctor_id', 'Please choose a doctor.');
  errs.add('date', checkBookingDate(date, today()));
  if (errs.any) return errs.fail(res);
  const slots = freeSlots(doctorId, date);
  if (!slots) return res.status(404).json({ errors: ['Doctor not found.'] });
  res.json({ slot_minutes: SLOT_MINUTES, slots });
});

app.post('/api/appointments', bookingLimit, (req, res) => {
  const b = bodyOf(req);
  if (isBot(b)) return res.status(201).json({ id: 0, message: 'Appointment request received.' });

  const errs = new Errors();
  const name = textField(b, 'patient_name', errs);
  const phoneRaw = textField(b, 'phone', errs);
  const email = textField(b, 'email', errs).toLowerCase();
  const date = textField(b, 'date', errs);
  const time = textField(b, 'time', errs);
  const reason = textField(b, 'reason', errs, { multiline: true });
  const doctorId = parseId(b.doctor_id);

  errs.add('patient_name', checkName(name));
  errs.add('phone', checkPhone(phoneRaw));
  errs.add('email', checkEmail(email));
  errs.add('date', checkBookingDate(date, today()));
  errs.add('time', checkTime(time));
  errs.add('reason', checkText(reason, { label: 'the reason for visit', max: LIMITS.reason }));

  const doc = doctorId ? getDoctor.get(doctorId) : null;
  if (!doc) errs.add('doctor_id', 'Please choose a doctor.');
  else if (JSON.parse(doc.schedule).length === 0)
    errs.add('doctor_id', 'This doctor is on call only. Please phone the hospital to consult them.');
  if (errs.any) return errs.fail(res);

  if (!slotsFor(JSON.parse(doc.schedule)).includes(time)) {
    errs.add('time', "Please choose a time within the doctor's OPD hours.");
    return errs.fail(res);
  }
  if (!freeSlots(doctorId, date).includes(time)) {
    errs.add('time', 'That time slot is already booked or has passed. Please pick another time.');
    return errs.fail(res, 409);
  }

  const phone = normalizePhone(phoneRaw);
  const sameDay = db.prepare(`SELECT 1 FROM appointments
    WHERE phone = ? AND doctor_id = ? AND date = ? AND status != 'cancelled'`).get(phone, doctorId, date);
  if (sameDay) {
    errs.add('date', 'This mobile number already has an appointment with this doctor on that date.');
    return errs.fail(res, 409);
  }
  const { n: upcoming } = db.prepare(`SELECT COUNT(*) AS n FROM appointments
    WHERE phone = ? AND date >= ? AND status IN ('pending', 'confirmed')`).get(phone, today());
  if (upcoming >= MAX_UPCOMING_PER_PHONE) {
    errs.add('phone', `This mobile number already has ${upcoming} upcoming appointments. Please call us to book more.`);
    return errs.fail(res, 409);
  }

  const r = db.prepare(
    `INSERT INTO appointments (patient_name, phone, email, doctor_id, date, time, reason)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(name, phone, email || null, doctorId, date, time, reason || null);
  res.status(201).json({ id: Number(r.lastInsertRowid), message: 'Appointment request received.' });
});

app.post('/api/messages', messageLimit, (req, res) => {
  const b = bodyOf(req);
  if (isBot(b)) return res.status(201).json({ message: 'Thank you! We will get back to you soon.' });

  const errs = new Errors();
  const name = textField(b, 'name', errs);
  const email = textField(b, 'email', errs).toLowerCase();
  const subject = textField(b, 'subject', errs);
  const message = textField(b, 'message', errs, { multiline: true });

  errs.add('name', checkName(name));
  errs.add('email', checkEmail(email, { required: true }));
  errs.add('subject', checkText(subject, { label: 'the subject', max: LIMITS.subject }));
  errs.add('message', checkText(message, { label: 'your message', min: 10, max: LIMITS.message, required: true }));
  if (errs.any) return errs.fail(res);

  db.prepare('INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)').run(
    name, email, subject || null, message
  );
  res.status(201).json({ message: 'Thank you! We will get back to you soon.' });
});

// ---------- staff (admin) API ----------
app.post('/api/admin/login', (req, res) => {
  if (!process.env.ADMIN_PASSWORD)
    return res.status(503).json({ error: 'Admin login is disabled: set ADMIN_PASSWORD in the .env file.' });
  if (tooManyFailedLogins(req.ip)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  const password = bodyOf(req).password;
  if (typeof password !== 'string' || password.length > LIMITS.password || !checkPassword(password)) {
    failedLogins.get(req.ip).push(Date.now());
    return res.status(401).json({ error: 'Wrong password.' });
  }
  failedLogins.delete(req.ip);
  login(res);
  res.json({ ok: true });
});

app.post('/api/admin/logout', (req, res) => {
  logout(req, res);
  res.json({ ok: true });
});

app.get('/api/admin/me', (req, res) => res.json({ loggedIn: isLoggedIn(req) }));

app.get('/api/admin/appointments', requireAdmin, (req, res) => {
  res.json(
    db.prepare(
      `SELECT a.*, d.name AS doctor, dep.name AS department
       FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       JOIN departments dep ON dep.id = d.department_id
       ORDER BY a.date DESC, a.time DESC`
    ).all()
  );
});

app.patch('/api/admin/appointments/:id', requireAdmin, (req, res) => {
  const id = parseId(req.params.id);
  const status = bodyOf(req).status;
  if (!id) return res.status(400).json({ error: 'Invalid appointment number.' });
  if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status))
    return res.status(400).json({ error: 'Invalid status.' });
  const r = db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, id);
  if (r.changes === 0) return res.status(404).json({ error: 'Appointment not found.' });
  res.json({ ok: true });
});

app.get('/api/admin/messages', requireAdmin, (req, res) => {
  res.json(db.prepare('SELECT * FROM messages ORDER BY created_at DESC').all());
});

app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const count = (sql, ...p) => db.prepare(sql).get(...p).n;
  res.json({
    doctors: count('SELECT COUNT(*) AS n FROM doctors WHERE active = 1'),
    pending: count(`SELECT COUNT(*) AS n FROM appointments WHERE status = 'pending'`),
    today: count(`SELECT COUNT(*) AS n FROM appointments WHERE date = ? AND status != 'cancelled'`, today()),
    messages: count('SELECT COUNT(*) AS n FROM messages'),
  });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((req, res) => res.status(404).sendFile(join(publicDir, '404.html')));

// Broken or oversized requests get a short JSON answer, never a stack trace.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ errors: ['The request could not be read.'] });
  if (err.type === 'entity.too.large') return res.status(413).json({ errors: ['The request is too large.'] });
  console.error(err);
  res.status(500).json({ errors: ['Something went wrong. Please try again or call us.'] });
});

app.listen(PORT, () => {
  console.log(`Hospital site running at http://localhost:${PORT}`);
  if (!process.env.ADMIN_PASSWORD) console.log('Note: set ADMIN_PASSWORD in .env to enable the staff dashboard.');
});
