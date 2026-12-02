# TutorConnect frontend

React + Vite frontend for TutorConnect. This folder can be deployed to Vercel independently from the backend.

## Deploy to Vercel

1. Push this frontend folder to a Git repository, or upload the included frontend ZIP through Vercel's project flow.
2. Configure the Vercel project root as this `frontend` directory if the repository also contains the backend.
3. Set the build command to `npm run build` and output directory to `dist` (Vercel normally detects Vite automatically).
4. In Vercel Project Settings → Environment Variables, add `VITE_API_URL` with the public base URL of your deployed backend. Use the origin only, for example `https://api.example.com`, without `/api`.
5. Redeploy after setting the variable.
6. Set the backend's `FRONTEND_URL` to the deployed Vercel site origin so its CORS policy accepts browser requests.

`vercel.json` enables client-side route fallback for React Router. Do not add database credentials or `JWT_SECRET` to Vercel frontend environment variables.

## Local development

Requires Node.js 20.19+ and npm.

1. Run `npm install`.
2. Copy `.env.example` to `.env` and set `VITE_API_URL` to your local backend origin, such as `http://localhost:3000`.
3. Run `npm run dev`.

Run `npm run build` to verify or create the static production output in `dist/`.

The frontend calls the supplied Express endpoints for authentication, tutor search and profiles, student profile, and bookings. The backend returns bearer tokens in JSON; they stay in React memory, so a page reload requires logging in again. Backend limitations such as no tutor profile editing, reviews, or student cancellation remain documented by the UI/API behavior.
