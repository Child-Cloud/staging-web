# Contributing to ChildCloud

## Principles
- Ship small, verified diffs.
- No silent behavior changes.
- Never deploy from Replit.
- Do not add role-based hides without explicit approval.
- ⚠️ Agent guardrail: Do NOT run, start, stop, or configure Replit workflows; do NOT modify .replit or workflows.json. No deploys. Output code diffs only.
---

## Mandatory workflow
1. **Read** README sections: *Timezone & dates*, *Deployment policy*, *Images & media*.
2. **Show grep hits** for targets before edits.
3. **Propose a unified diff** (git-apply format) with only changed lines.
4. **Prove** with post-edit snippets and grep.
5. **No deploys from Replit**. Provide diffs; maintainer pushes.

### Helper commands
```bash
# Find targets
grep -RIn "startDate|endDate|recordedAt|attendance|progress" server client
grep -RIn "new Date(\"[0-9]\\{4\\}-[0-9]\\{2\\}-[0-9]\\{2\\}\")" server
grep -RIn "lte(.*record" server

# After edits: prove no bad patterns remain
grep -RIn "lte(.*recordedAt" server || echo "ok"

Commit & PR checklist

 Uses dayRangeUTC(dateISO, tz) and gte(field, startUTC) + lt(field, endUTC) for date windows.

 No new Date("YYYY-MM-DD") on the server. No lte(... endDate) on timestamps.

 Images follow compression rules; EXIF stripped; GPS blocked.

 No secrets or raw PII in code or logs.

 Typecheck, lint, tests pass.

 DB migrations included and reversible (Neon).

 API contracts unchanged or documented in the PR.

Commit format: Conventional Commits (e.g., fix(report): apply school-TZ day range).

Timezone guardrails

Resolve school IANA timezone before computing ranges.

Store timestamps in UTC.

Use exclusive upper bound [startUTC, endUTC).

Add a test for a DST day when touching date logic.

Media guardrails

Uploads go to Firebase Storage only.

Create WebP plus 480px and 1024px thumbnails.

Target quality: WebP ~0.8, JPEG ~75.

Strip EXIF; block GPS.

Private reads use signed URLs. Set cache headers per README.

Caching rules

Static: public, max-age=31536000, immutable.

HTML: no-cache.

API JSON: no-store unless explicitly safe.

Never cache authenticated responses at Cloudflare.

Security & secrets

All secrets via env vars. Never commit keys.

Redact emails/phones in logs. Log IDs only.

Do not change CI/CD, DNS, or secrets.

Tests & quality
npm run typecheck && npm run lint && npm test


Add tests for:

server/lib/time.ts across timezones + a DST transition.

Image compression helpers.

Branches and PRs

Branch from staging.

Small PRs with context, before/after behavior, and verification steps.

Link related issues or tickets if applicable.

Replit policy

Replit is dev only and may host a proxy preview.

Do not deploy from Replit.

If a task says “deploy”, respond:
“Manual deploy via git push; providing diffs only.”

Review hints for Agents

If unsure of paths or types, stop and print current code before editing.

Never invent files, types, endpoints, or data.

Keep React Query enabled conditions minimal and correct.

Fallback when commits are blocked

If git actions are restricted:

Output paste-ready full file contents for each changed file.

Include the unified diff for reference.

Provide exact shell steps to apply changes manually.