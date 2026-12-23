# BrandForge AI — repaired source, local setup

This is a separate source copy. The original uploaded archive, existing database, private environments, JWT logic and CSS were not modified. Extract into a separate directory first. The source package intentionally excludes installed dependencies, build output, caches and private `.env` files.

## Before starting on Windows

- Restore your **original** backend `.env` from the old project into this copy's `backend` directory. Do not paste credentials into a terminal message or commit the file. Keep the same secret key, database connection and frontend origin to maintain your existing auth/data.
- Make sure your existing PostgreSQL service and database are running. This project does not install/start your PostgreSQL service automatically. Do not reset it.
- If you need a different frontend API URL, put `VITE_API_URL` in `frontend/.env` (project root), using the existing example as guidance. The old `frontend/src/.env` was in the wrong location and its value already matched the default API URL.
- Tested with Python 3.12 and Node 24; use compatible Python/Node versions. Keep npm and the supplied lockfile.

### PowerShell, terminal 1 (backend)

```powershell
Set-Location "C:\path\to\BrandForge-AI\backend"
# Copy your original .env here privately if it is not already present.
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
# Read-only compatibility check before starting; does not alter any tables.
.\.venv\Scripts\python.exe -c "from app.main import Base; from app.database import engine; from sqlalchemy import inspect; i=inspect(engine); print({t: sorted(set(Base.metadata.tables[t].columns.keys())-{c['name'] for c in i.get_columns(t)}) for t in Base.metadata.tables if i.has_table(t)})"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

If the read-only command shows missing columns for an existing table, stop before starting and have its existing schema inspected. No automatic ALTER, DROP, reset or migration was performed. If the generations table does not exist, the existing startup create_all creates it using the repaired model. Do not run a migration blindly.

### PowerShell, terminal 2 (frontend)

```powershell
Set-Location "C:\path\to\BrandForge-AI\frontend"
npm ci
npm run dev -- --host localhost --port 5173 --strictPort
```

Open http://localhost:5173; backend health is http://127.0.0.1:8000/health and docs are http://127.0.0.1:8000/docs. The configured backend FRONTEND_URL must match the browser origin.

The original premium image Studio remains at /studio. The existing image/video Studio is at /ai-studio. Both use the same real authenticated API. RunPod requires configured credentials, per-type endpoint IDs and compatible S3 storage credentials/bucket; follow backend/.env.example. No worker code or credentials were supplied. Until configured, generation returns an explicit 503 rather than falsely reporting success. Unsupported SD 3.5/512/4:5 options in the original UI are retained but honestly rejected by its API adapter until worker support is known.

## Validation

Real disposable PostgreSQL + Uvicorn + Vite + Chromium integration verified; no user's database was used. See the separate pre-repair audit and final repair report for test details and remaining limitations.

## Authentication follow-up

A browser connection-refused result at /health means the local backend is not listening. Start the backend from its own terminal with the original private backend .env and running PostgreSQL, then start Vite in a second terminal. Do not use the VS Code preview alone as evidence that the backend is running.

This revision also resolves a reproduced CORS defect: localhost, 127.0.0.1 and IPv6 loopback are accepted only for the configured scheme and port. Remote origins remain restricted. Login and registration show actionable transport, validation, conflict, server, and database errors instead of generic retry messages; registration identifies a successful account creation if subsequent sign-in fails. JWT logic, database schema and original UI styling unchanged in this follow-up.

81 isolated real PostgreSQL/API/browser assertions passed, including registration, login, invalid credentials, invalid email validation, localhost and 127.0.0.1 CORS, session restore, logout and all original smoke checks. Vite production build and lint completed. This does not verify the user's original local database or start servers on their Windows computer.
