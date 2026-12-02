# TutorConnect

React + Vite frontend and Express + TypeScript API in one GitHub repository. The API uses PostgreSQL on Supabase through `pg`; the browser talks only to the API.

## Before deployment

1. Install Node.js 24 LTS and Git for Windows. Restart VS Code after installing them.
2. From the VS Code terminal, open this project folder (`TutorConnect`) and check `node --version`, `npm.cmd --version`, and `git --version`.
3. In Supabase, open the SQL Editor. For a new/empty database, run `backend/database/migrations/000_base_schema.sql` first, then run `backend/database/migrations/001_auth_and_booking_additions.sql`. If your existing tables already exist, the base script leaves them as-is; the second script adds the authentication fields the API needs. These scripts do not repair a pre-existing table with a different set of columns, so check its structure first. Back up an existing database before changing it.
4. Push this repository to GitHub using the commands below. Never commit `.env` files.

## Push to GitHub from VS Code

Open **Terminal → New Terminal** in VS Code. Run these commands from this project root:

```powershell
git status
git add .
git commit -m "Prepare TutorConnect for deployment"
git push -u origin main
```

If GitHub asks you to sign in, complete the browser sign-in. Do not paste a GitHub token into chat or into source files.

## Deploy the backend to Render

Create a **Web Service** from the GitHub repository. Set **Root Directory** to `backend`, **Build Command** to `npm ci && npm run build`, **Start Command** to `npm start`, and health check path to `/health`. Add these environment variables in Render (use the Supabase **Session pooler** URI from the Supabase Connect panel):

```text
NODE_ENV=production
DATABASE_URL=<Supabase PostgreSQL connection string>
JWT_SECRET=<fresh random value of at least 32 characters>
FRONTEND_URL=<your Vercel site origin, with no trailing slash>
```

Render supplies `PORT`; do not set it manually. Keep `DATABASE_URL` and `JWT_SECRET` in Render only. Generate a new JWT secret for production; do not reuse a value shared in chat.

After deployment, confirm `https://<your-render-service>.onrender.com/health` returns `{"status":"ok"}`.

## Deploy the frontend to Vercel

Import the same GitHub repository as a Vercel project. Set **Root Directory** to `frontend`; Vercel detects Vite from the package and `pnpm-lock.yaml`. Add `VITE_API_URL` as the backend origin, for example `https://<your-render-service>.onrender.com` (no `/api` suffix). Deploy, then copy the Vercel production origin into Render's `FRONTEND_URL` and redeploy the API if needed.

Never put `DATABASE_URL`, `JWT_SECRET`, or Supabase service-role credentials in Vercel or any `VITE_` variable. Vite variables are included in browser code.

## Local development

Use two VS Code terminals. For the backend terminal:

```powershell
cd backend
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Set `DATABASE_URL` and a private local `JWT_SECRET` in `backend/.env`. Set `FRONTEND_URL=http://localhost:5173`.

For the frontend terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm.cmd install
npm.cmd run dev
```

Set `VITE_API_URL=http://localhost:3000` in `frontend/.env`, then open the Vite address (usually `http://localhost:5173`). `npm.cmd` avoids the common PowerShell script-policy error caused by `npm.ps1`.

## Build checks

```powershell
cd frontend
npm.cmd run build
cd ..\backend
npm.cmd ci
npm.cmd run build
```

The frontend has no automated test script. The API's current validation here is its TypeScript production build; test sign-up, login, tutor search, and booking flows against a staging database before real users rely on it.
