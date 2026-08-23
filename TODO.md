# AutoWhatsApp — Checklist & Roadmap

> Real Estate WhatsApp AI Automation platform (`auto-whatsapp`).
> Tracks core fixes and Cloudflare Edge Infrastructure evolution.

---

## ⚡ Cloudflare Infrastructure Roadmap

### Phase 1: High-Impact Infrastructure & Latency (Implemented ✅)

- [x] **Cloudflare AI Gateway Integration**
  - Route Groq and Whisper calls through Cloudflare AI Gateway (`lib/ai/gateway.ts`).
  - Implemented 30-minute edge response caching (`cf-aig-cache-ttl`) for recurring property FAQ inquiries.
  - Added unified analytics and fallback routing support.
- [x] **Cloudflare Hyperdrive Connection Pooling**
  - Updated `lib/db.ts` to detect and use Hyperdrive pooled connection strings (`HYPERDRIVE_DATABASE_URL` / `env.HYPERDRIVE.connectionString`).
  - Added Hyperdrive binding configuration template to `wrangler.jsonc`.
  - Cuts database cold-start latency from ~250ms down to ~15ms on Worker edge nodes.
- [x] **Cloudflare R2 Zero-Egress Storage & Upload Route**
  - Created `lib/storage/index.ts` supporting Cloudflare R2 bucket storage with seamless Supabase fallback.
  - Added server-side upload API route at `/api/clients/[slug]/media/upload` for brochures, floor plans, and videos.
  - Updated inbound WhatsApp voice notes and media to save directly via unified storage.

---

### Phase 2: Edge Autonomy & Latency (To Do 🚀)

- [ ] **Workers AI Native BGE Embeddings (`@cf/baai/bge-small-en-v1.5`)**
  - Run 384-dimensional property embeddings directly at the Cloudflare edge (`env.AI.run(...)`).
  - Eliminates external HuggingFace Inference API HTTP hops and eliminates third-party key dependency.
  - File: `lib/ai/embeddings.ts`
- [ ] **Workers AI Native Whisper (`@cf/openai/whisper`)**
  - Run WhatsApp buyer audio note transcription natively on Cloudflare edge GPUs.
  - Provides zero-latency speech-to-text for Indian/regional real estate queries with zero API cost.
  - File: `lib/whatsapp/media.ts`
- [ ] **Cloudflare KV Edge Caching & Instant Human Takeover Flag**
  - Cache tenant WhatsApp configs (`accessToken`, `greetingTemplate`, `aiSystemPrompt`) at edge with 5-minute TTL.
  - Store `takeover:<conversationId>` in KV with 24h TTL when an agent clicks "Take Over", stopping AI auto-replies across all global edge nodes in <10ms without hitting Postgres.
  - Edge deduplication for Meta webhook delivery/read receipts using short TTL keys (`msg:dedup:<waMessageId>`).
- [ ] **Cloudflare Queues for Background Message Jobs**
  - Replace / augment Upstash QStash with native Cloudflare Queues for `queueAIReply` and `queueOutboundMessage`.
  - Guarantees at-least-once message delivery, automatic exponential backoff, and dead-letter queues.
  - File: `lib/queues/` & `wrangler.jsonc`
- [ ] **Edge-Enforced Rate Limiting**
  - Replace in-memory Node `rateLimitMap` in `lib/rate-limit.ts` with Cloudflare WAF Rate Limiting or KV-based sliding window rate limiter.
  - Protects webhook endpoints and login routes against brute-force attacks across all distributed Worker instances.

---

### Phase 3: Enterprise Real Estate Features & Scale (To Do 🏢)

- [ ] **Durable Objects & WebSockets (Live Multi-Agent Chat Console)**
  - Implement real-time bidirectional WebSocket syncing for `/dashboard/[clientSlug]/conversations`.
  - Real-time message streaming to online sales agents without database polling.
  - Agent collision locking (e.g. "Agent Rahul is currently typing...") to prevent multiple reps replying to the same buyer.
