import express from 'express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';
import { SLOT_MINUTES } from './hospital-data.js';
import { checkPassword, login, logout, isLoggedIn, requireAdmin } from './auth.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

app.use(express.json({ limit: '20kb' }));
app.use(express.static(publicDir));

// ---------- helpers ----------
const clean = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPhone = (v) => /^[+\d][\d\s-]{6,18}$/.test(v);
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
// Today's date and time in the server's local time zone (toISOString alone would give UTC).
const localNow = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
};
const today = () => localNow().slice(0, 10);
const nowTime = () => localNow().slice(11, 16);

const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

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

// Login attempt limiter: 5 tries per 15 minutes per IP.
const attempts = new Map();
function tooManyAttempts(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  attempts.set(ip, list);
  return list.length >= 5;
}

// ---------- public API ----------
app.get('/api/departments', (req, res) => {
  res.json(db.prepare('SELECT id, slug, name, description, icon FROM departments ORDER BY sort').all());
});

app.get('/api/doctors', (req, res) => {
  const dept = clean(req.query.department, 50);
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

app.get('/api/slots', (req, res) => {
  const date = clean(req.query.date, 10);
  if (!isDate(date) || date < today()) return res.status(400).json({ error: 'Invalid date.' });
  const slots = freeSlots(Number(req.query.doctor_id), date);
  if (!slots) return res.status(404).json({ error: 'Doctor not found.' });
  res.json({ slot_minutes: SLOT_MINUTES, slots });
});

app.post('/api/appointments', (req, res) => {
  const b = req.body || {};
  const a = {
    patient_name: clean(b.patient_name, 100),
    phone: clean(b.phone, 20),
    email: clean(b.email, 120),
    doctor_id: Number(b.doctor_id),
    date: clean(b.date, 10),
    time: clean(b.time, 5),
    reason: clean(b.reason, 500),
  };
  const errors = [];
  if (a.patient_name.length < 2) errors.push('Please enter the patient name.');
  if (!isPhone(a.phone)) errors.push('Please enter a valid phone number.');
  if (a.email && !isEmail(a.email)) errors.push('Please enter a valid email address.');
  const doc = Number.isInteger(a.doctor_id) ? getDoctor.get(a.doctor_id) : null;
  if (!doc) errors.push('Please choose a doctor.');
  else if (JSON.parse(doc.schedule).length === 0)
    errors.push('This doctor is on call only. Please phone the hospital to consult them.');
  if (!isDate(a.date) || a.date < today()) errors.push('Please choose a date from today onwards.');
  if (!isTime(a.time)) errors.push('Please choose a time.');
  if (errors.length) return res.status(400).json({ errors });

  if (!slotsFor(JSON.parse(doc.schedule)).includes(a.time))
    return res.status(400).json({ errors: ["Please choose a time within the doctor's OPD hours."] });
  if (!freeSlots(a.doctor_id, a.date).includes(a.time))
    return res.status(409).json({ errors: ['That time slot is already booked or has passed. Please pick another time.'] });

  const r = db
    .prepare(
      `INSERT INTO appointments (patient_name, phone, email, doctor_id, date, time, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(a.patient_name, a.phone, a.email || null, a.doctor_id, a.date, a.time, a.reason || null);
  res.status(201).json({ id: Number(r.lastInsertRowid), message: 'Appointment request received.' });
});

app.post('/api/messages', (req, res) => {
  const b = req.body || {};
  const m = {
    name: clean(b.name, 100),
    email: clean(b.email, 120),
    subject: clean(b.subject, 150),
    message: clean(b.message, 2000),
  };
  const errors = [];
  if (m.name.length < 2) errors.push('Please enter your name.');
  if (!isEmail(m.email)) errors.push('Please enter a valid email address.');
  if (m.message.length < 5) errors.push('Please write a message.');
  if (errors.length) return res.status(400).json({ errors });
  db.prepare('INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)').run(
    m.name, m.email, m.subject || null, m.message
  );
  res.status(201).json({ message: 'Thank you! We will get back to you soon.' });
});

// ---------- staff (admin) API ----------
app.post('/api/admin/login', (req, res) => {
  if (!process.env.ADMIN_PASSWORD)
    return res.status(503).json({ error: 'Admin login is disabled: set ADMIN_PASSWORD in the .env file.' });
  if (tooManyAttempts(req.ip)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  if (!checkPassword(req.body?.password || '')) {
    attempts.get(req.ip).push(Date.now());
    return res.status(401).json({ error: 'Wrong password.' });
  }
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
    db
      .prepare(
        `SELECT a.*, d.name AS doctor, dep.name AS department
         FROM appointments a
         JOIN doctors d ON d.id = a.doctor_id
         JOIN departments dep ON dep.id = d.department_id
         ORDER BY a.date DESC, a.time DESC`
      )
      .all()
  );
});

app.patch('/api/admin/appointments/:id', requireAdmin, (req, res) => {
  const status = clean(req.body?.status, 20);
  if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status))
    return res.status(400).json({ error: 'Invalid status.' });
  const r = db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, Number(req.params.id));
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

app.listen(PORT, () => {
  console.log(`Hospital site running at http://localhost:${PORT}`);
  if (!process.env.ADMIN_PASSWORD) console.log('Note: set ADMIN_PASSWORD in .env to enable the staff dashboard.');
});
