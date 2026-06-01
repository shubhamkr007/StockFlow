# Deployment Guide

This guide deploys the **backend to Render** (or Railway/Fly.io), the
**frontend to Vercel** (or Netlify), and publishes the **backend image to Docker
Hub**. The app is platform-agnostic — it only needs `DATABASE_URL` and `PORT`.

## 0. Prerequisites

- A GitHub repository containing this project.
- Accounts on Render (or Railway), Vercel (or Netlify) and Docker Hub.

---

## 1. Backend → Render

### 1a. Create the database

1. Render dashboard → **New → PostgreSQL** (free tier is fine).
2. Once created, copy the **Internal Database URL** (looks like
   `postgresql://user:pass@host:5432/db`).

### 1b. Create the web service

1. **New → Web Service** → connect your repo.
2. **Root Directory:** `backend` · **Runtime:** `Docker` (it detects the Dockerfile).
3. **Health Check Path:** `/api/v1/health`.
4. Add environment variables:

   | Key                    | Value                                              |
   | ---------------------- | -------------------------------------------------- |
   | `DATABASE_URL`         | the Internal Database URL from step 1a             |
   | `ENVIRONMENT`          | `production`                                       |
   | `LOG_JSON`             | `true`                                             |
   | `BACKEND_CORS_ORIGINS` | `https://<your-frontend>.vercel.app`               |
   | `SEED_DB`              | `true` (first deploy only, then set to `false`)    |

5. Deploy. The container runs `alembic upgrade head` on boot, seeds demo data if
   enabled, then starts Gunicorn. Render injects `PORT` automatically.

Your API is now at `https://<your-backend>.onrender.com` — verify
`/api/v1/health` and `/docs`.

> **Railway / Fly.io** work the same way: point at `backend/`, add `DATABASE_URL`,
> expose the detected port. Fly users can run `fly launch` from `backend/`.

---

## 2. Backend image → Docker Hub

```bash
# from the repo root
docker build -t <dockerhub-username>/stockflow-backend:1.0.0 ./backend
docker tag  <dockerhub-username>/stockflow-backend:1.0.0 <dockerhub-username>/stockflow-backend:latest

docker login
docker push <dockerhub-username>/stockflow-backend:1.0.0
docker push <dockerhub-username>/stockflow-backend:latest
```

The published image is the backend deliverable. Render can deploy directly from
it (**New → Web Service → Deploy an existing image**) instead of building from
source if you prefer.

---

## 3. Frontend → Vercel

1. Vercel → **Add New → Project** → import the repo.
2. **Root Directory:** `frontend` · **Framework Preset:** Vite (auto-detected).
   - Build command: `npm run build` · Output directory: `dist`.
3. Add an environment variable:

   | Key            | Value                                               |
   | -------------- | --------------------------------------------------- |
   | `VITE_API_URL` | `https://<your-backend>.onrender.com/api/v1`        |

4. Deploy. Vercel handles SPA routing automatically.
5. **Important:** go back to the backend and make sure `BACKEND_CORS_ORIGINS`
   includes the resulting Vercel URL, then redeploy the backend.

### Netlify alternative

- Base directory `frontend`, build `npm run build`, publish `dist`.
- Add env `VITE_API_URL` as above.
- Add a SPA redirect — create `frontend/public/_redirects` containing:
  `/*  /index.html  200`

---

## 4. Post-deploy checklist

- [ ] `https://<backend>/api/v1/health` returns `{"status":"ok"}`.
- [ ] `https://<backend>/docs` loads the Swagger UI.
- [ ] Frontend loads and the dashboard shows data.
- [ ] Creating a product/customer/order from the UI works end-to-end.
- [ ] Backend `BACKEND_CORS_ORIGINS` contains the exact frontend origin.
- [ ] `SEED_DB` set back to `false` after the first successful deploy.

## Troubleshooting

| Symptom                              | Likely cause / fix                                            |
| ------------------------------------ | ------------------------------------------------------------- |
| CORS error in the browser console    | Frontend origin missing from `BACKEND_CORS_ORIGINS`           |
| Frontend calls `localhost`           | `VITE_API_URL` not set at build time on the host              |
| `relation "products" does not exist` | Migrations didn't run — check backend start logs              |
| 502 on first request (Render free)   | Service cold-started; retry after a few seconds               |
