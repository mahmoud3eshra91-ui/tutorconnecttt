# TutorConnect backend

A runnable Express + TypeScript API for the existing TutorConnect Supabase PostgreSQL schema. It uses `pg`, Argon2id password hashing, `jose` JWTs, Zod validation, dotenv, and CORS. The API never returns password hashes. The SQL migration is additive and keeps existing rows.

## Prerequisites

- Node.js 20 or newer and npm
- Your existing Supabase PostgreSQL project and database connection string
- The original schema already applied: `students`, `tutors`, `subjects`, `tutor_subjects`, `bookings`, and `reviews`

## 1. Install and configure

In this folder, run:

```sh
npm install
```

Copy `.env.example` to `.env`. Set `DATABASE_URL` to the PostgreSQL connection string from Supabase, `FRONTEND_URL` to your Vite origin, and `JWT_SECRET` to a fresh random value at least 32 characters long. For example, generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Keep `.env` private; the database URL and JWT secret belong only on the backend.

## 2. Apply the migration

Back up the database using your normal Supabase process. Then run `database/migrations/001_auth_and_booking_additions.sql` once in the Supabase SQL Editor. It creates `users`, adds nullable user links to students and tutors, adds `bookings.student_phone`, and allows new accounts to use the central password hash. Existing hashes, records, and tables are preserved. Existing profile rows remain unlinked; link them deliberately if needed. Do not run the backend before this migration is applied.

## 3. Create the first receptionist

Public registration allows only student and tutor roles. To create a receptionist, temporarily set `RECEPTIONIST_EMAIL` and `RECEPTIONIST_PASSWORD` (12+ characters) in `.env`, then run:

```sh
npm run create:receptionist
```

The command hashes the password and inserts the receptionist only if that email is unused. Remove those temporary variables after provisioning. For additional receptionists, repeat with a new email.

## 4. Run the API

```sh
npm run dev
```

The server starts at `http://localhost:3000`. Check `GET /health`, then make a production compile with `npm run build`; run the compiled app with `npm start`.

## API routes

All request bodies are JSON. IDs are UUIDs. Protected requests send `Authorization: Bearer <token>`. Error responses use `{ "error": "..." }`; validation errors also include field details. JWTs expire after one hour.

| Method and path | Access | Purpose |
|---|---|---|
| `GET /health` | Public | Health check |
| `POST /api/auth/register` | Public | Create student or tutor; password minimum 12 chars. Tutor registration also requires `hourly_rate`. Returns token and safe user fields. |
| `POST /api/auth/login` | Public | Verify credentials and return token and safe user fields. |
| `GET /api/auth/me` | Any signed-in role | Current account |
| `GET /api/tutors?subject=...&min_rate=...&max_rate=...` | Public | Browse tutors and subjects; maximum 100 |
| `GET /api/tutors/:id` | Public | Tutor detail |
| `GET /api/students/me` | Student | Current student profile |
| `PATCH /api/students/me` | Student | Update `full_name` and/or `phone` |
| `POST /api/bookings` | Student | Book a lesson; fields: `tutor_id`, `subject_id`, `lesson_date` (`YYYY-MM-DD`), `start_time` (`HH:MM`), optional `duration_minutes` (15–480, default 60), and required `student_phone` |
| `GET /api/bookings` | Student, tutor, receptionist | Own bookings for students/tutors; all bookings for receptionist (maximum 500) |
| `PATCH /api/bookings/:id/status` | Assigned tutor or receptionist | Set `confirmed`, `declined`, `cancelled`, or `completed`; only pending bookings can be confirmed/declined, and confirmed bookings may be cancelled/completed |

Booking price is calculated server-side from the tutor's hourly rate and duration; clients cannot choose a price. Tutors can change only their own bookings. Students cannot change booking statuses. The receptionist dashboard uses the same bookings list route and is role-gated by the signed token.

## Try the routes with curl

Register a student:

```sh
curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d '{"full_name":"Amina Hassan","email":"amina@example.com","password":"use-a-long-password-here","role":"student","phone":"01000000000"}'
```

Register a tutor (copy the returned token for protected calls):

```sh
curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d '{"full_name":"Omar Ali","email":"omar@example.com","password":"use-a-different-long-password","role":"tutor","hourly_rate":250}'
```

Login:

```sh
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"email":"amina@example.com","password":"use-a-long-password-here"}'
```

Call the student page routes with its token:

```sh
curl http://localhost:3000/api/students/me -H "Authorization: Bearer STUDENT_TOKEN"
curl http://localhost:3000/api/bookings -H "Authorization: Bearer STUDENT_TOKEN"
```

Create a booking using existing tutor and subject UUIDs:

```sh
curl -X POST http://localhost:3000/api/bookings -H "Authorization: Bearer STUDENT_TOKEN" -H "Content-Type: application/json" -d '{"tutor_id":"TUTOR_UUID","subject_id":"SUBJECT_UUID","lesson_date":"2027-01-15","start_time":"14:00","duration_minutes":60,"student_phone":"01000000000"}'
```

Browse tutors with optional filters:

```sh
curl "http://localhost:3000/api/tutors?subject=Mathematics&max_rate=500"
```

The receptionist logs in like other users and calls `GET /api/bookings` with the receptionist token. To update a booking, use a tutor token for that assigned tutor or the receptionist token:

```sh
curl -X PATCH http://localhost:3000/api/bookings/BOOKING_UUID/status -H "Authorization: Bearer RECEPTIONIST_TOKEN" -H "Content-Type: application/json" -d '{"status":"confirmed"}'
```

## How the React page calls the API

```ts
const response = await fetch(`${import.meta.env.VITE_API_URL}/api/bookings`, {
  headers: { Authorization: `Bearer ${token}` },
});
if (!response.ok) throw new Error((await response.json()).error);
const { bookings } = await response.json();
```

Set the frontend's `VITE_API_URL` to the deployed API's public URL. Never put `DATABASE_URL` or `JWT_SECRET` in a Vite environment variable. For production, serve over HTTPS, configure `FRONTEND_URL` to the exact frontend origin, and set backend environment variables in the hosting dashboard.

## Existing schema assumptions

This project follows the SQL from the referenced conversation: UUID IDs and the columns `students(full_name,email,password_hash,phone)`, `tutors(full_name,email,password_hash,hourly_rate,...)`, `subjects(name,...)`, `tutor_subjects(tutor_id,subject_id)`, and `bookings(student_id,tutor_id,subject_id,lesson_date,start_time,duration_minutes,status,price)`. The migration adds the central `users` table and profile links plus `student_phone`. No schema is dropped or data deleted.