- [ ] **Cloudflare Image Optimization (`/cdn-cgi/image/`)**
  - Automatically resize, compress, and convert heavy 15MB 4K builder renderings & floor plans to lightweight WebP formats formatted for WhatsApp delivery.
- [ ] **Cloudflare for SaaS (Custom Builder Subdomains & SSL)**
  - Enable enterprise real estate developers (e.g. Prestige, DLF, Lodha) to use custom domains (e.g. `portal.prestigegroup.in`) with automated SSL provisioning.
- [ ] **Cloudflare Vectorize (Edge Vector Search)**
  - Index property listings, amenities, and floor plans directly in Cloudflare Vectorize for sub-10ms semantic similarity matching at the edge.

---

## 🔴 Critical (External Keys & Credentials)

- [x] **1. Set `HUGGINGFACE_API_KEY` in `.env` (Verified Working)**
- [ ] **2. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`**
  - Create OAuth 2.0 credentials at https://console.cloud.google.com/
  - Enable Google Sheets API and set redirect URI to `http://localhost:3000/api/auth/google/callback`
- [ ] **3. Replace placeholder `NEXTAUTH_SECRET` with a real secret**
  - Run: `openssl rand -base64 32` and paste the output
- [ ] **4. Fix WhatsApp Webhook Signature Validation Bug**
  - Verified and handled with dual-validation in `app/api/webhooks/whatsapp/route.ts`.
- [ ] **5. Rotate and move the committed Groq API key**
  - Move secrets to `.env.local` (already gitignored) instead of `.env`.

---

## 🟠 High (Google Sheets Integration)

- [ ] **6. Build Google Sheets OAuth callback route**
  - Create: `app/api/auth/google/callback/route.ts`
  - Handle OAuth code exchange, store `access_token` + `refresh_token`.
- [ ] **7. Build Automated Google Sheets Sync Cron Route**
  - Create: `app/api/cron/sheet-sync/route.ts`
  - Perform automatic background syncing of broker Google Sheets using client mapping configs.

---

## 🟡 Medium (Rate Limiting Configuration)

- [ ] **8. Add rate limiting to inbound webhook** (Tracked in Phase 2 Edge Rate Limiting)
- [ ] **9. Add rate limiting / brute-force protection to login** (Tracked in Phase 2 Edge Rate Limiting)

---

## Done ✅

- [x] **1. Cloudflare AI Gateway edge caching & fallback integration**
- [x] **2. Cloudflare Hyperdrive Postgres connection pooling**
- [x] **3. Cloudflare R2 zero-egress media storage engine**
- [x] **4. Server-side media upload API route (`/api/clients/[slug]/media/upload`)**
- [x] **5. Inbound voice notes & images routed through unified R2 storage**
- [x] **6. Fix wrong `sender` field on inbound webhook messages**
- [x] **7. Add server-side session validation to API route handlers**
- [x] **8. Send greeting to new WhatsApp inbound leads**
- [x] **9. Expose `aiSystemPrompt` in Settings UI and API**
- [x] **10. Update `lead.status` from `NEW` to `CONTACTED` on first inbound message**
- [x] **11. Add `PUT` endpoint to edit Knowledge Base documents**
- [x] **12. Add `PATCH` endpoint to edit Agents**
- [x] **13. Calculate real `responseRate` in analytics**
- [x] **14. Encrypt sensitive fields at rest (`accessToken`, `webhookSecret`)**
- [x] **15. Use cryptographically secure secret for webhook**
- [x] **16. Add server-side role check to Admin API routes**
- [x] **17. Add conversation search to inbox**
- [x] **18. Allow `CLIENT_ADMIN` to be assigned to conversations**
- [x] **19. Fix mobile inbox split-pane layout**
- [x] **20. Show lead `notes` in conversation detail panel**
- [x] **21. Verify and complete the Cron cleanup route**
- [x] **22. Add `loading.tsx` to dashboard route segments**
- [x] **23. Add Light Mode support by default with Dark Mode toggle**
