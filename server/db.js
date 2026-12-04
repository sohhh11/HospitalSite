import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { departments, doctors } from './hospital-data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = process.env.DB_PATH || join(root, 'data', 'hospital.db');
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

// The first version of this site used sample data and an older doctors table
// (with an "available" column). If that database is found, start fresh once.
const oldCols = db.prepare(`SELECT name FROM pragma_table_info('doctors')`).all().map((c) => c.name);
if (oldCols.length && !oldCols.includes('schedule')) {
  db.exec('PRAGMA foreign_keys = OFF; DROP TABLE IF EXISTS appointments; DROP TABLE IF EXISTS doctors; DROP TABLE IF EXISTS departments; PRAGMA foreign_keys = ON;');
}

db.exec(`
  CREATE TABLE IF NOT EXISTS departments (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    slug        TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    description TEXT NOT NULL,
    icon        TEXT NOT NULL DEFAULT '🏥',
    sort        INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL UNIQUE,
    department_id INTEGER NOT NULL REFERENCES departments(id),
    qualification TEXT,
    -- OPD hours as JSON: [["10:00","14:00"],["20:00","22:00"]]. Empty list = on call only.
    schedule      TEXT NOT NULL DEFAULT '[]',
    active        INTEGER NOT NULL DEFAULT 1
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

// Keep departments and doctors in step with server/hospital-data.js on every start.
// Edit that file to add a doctor or change timings, then restart the server.
// Doctors removed from the file are hidden (not deleted), so their old appointments stay intact.
const upsertDept = db.prepare(`
  INSERT INTO departments (slug, name, description, icon, sort) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(slug) DO UPDATE SET name = excluded.name, description = excluded.description,
    icon = excluded.icon, sort = excluded.sort`);
const deptId = db.prepare('SELECT id FROM departments WHERE slug = ?');
const upsertDoc = db.prepare(`
  INSERT INTO doctors (name, department_id, qualification, schedule, active) VALUES (?, ?, ?, ?, 1)
  ON CONFLICT(name) DO UPDATE SET department_id = excluded.department_id,
    qualification = excluded.qualification, schedule = excluded.schedule, active = 1`);

db.exec('BEGIN');
try {
  departments.forEach((d, i) => upsertDept.run(d.slug, d.name, d.description, d.icon, i));
  db.exec('UPDATE doctors SET active = 0');
  for (const doc of doctors) {
    const dept = deptId.get(doc.department);
    if (!dept) throw new Error(`Doctor ${doc.name}: unknown department "${doc.department}"`);
    upsertDoc.run(doc.name, dept.id, doc.qualification || null, JSON.stringify(doc.opd || []));
  }
  const slugs = departments.map((d) => d.slug);
  db.prepare(`DELETE FROM departments WHERE slug NOT IN (${slugs.map(() => '?').join(',')})
              AND id NOT IN (SELECT department_id FROM doctors)`).run(...slugs);
  db.exec('COMMIT');
} catch (err) {
  db.exec('ROLLBACK');
  throw err;
}
