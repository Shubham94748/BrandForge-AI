# Prior to module implementation
Baseline: previously repaired BrandForge AI source, React/Vite/Tailwind, FastAPI/SQLAlchemy/PostgreSQL, JWT + Argon2, Axios. Existing user and brand routes CRUD and protected auth; studio has the legacy RunPod/S3 service and separate image-only page plus combined feature. Dashboard uses a bounded history count; Brand Kit only shows palettes; Settings only displays name/email and logout. Wizard tone/positioning are deliberately not persisted. No migrations exist; create_all cannot add columns to an existing schema. The attached brief requires actual Cloudflare and Magic Hour providers. No credentials for either are present in the supplied environment.

Dependency map: authenticated user -> brands -> brand identity/asset records -> studio request and generation records -> provider adapter -> persistent private media -> authenticated preview/download -> dashboard and history. Settings -> user profile/password and notification preferences; provider status returns flags only.

Plan: preserve original tables, routes, CSS, login and JWT. Add additive, idempotent PostgreSQL migration and fields; add provider adapters with documented contracts and optional legacy RunPod; storage on a persistent server-side directory with authenticated media fetch; preserve existing studio and expose combined studio from sidebar; extend brand wizard and brand kit, settings, dashboard. Test against separate real PostgreSQL plus mocked provider HTTP contracts; no real provider test without credentials. No destructive migration, no user's database access, no secrets in package.

## Implementation report

- Added: RUN_MODULES_WINDOWS.md
- Modified: backend/.gitignore
- Modified: backend/.env.example
- Modified: frontend/src/App.jsx
- Modified: frontend/src/pages/CreateBrand.jsx
- Modified: frontend/src/pages/MyBrands.jsx
- Modified: frontend/src/pages/Settings.jsx
- Modified: frontend/src/pages/BrandKit.jsx
- Modified: frontend/src/pages/Dashboard.jsx
- Added: frontend/src/components/PrivateMedia.jsx
- Modified: frontend/src/context/AuthContext.jsx
- Modified: frontend/src/features/AIStudio.jsx
- Modified: frontend/src/features/studioApi.js
- Modified: frontend/src/features/useGenerations.js
- Modified: frontend/src/components/brands/BrandCard.jsx
- Modified: frontend/src/components/layout/Sidebar.jsx
- Modified: frontend/src/components/layout/Topbar.jsx
- Modified: backend/app/config.py
- Added: backend/app/migrate.py
- Modified: backend/app/main.py
- Modified: backend/routes/generation.py
- Modified: backend/services/generation_service.py
- Modified: backend/schemas/generation.py
- Modified: backend/models/generation.py
- Modified: backend/app/routes/brands.py
- Added: backend/app/routes/workspace.py
- Added: backend/app/services/providers.py
- Added: backend/app/services/media.py
- Modified: backend/app/schemas/brand.py
- Modified: backend/app/models/brand.py
- Added: backend/app/models/asset.py
- Modified: backend/app/models/user.py

## Observed results
- Backend import/compile: pass. Actual Uvicorn startup and /health: pass.
- Actual PostgreSQL disposable database: pass. Repeated migration and restoration of one missing field with data preservation: pass. The user's Windows database was not accessed.
- Registration/login, settings/password, branding and user-level media access: pass in FastAPI integration tests.
- 58 API/DB/provider contract assertions passed; the live-provider responses in these tests were simulated. No simulated responses are built into production code.
- Vite server startup: pass. Production build: pass. Lint: warnings only.
- Browser validation attempted; Chromium failed to initialize EGL/Vulkan in this environment before opening the first page. Frontend interaction tests not verified.
- Cloudflare and Magic Hour credentials absent; no actual billable generation attempted. Integration remains unverified live.
- RunPod architecture retained; no new live test. Production-grade durable queue, rate limiting, notification delivery, monitoring and full upload content scanning not implemented. Provider status shows credentials present, not authenticated.
- Brand kit upload accepts PNG/JPEG/WebP up to 10 MB by signature. Private local files must be backed up. A legacy RunPod asset may require original S3 credentials. 
- The existing code is packaged separately; no original project files or user database on your PC have been overwritten.
