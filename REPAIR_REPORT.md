# BrandForge local repair, 22 December 2026

## Incident and scope

The Vite process from Desktop\VSC\BrandForge-AI-Modules served port 5173. Its Axios calls reached Desktop\VSC\BrandForge-AI on port 8000. That FastAPI application exposed seven paths, none for generation. Both GET http://127.0.0.1:8000/api/generations/ and POST http://127.0.0.1:8000/api/generations/image returned HTTP 404 with {"detail":"Not Found"}. No provider was involved. This workspace was on 5174 and 8001. Process working directories and live OpenAPI documents confirmed the mismatch. The additional idle Desktop reloader and the four superseded processes were stopped. Only the Downloads workspace now serves 5173 and 8000.

The workspace is an extracted directory without .git metadata. Git status and historical secret tracking cannot be verified. Python 3.12 uses the installed interpreter without a project virtual environment. No dependency upgrades were required.

## Changed files in this repair

| File | Change |
|---|---|
| backend/.env | Set FRONTEND_URL to localhost port 5173. Kept the database, JWT and provider values private. |
| frontend/.env | Point VITE_API_URL to http://127.0.0.1:8000. |
| frontend/vite.config.js | Require port 5173 and fail on conflicts. |
| frontend/.gitignore, backend/.gitignore | Ignore local environment files and variants while retaining examples. |
| frontend/src/api.js, frontend/src/services/api.js | Use one JWT client, normalize trailing /api and slashes. |
| frontend/src/features/studioApi.js | Explain missing routes and expired sessions. |
| frontend/src/features/useGenerations.js | Separate polling failures from submission errors. |
| frontend/src/pages/AIStudio.jsx | Use consistent errors and wait for history before submission in Legacy Studio. |
| frontend/src/features/AIStudio.jsx | Select the current brand's private logo as an optional source, handle empty outputs, wait for history. |
| frontend/src/pages/CreateBrand.jsx, frontend/src/pages/BrandKit.jsx | Persist, review and edit personality independently of visual style. Correct stale preview-only labels for tone and positioning. |
| backend/app/config.py, backend/app/routes/workspace.py | Resolve backend/.env relative to the application. Report duplicate credentials as unavailable, without exposing values. |
| backend/app/models/brand.py, backend/app/schemas/brand.py, backend/app/migrate.py | Add personality to the model, create, update, response and additive upgrade. |
| backend/schemas/generation.py | Restore 768 alongside 512 and 1024 for JSON and multipart image requests. The previous 512 edit removed 768, causing HTTP 422. |
| backend/services/generation_service.py | Guard duplicate credentials, pass personality into prompts, handle uncertain results, drafts and missing downloads. |
| backend/app/services/providers.py | Omit unsupported Wan audio, classify ambiguous submissions and report sanitized provider errors. |
| tests/module_integration.py | Replace hardcoded Linux paths and destructive schema simulation with a PostgreSQL rollback transaction, Windows Chrome and isolated provider fixtures. Cover both Studios and media. |
| RUN_MODULES_WINDOWS.md | Replace outdated Desktop paths with workspace-relative startup commands. |
| REPAIR_REPORT.md | Record these changes and verification limits. |

Earlier work in this same workspace also updated frontend/src/services/generationService.js for FLUX dispatch and frontend/src/components/PrivateMedia.jsx for MIME-aware downloads, removed unused icons in frontend/src/components/brands/BrandCard.jsx and frontend/src/pages/Dashboard.jsx, restored missing database and JWT configuration from the earlier repaired copy, and extracted the Cloudflare bearer value from a pasted curl command. The previous migration added missing identity, preferences and generation fields and brand_assets. The earlier isolated live test used a separate test schema and private media folder. No existing records were removed. Generated frontend/dist output is ignored.

## Verification and startup

The new migration added brands.personality VARCHAR(100) NOT NULL DEFAULT ''. Existing tables and records remain in place. All four ORM tables match PostgreSQL and have the expected ownership foreign keys. Test-only deletions target newly created fixtures inside an isolated transaction. No production reset, DROP or record deletion was run.

From two PowerShell terminals in the current workspace root, after stopping the running servers if restarting, use

    Set-Location .\backend
    python -m uvicorn app.main:app --host 127.0.0.1 --port 8000

    Set-Location .\frontend
    npm.cmd run dev -- --host localhost

The migration has already run. For another existing installation run python -m app.migrate from backend before startup. To repeat QA with Vite running, use python -B tests/module_integration.py from the root. Chrome and Python Playwright must be available.

Verified live HTTP health, OpenAPI (22 paths), CORS, all protected routes rejecting anonymous requests, and Chrome Axios calls to 8000. Verified imports, npm dependency tree, production build and lint (five nonblocking React warnings). Authenticated browser tests use Vite with requests routed to the actual FastAPI TestClient in a rolled-back PostgreSQL transaction. Provider HTTP responses are simulated only in tests.

Tests cover registration, login, invalid JWT, password change, preferences, brand creation, editing, search, filtering, deletion and ownership, logo upload and access controls, dashboard counts, image dimensions, all four generation submissions, provider status, private media, history, unknown submission retry rejection and both Studio UIs.

Chrome verified image preview and byte-matched download after reload, and completed the video flow with a browser-recorded MP4 fixture, loaded video dimensions after reload and verified matching downloaded bytes. Chrome's default encoder returned an empty file during test development. The test now checks a VP9 MP4 fixture before use. No browser errors in the final run.

## Acceptance

| Component | Result |
|---|---|
| Backend startup, frontend startup, PostgreSQL, authentication, API routes | Pass |
| Dashboard, My Brands, Create Brand, Brand Kit, Settings | Pass in tested flows |
| AI Studio | Pass with fixtures, live acceptance pending |
| Cloudflare and Magic Hour live generation | Not configured safely, no new live calls |
| Production build and Chrome runtime | Pass |

Both saved provider values still matched at verification. Earlier Cloudflare generation returned a real JPEG, but Magic Hour received that same token and returned 401. Revoke the exposed token. Save a fresh Cloudflare Workers AI token and a separate Magic Hour API key privately in backend/.env and restart FastAPI. Provider permissions, account access, available credits, real video delivery and new live generation remain unverified. No automatic paid retries. RunPod is optional and was not tested live. No external notification delivery or durable background worker was added.

Provider references consulted include [Cloudflare FLUX](https://developers.cloudflare.com/changelog/post/2026-01-28-flux-2-klein-9b-workers-ai/) and [Magic Hour OpenAPI](https://docs.magichour.ai/api-reference/openapi.json).
