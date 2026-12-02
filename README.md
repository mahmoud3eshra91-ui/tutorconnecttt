# TutorConnect project

This folder contains the frontend and backend as separate projects. The frontend is React + Vite; the backend is Express + TypeScript and connects to the existing PostgreSQL database.

## Start the backend

1. Install Node.js 20 or newer, then open a terminal in `backend`.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET` (at least 32 characters), and `FRONTEND_URL=http://localhost:5173`.
4. Apply `database/migrations/001_auth_and_booking_additions.sql` to the existing database as described in `backend/README.md`.
5. Run `npm run dev` and leave this terminal open. The API runs on `http://localhost:3000`.

## Start the frontend

In a second terminal, open `frontend`.

1. Run `npm install`.
2. Copy `.env.example` to `.env`. Set `VITE_API_URL=http://localhost:3000`.
3. Run `npm run dev` and open the address Vite prints (usually `http://localhost:5173`).

Keep `DATABASE_URL` and `JWT_SECRET` only in the backend `.env`. Never put them in the frontend `.env`.
