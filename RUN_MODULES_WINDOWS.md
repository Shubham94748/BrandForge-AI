# BrandForge AI — module upgrade and Windows startup

Use two PowerShell terminals opened at the same workspace root containing backend and frontend.
Stop obsolete BrandForge processes before restarting. Check the OpenAPI schema at
http://127.0.0.1:8000/openapi.json for /api/generations/image if a route returns 404.

## 1. Existing environment
Keep backend/.env private. Replace any exposed tokens and use separate provider keys.
Keep the existing DATABASE_URL, SECRET_KEY, ALGORITHM and PostgreSQL database unchanged.
Append the following names only if they are missing, with your own values:

    CLOUDFLARE_ACCOUNT_ID=
    CLOUDFLARE_API_TOKEN=
    MAGIC_HOUR_API_KEY=
    MEDIA_ROOT=media

Use the Cloudflare account ID and token with Workers AI access, and a Magic Hour API key
with sufficient credits and access to the chosen model. The keys are never needed for
registration or login. Check that FRONTEND_URL is http://localhost:5173 or its loopback equivalent.
Do not paste credentials into the chat, screenshots or GitHub. If an old media directory exists,
copy it locally or set MEDIA_ROOT to its original persistent directory.

## 2. Backend PowerShell (run first)
    Set-Location .\backend
    python -m app.migrate
    python -m uvicorn app.main:app --host 127.0.0.1 --port 8000

The migration creates missing tables and adds columns without dropping existing rows or tables.
It backfills a missing generation model name. It is safe to rerun. Do not bypass errors; confirm
your existing DB is running, the DATABASE_URL is correct, and your DB role can ALTER/CREATE tables.
Open http://127.0.0.1:8000/health and http://127.0.0.1:8000/docs. Keep terminal open.
If the project was extracted into a nested directory, use the real directory containing backend.

## 3. Frontend PowerShell (separate terminal)
    Set-Location .\frontend
    npm.cmd run dev -- --host localhost

Open http://localhost:5173. Run only one Vite process; stop the previous one with Ctrl+C.
If API connection fails, ensure frontend/.env (if used) has VITE_API_URL=http://127.0.0.1:8000.
Node and npm must satisfy the existing Vite package compatibility requirements; Node 24 was used in tests.

## 4. Verify on your machine
Register using a new email, or sign in with your existing account. Create a brand with identity
fields, upload a logo, edit it in Brand Kit; open Settings and confirm configuration flags.
Open AI Studio, select the brand and FLUX 2 Klein 9B to generate your first image. Use a short prompt
and one output. Then choose video and LTX 2.5 or Wan 2.2, select supported duration/resolution,
and submit one short video. These requests use real credits. Keep the Studio open to poll status.
Confirm previews and downloads, reload, and verify that the outputs remain in history.
If a request is UNKNOWN, check provider history/usage before resubmitting to avoid double billing.
The existing RunPod studio remains available; it still requires its original RunPod and S3 settings.

## Deployment notes / limitations
Use HTTPS, managed PostgreSQL backups, a persistent writable MEDIA_ROOT backed up alongside DB,
and exact FRONTEND_URL for your deployed domain. Build React with npm ci and npm run build;
serve dist through a static server with SPA fallback and correct VITE_API_URL at build time.
Run backend with uvicorn app.main:app --host 0.0.0.0 --port 8000 (without --reload).
This version uses in-process background tasks and browser polling. It is suitable for local/single
instance testing; durable job queues, provider reconciliation after a process interruption, distributed
rate limiting, quota management, monitoring, malware scanning and email delivery are not implemented.
Preferences are stored but no notifications are sent. Local media is private and authenticated;
shared/multi-instance deployments need a shared persistent volume or object storage.
Do not declare production readiness until real provider generation and updated browser tests pass.
