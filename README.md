# Cure Bliss Nursing Home Website

A full-stack hospital website built with **Node.js + Express** and a **SQLite** database (built into Node, nothing extra to install).

## Features

**For patients**
- Home page with departments, stats and quick links
- Departments page
- Doctors page with a department filter
- Online appointment booking that checks the form and stops double-booking a doctor's time slot
- Contact form

**For hospital staff** (`/admin.html`)
- Password-protected dashboard
- See all appointments, filter by status, and confirm, complete or cancel them
- Read contact-form messages

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.13 or newer.

```powershell
npm install
copy .env.example .env     # then open .env and set your own ADMIN_PASSWORD
npm run dev
```

Open http://localhost:3000. The staff dashboard is at http://localhost:3000/admin.html.

The database file is created automatically in `data/hospital.db`. To start fresh, stop the server and delete the `data` folder.

## Changing doctors, departments or OPD timings

Edit `server/hospital-data.js` and restart the server. The database is updated automatically.

- `opd: [['10:00', '14:00'], ['20:00', '22:00']]` means two OPD sessions (24-hour time).
- `opd: []` means the doctor is **on call only**. They are shown with a "Call" button and can't be booked online.
- `SLOT_MINUTES` at the top sets how long one appointment slot is.

Contact details (phone, address, email, maps, Instagram) are in `public/js/layout.js`, and the contact page is `public/contact.html`.

## Project structure

```
server/
  index.js   API routes and web server
  db.js      database tables and sample data
  auth.js    staff login sessions
public/
  *.html     website pages
  css/       styles
  js/        shared header, footer and helpers
```

## API

| Method | Path | Who | What it does |
|---|---|---|---|
| GET | `/api/departments` | public | list departments |
| GET | `/api/doctors?department=slug` | public | list doctors |
| POST | `/api/appointments` | public | book an appointment |
| POST | `/api/messages` | public | send a contact message |
| POST | `/api/admin/login` | staff | log in |
| GET | `/api/admin/appointments` | staff | all appointments |
| PATCH | `/api/admin/appointments/:id` | staff | change status |
| GET | `/api/admin/messages` | staff | all messages |
| GET | `/api/admin/stats` | staff | dashboard numbers |

## Before going live

The hospital name, doctors, address and phone numbers are **sample data**. Change them in `server/db.js` and `public/js/layout.js`.
This app stores patient names and phone numbers, so use HTTPS, a strong `ADMIN_PASSWORD`, and regular backups of `data/hospital.db`.
