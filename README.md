# ChildCloud

School management web app. See `CONTRIBUTING.md` for workflow rules.

## Stack summary
- **Frontend:** React + TanStack Query + Wouter  
- **Backend:** Node/Express + Drizzle ORM  
- **DB:** Neon Postgres (UTC timestamps)  
- **Storage:** Firebase Storage for photos/media  
- **CDN/Edge:** Cloudflare (cache static assets; APIs not cached)  
- **Static hosting:** GCS with Cloudflare in front  
- **Replit:** development only; preview via Vite dev server. No deploys  
- ⚠️ **Agent guardrail:** Do **NOT** run, start, stop, or configure Replit workflows; do **NOT** modify `.replit` or `workflows.json`. No deploys. Output code diffs only.

## Repo structure
/client # React app
/server # Express API
/shared # Shared types & Drizzle schema
/server/lib/time.ts # Timezone helpers (dayRangeUTC)

## Environments
- `staging` (source of truth for testing)  
- `main` (production)

## Deployment policy
- Do **NOT** deploy from Replit.  
- Source of truth: git `origin/staging` and `origin/main`.  
- Deploy pipeline: git push → Cloudflare/GCS/Firebase handle deploy.  
- Agents must output diffs only. Never run deploy tools or change CI/DNS/secrets.  
- If a deploy is requested, reply: “Deploys are manual via git push to remote; provide diff only.”

## Timezone & dates (must follow)
- Store all timestamps in UTC.  
- Each school has an IANA timezone string.  
- Date windows use `[startUTC, endUTC)` computed from the school TZ:
  - `startUTC = dayStart(dateISO, tz).toUTC()`  
  - `endUTC = startUTC + 1 day`  
- DB predicates must be `gte(field, startUTC) AND lt(field, endUTC)` (exclusive upper bound).  
- Helper: `server/lib/time.ts`  
  ```ts
  export function dayRangeUTC(dateISO: string, tz: string): { startUTC: Date; endUTC: Date }
  This is the only allowed way to compute day ranges.

  Images & media

  Upload to Firebase Storage.

  Enforce compression on upload:

  Format: WebP preferred (fallback JPEG/PNG)

  Max source dims: 2560px longest side

  Thumbnails: 480px and 1024px variants

  Target quality: ~0.8 WebP, ~75 JPEG

  Strip EXIF; block GPS metadata

  Use signed URLs with expiry for private media.

  Caching

  Static assets: Cache-Control: public, max-age=31536000, immutable

  HTML: no-cache

  API JSON: no-store unless explicitly safe

  Never cache authenticated responses at Cloudflare.

  Secrets & config

  All secrets via env vars; never commit keys.

  Required envs (examples):

  DATABASE_URL (Neon)

  FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY

  FIREBASE_STORAGE_BUCKET

  CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN (if used by tooling)

  GCS_BUCKET, optional GOOGLE_APPLICATION_CREDENTIALS

  JWT_SECRET

  APP_BASE_URL

  Add more in .env.example and keep it in sync.

  Logging & PII

  Log IDs, not full PII. Redact emails/phones.

  Error logs include request id and a user id hash only.

  Testing & quality

  CI gate: npm run typecheck && npm run lint && npm test must pass.

  Add unit tests for:

  server/lib/time.ts across timezones and a DST day.

  Image compression utilities.
    npm i
    cp .env.example .env  # fill in vars
    npm run dev           # starts Vite (client) with proxy to API
    # or: npm run server / npm run client if split
Local Dev in Replit

Run button: npm run dev
Starts the Vite dev server on 5173 with hot reload.

How to preview

Click Run.

Open the printed *.replit.dev URL (port 5173).

Bookmark that URL for development.

API during dev
Vite proxies '/api' → Cloud Run (no CORS config needed).

Deploy
When ready to ship:
npm run build
# then push/deploy as you normally do
Common issues

Preview looks stale → ensure Run button is npm run dev, not a production server.

Wrong URL → only the port 5173 *.replit.dev URL is the live dev preview.

Port conflict → stop any process on port 5000 during dev.

Env differences → dev proxy is ignored in build; set your prod API base via env or server config.

Branching & releases

Default branch: staging (integration).

Production: main.

Flow: feature/fix branches → PR to staging → tested → PR to main.

Migrations (Neon Postgres)

Tooling: Drizzle.

Commands:

npm run db:generate # create migration from schema

npm run db:migrate # apply to current DB

Rule: every schema change ships with a reversible migration.

API contracts

Version path: /api/v1/...

Breaking changes require a new version.

Document request/response and auth in the PR.

Observability

Add request id to logs.

Log levels: error, warn, info. No PII.

Emit timing for slow queries (>300ms) and endpoints (>500ms).

Rate limits & auth

Authenticated APIs only unless explicitly public.

Apply per-user and per-IP rate limits on write endpoints.

Performance budgets

API endpoints: P95 ≤ 500ms.

Images: serve WebP where supported; CDN gzip/br.

Frontend bundle: keep vendor chunk stable; avoid large deps.

Code style

TypeScript strict mode.

ESLint + Prettier enforced in CI.

No any without justification comment.

Testing

Unit: Jest/Vitest.

Add tests for:

server/lib/time.ts across multiple timezones and a DST transition day.

Image compression pipeline (mocks).

Environment matrix (examples)

APP_BASE_URL

DATABASE_URL (Neon)

Firebase: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, FIREBASE_STORAGE_BUCKET

Cloudflare: CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN (if used)

GCS: GCS_BUCKET, optional GOOGLE_APPLICATION_CREDENTIALS

JWT_SECRET

Media rules

Upload → Firebase Storage.

Create WebP plus 480px and 1024px thumbs.

Strip EXIF, block GPS.

Signed URLs for private reads.

Cache headers per “Caching” section.

Security checklist

No secrets in repo or logs.

Validate and sanitize all inputs (zod on edges).

CSRF not applicable to pure API with Bearer/JWT; if forms are added, protect.

Set Secure, HttpOnly, SameSite=Lax on cookies if used.

Global Agent rules (summary)

See CONTRIBUTING.md for full rules. Short form:

Grep → unified diff → prove with snippets.

Use dayRangeUTC and gte/lt for date windows.

Don’t invent files/endpoints.

No deploys from Replit; provide diffs only.
