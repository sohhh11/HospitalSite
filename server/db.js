import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = process.env.DB_PATH || join(root, 'data', 'hospital.db');
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS departments (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    slug        TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    description TEXT NOT NULL,
    icon        TEXT NOT NULL DEFAULT '🏥'
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    department_id INTEGER NOT NULL REFERENCES departments(id),
    qualification TEXT NOT NULL,
    experience    INTEGER NOT NULL DEFAULT 0,
    available     TEXT NOT NULL DEFAULT 'Mon-Fri'
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_name TEXT NOT NULL,
    phone        TEXT NOT NULL,
    email        TEXT,
    doctor_id    INTEGER NOT NULL REFERENCES doctors(id),
    date         TEXT NOT NULL,
    time         TEXT NOT NULL,
    reason       TEXT,
    status       TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    subject    TEXT,
    message    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Fill in sample departments and doctors the first time the app runs.
const { n } = db.prepare('SELECT COUNT(*) AS n FROM departments').get();
if (n === 0) {
  const departments = [
    ['cardiology', 'Cardiology', 'Heart and blood vessel care, ECG, echocardiography and cardiac rehabilitation.', '❤️'],
    ['neurology', 'Neurology', 'Diagnosis and treatment of brain, spine and nerve disorders.', '🧠'],
    ['orthopedics', 'Orthopedics', 'Bones, joints, sports injuries and joint replacement surgery.', '🦴'],
    ['pediatrics', 'Pediatrics', 'Complete healthcare for newborns, children and teenagers.', '🧸'],
    ['gynecology', 'Gynecology & Obstetrics', "Women's health, pregnancy care and safe deliveries.", '🤰'],
    ['emergency', 'Emergency & Trauma', '24/7 emergency care with ambulance service and ICU support.', '🚑'],
  ];
  const insertDept = db.prepare('INSERT INTO departments (slug, name, description, icon) VALUES (?, ?, ?, ?)');
  for (const d of departments) insertDept.run(...d);

  const doctors = [
    ['Dr. Anjali Mehta', 'cardiology', 'MBBS, MD, DM (Cardiology)', 15, 'Mon, Wed, Fri'],
    ['Dr. Rahul Deshpande', 'cardiology', 'MBBS, MD (Medicine)', 9, 'Tue, Thu, Sat'],
    ['Dr. Kavita Rao', 'neurology', 'MBBS, MD, DM (Neurology)', 12, 'Mon-Fri'],
    ['Dr. Sameer Kulkarni', 'orthopedics', 'MBBS, MS (Ortho)', 18, 'Mon-Sat'],
    ['Dr. Priya Nair', 'pediatrics', 'MBBS, MD (Pediatrics)', 10, 'Mon-Fri'],
    ['Dr. Neha Joshi', 'gynecology', 'MBBS, MS (OBG)', 14, 'Tue-Sat'],
    ['Dr. Arjun Patil', 'emergency', 'MBBS, MD (Emergency Medicine)', 8, '24/7 rotation'],
  ];
  const deptId = db.prepare('SELECT id FROM departments WHERE slug = ?');
  const insertDoc = db.prepare(
    'INSERT INTO doctors (name, department_id, qualification, experience, available) VALUES (?, ?, ?, ?, ?)'
  );
  for (const [name, slug, qual, exp, avail] of doctors) {
    insertDoc.run(name, deptId.get(slug).id, qual, exp, avail);
  }
}
