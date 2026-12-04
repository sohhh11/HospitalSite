# CityCare Hospital Website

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

The database file is created automatically in `data/hospital.db` and filled with sample departments and doctors the first time the app runs. To start fresh, stop the server and delete the `data` folder.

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
