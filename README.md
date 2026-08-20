# CampusHub â€” Student Management System

CampusHub is a full-stack student-management application for administrators. It provides a secure sign-in flow, dashboard metrics, student and course CRUD, searchable student records, daily attendance tracking, and a responsive interface.

## Features

- Authentication with server-side session cookies and protected API routes
- Student create, read, update and delete operations
- Course catalogue management
- Attendance recording and log management
- Dashboard metrics for students, courses, and attendance
- Instant search across student details
- Mobile-responsive interface

## Run locally

Requirements: Node.js 18+.

```bash
$env:ADMIN_PASSWORD="choose-a-strong-password"; npm start
```

Then open `http://localhost:3000`.

Administrator account:

```text
Email: admin@campus.edu
Password: admin123
```

The server seeds a local `data.json` database automatically on first start. Set `ADMIN_PASSWORD` before starting the server; do not commit this value. It is ignored by Git, so each fresh clone receives the example data without committing local records.

## Structure

```text
server.js          HTTP server, session authentication, REST API and data persistence
public/index.html  Application layout
public/style.css   Responsive visual design
public/app.js      Client-side dashboard and CRUD interface
```

## API

Protected endpoints include `GET/POST /api/students`, `PUT/DELETE /api/students/:id`, equivalent course and attendance endpoints, plus `GET /api/dashboard`. Sign in through `POST /api/login`.

## Publishing to GitHub

```bash
git init
git add .
git commit -m "Build student management system"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/student-management-system.git
git push -u origin main
```
