# AutoWhatsApp — Fix Checklist

> Generated from deep codebase audit on 2026-06-19.
> Work through these in order — Critical items first.

---

## 🔴 Critical (Requires User Action — Credentials / External Keys / Key Fixes)

- [x] **1. Set `HUGGINGFACE_API_KEY` in `.env` (Verified Working)**
  - Get a free key from https://huggingface.co/settings/tokens
  - Without this, all KB document embeddings fail and RAG returns empty context
  - File: `.env` → `HUGGINGFACE_API_KEY="hf_..."`

- [ ] **2. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`**
  - Create OAuth 2.0 credentials at https://console.cloud.google.com/
  - Enable Google Sheets API and set the redirect URI to `http://localhost:3000/api/auth/google/callback`
  - File: `.env`

- [ ] **3. Replace placeholder `NEXTAUTH_SECRET` with a real secret**
  - Run: `openssl rand -base64 32` and paste the output
  - File: `.env` → `NEXTAUTH_SECRET="<real-secret>"`

- [ ] **4. Fix WhatsApp Webhook Signature Validation Bug**
  - The webhook in `app/api/webhooks/whatsapp/route.ts` is validating the signature `x-hub-signature-256` using the client's `webhookSecret` (the verify token) instead of the global **Meta App Secret** (`process.env.META_APP_SECRET`).
  - File: `app/api/webhooks/whatsapp/route.ts`

- [ ] **5. Rotate and move the committed Groq API key**
  - The live key in `.env` is tracked by git — rotate it at https://console.groq.com/
  - Move secrets to `.env.local` (already gitignored) instead of `.env`

---

## 🟠 High (Requires External Integrations / Rate Limiting Setup)

- [ ] **6. Build Google Sheets OAuth callback route**
  - Create: `app/api/auth/google/callback/route.ts`
  - Handle the OAuth code exchange, store `access_token` + `refresh_token`
  - Add `accessToken` and `refreshToken` fields to `GoogleSheetSync` model in `prisma/schema.prisma`
  - Run `prisma migrate dev` after schema change

- [ ] **7. Build Automated Google Sheets Sync Cron Route**
  - Create: `app/api/cron/sheet-sync/route.ts`
  - Perform automatic background syncing of broker Google Sheets, using the client mapping configs.
  - File: `app/api/cron/sheet-sync/route.ts`

---

## 🟡 Medium (Rate Limiting Configuration)

- [ ] **17. Add rate limiting to inbound webhook**
  - Use `next/server` headers or a library like `@upstash/ratelimit` (Redis-based)
  - Limit per IP: max 60 requests/minute on `/api/webhooks/whatsapp`

- [ ] **18. Add rate limiting / brute-force protection to login**
  - Limit failed login attempts per email: 5 tries / 15 minutes
  - Can be done in `lib/auth.ts` `authorize()` using a simple in-memory counter or Redis

---

## Done ✅

- [x] **4. Fix wrong `sender` field on inbound webhook messages**
- [x] **5. Add server-side session validation to API route handlers**
- [x] **7. Send greeting to new WhatsApp inbound leads**
- [x] **9. Expose `aiSystemPrompt` in Settings UI and API**
- [x] **10. Update `lead.status` from `NEW` to `CONTACTED` on first inbound message**
- [x] **11. Add `PUT` endpoint to edit Knowledge Base documents**
- [x] **12. Add `PATCH` endpoint to edit Agents**
- [x] **13. Calculate real `responseRate` in analytics**
- [x] **14. Encrypt sensitive fields at rest (`accessToken`, `webhookSecret`)**
- [x] **15. Use cryptographically secure secret for webhook**
- [x] **16. Add server-side role check to Admin API routes**
- [x] **19. Add conversation search to inbox**
- [x] **20. Allow `CLIENT_ADMIN` to be assigned to conversations**
- [x] **21. Fix mobile inbox split-pane layout**
- [x] **22. Show lead `notes` in conversation detail panel**
- [x] **23. Verify and complete the Cron cleanup route**
- [x] **24. Remove unused `META_APP_SECRET` env var or document its purpose**
- [x] **25. Add `loading.tsx` to dashboard route segments**
- [x] **26. Wire up or remove `recharts`**
- [x] **27. Add Light Mode support by default with Dark Mode toggle**
- [x] **28. Resolve eslint warnings in dashboard layout and seeding script**
