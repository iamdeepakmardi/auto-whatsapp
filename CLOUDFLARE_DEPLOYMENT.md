# 🌐 Cloudflare Deployment & Architecture Guide

This document provides a step-by-step guide for deploying **auto-whatsapp** to **Cloudflare Workers** using **OpenNext** and **Upstash QStash**.

---

## 🏗️ Architecture Overview

The system runs entirely serverless across global edge locations with **$0 fixed server costs**:

```mermaid
flowchart TD
    A[WhatsApp User] -->|1. Incoming Message| B["Meta WhatsApp Cloud API"]
    B -->|2. Webhook POST| C["Cloudflare Worker\n(/api/webhooks/whatsapp)"]
    C -->|3. Fast 200 OK & Publish| D[("Upstash QStash\n(Serverless Queue)")]
    
    subgraph Cloudflare Edge Execution
        D -->|4. HTTP Webhook Trigger| E["Cloudflare Worker\n(/api/jobs/ai-reply)"]
        E -->|5. Hybrid Vector RAG| F[("Supabase PostgreSQL\n(+ pgvector)")]
        E -->|6. LLM Completion| G["Groq AI (Llama 3.3)"]
        E -->|7. Auto Booking| H["Google Calendar API"]
        E -->|8. Publish Outbound Job| D
        D -->|9. HTTP Webhook Trigger| I["Cloudflare Worker\n(/api/jobs/outbound-message)"]
        I -->|10. POST Message/Media| B
    end

    B -->|11. Delivered| A
    F -.->|Realtime Broadcast| J["Broker Dashboard\n(Supabase Realtime)"]
```

### Why this setup is optimal:
* **Single Unified Process:** No background daemon or polling loops required. Local development runs on a single `bun dev` command.
* **Instant Scalability:** Scales from 0 to thousands of concurrent WhatsApp conversations without managing server capacity.
* **Zero Timeout Issues:** WhatsApp webhooks respond `200 OK` in $<100\text{ms}$ while the AI generation runs in the background.

---

## 🔑 Prerequisites & Accounts

Before deploying, ensure you have active accounts for these free services:

| Service | Purpose | Where to Get Credentials |
| :--- | :--- | :--- |
| **Cloudflare** | Edge Hosting & CDN | [dash.cloudflare.com](https://dash.cloudflare.com) |
| **Upstash QStash** | Serverless Background Queue | [console.upstash.com](https://console.upstash.com) $\rightarrow$ QStash |
| **Supabase** | PostgreSQL + `pgvector` + Realtime | [supabase.com](https://supabase.com) |
| **Groq** | Fast LLM Inference (Llama 3.3) | [console.groq.com](https://console.groq.com) |
| **Hugging Face** | Free Embeddings API | [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) |
| **Meta Developers** | WhatsApp Cloud API | [developers.facebook.com](https://developers.facebook.com) |
| **Google Cloud** | Calendar & Sheets OAuth | [console.cloud.google.com](https://console.cloud.google.com) |

---

## ⚙️ Environment Variables Reference

Create or verify these in your `.env` for local dev and as Cloudflare Secrets for production:

```env
# ── Database (Supabase PostgreSQL with pgvector) ──
DATABASE_URL="postgresql://postgres:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# ── App & NextAuth ──
NEXTAUTH_SECRET="generate-a-secure-32-byte-secret"
NEXTAUTH_URL="https://your-app.workers.dev"    # Replace with your Cloudflare domain
APP_URL="https://your-app.workers.dev"         # Matches NEXTAUTH_URL in production

# ── Upstash QStash (Serverless Background Tasks) ──
QSTASH_URL="https://qstash-eu-central-1.upstash.io"
QSTASH_TOKEN="your-qstash-token"
QSTASH_CURRENT_SIGNING_KEY="sig_xxx"
QSTASH_NEXT_SIGNING_KEY="sig_xxx"

# ── AI Providers ──
GROQ_API_KEY="gsk_xxx"
HUGGINGFACE_API_KEY="hf_xxx"

# ── Supabase (Realtime & Media Storage) ──
NEXT_PUBLIC_SUPABASE_URL="https://[project-ref].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..."
SUPABASE_SERVICE_ROLE_KEY="eyJ..."

# ── Integrations & Cron ──
CRON_SECRET="generate-a-random-string"
META_APP_SECRET="your-meta-app-secret"
GOOGLE_CLIENT_ID="xxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="xxx"
GOOGLE_REDIRECT_URI="https://your-app.workers.dev/api/auth/google/callback"
GOOGLE_CALENDAR_REDIRECT_URI="https://your-app.workers.dev/api/auth/google-calendar/callback"

# ── Super Admin Credentials ──
SUPER_ADMIN_EMAIL="admin@yourdomain.com"
SUPER_ADMIN_PASSWORD="your-strong-password"
SUPER_ADMIN_NAME="Super Admin"
```

---

## 💻 Local Development

1. **Install Dependencies:**
   ```bash
   bun install
   ```

2. **Generate Database Client:**
   ```bash
   bun run db:generate
   ```

3. **Start Development Server:**
   ```bash
   bun dev
   ```
   > 💡 **Note:** `bun dev` runs both the frontend and background queue handlers simultaneously. No second terminal is needed.

---

## 🚀 Step-by-Step Deployment to Cloudflare

### Step 1: Log in to Cloudflare CLI
Authenticate Wrangler with your Cloudflare account:
```bash
npx wrangler login
```
A browser window will open asking you to authorize Wrangler.

---

### Step 2: Upload Cloudflare Production Secrets
Set all your sensitive environment variables as encrypted secrets in Cloudflare:

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put NEXTAUTH_SECRET
npx wrangler secret put NEXTAUTH_URL
npx wrangler secret put APP_URL
npx wrangler secret put QSTASH_URL
npx wrangler secret put QSTASH_TOKEN
npx wrangler secret put QSTASH_CURRENT_SIGNING_KEY
npx wrangler secret put QSTASH_NEXT_SIGNING_KEY
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put HUGGINGFACE_API_KEY
npx wrangler secret put NEXT_PUBLIC_SUPABASE_URL
npx wrangler secret put NEXT_PUBLIC_SUPABASE_ANON_KEY
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put CRON_SECRET
npx wrangler secret put META_APP_SECRET
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
```

*(You will be prompted to paste each secret value interactively).*

---

### Step 3: Build & Deploy
Run the deployment command:
```bash
bun run deploy
```

This runs:
1. `opennextjs-cloudflare build` — bundles Next.js 16 into `.open-next/worker.js` with `workerd` edge compatibility.
2. `wrangler deploy` — publishes the worker and static assets to Cloudflare.

Upon completion, Cloudflare will display your live worker URL:
```
Uploaded auto-whatsapp (x.xx sec)
Deployed `auto-whatsapp` to https://auto-whatsapp.<your-subdomain>.workers.dev
```

---

### Step 4: Update External Webhooks & Callbacks

Once deployed, update the following callback URLs with your live Cloudflare URL (`https://auto-whatsapp.<your-subdomain>.workers.dev` or your custom domain):

1. **Meta WhatsApp Webhook:**
   * Go to [developers.facebook.com](https://developers.facebook.com) $\rightarrow$ WhatsApp $\rightarrow$ Configuration.
   * Callback URL: `https://your-domain.com/api/webhooks/whatsapp`
   * Verify Token: (Your client webhook secret from admin settings).
   * Webhook fields: Subscribe to `messages`.

2. **Google Cloud OAuth Redirect URIs:**
   * Go to [Google Cloud Console](https://console.cloud.google.com) $\rightarrow$ APIs & Services $\rightarrow$ Credentials.
   * Add to **Authorized redirect URIs**:
     * `https://your-domain.com/api/auth/google/callback`
     * `https://your-domain.com/api/auth/google-calendar/callback`

3. **Scheduled Cron Jobs (Optional / Free):**
   * Configure [cron-job.org](https://cron-job.org) to hit these endpoints:
     * `POST https://your-domain.com/api/cron/sheet-sync` (Header: `x-cron-secret: YOUR_CRON_SECRET`)
     * `POST https://your-domain.com/api/cron/meeting-reminders` (Header: `x-cron-secret: YOUR_CRON_SECRET`)
     * `POST https://your-domain.com/api/cron/cleanup` (Header: `x-cron-secret: YOUR_CRON_SECRET`)

---

## 🌐 Adding a Custom Domain

To link your own custom domain (e.g. `app.youragency.com`):

1. Go to **Cloudflare Dashboard** $\rightarrow$ **Workers & Pages**.
2. Click on **`auto-whatsapp`** $\rightarrow$ **Settings** $\rightarrow$ **Triggers / Domains**.
3. Under **Custom Domains**, click **Add Custom Domain** and enter `app.youragency.com`.
4. Cloudflare will automatically provision SSL certificates and route traffic.

---

## 🔍 Useful Commands & Debugging

| Action | Command |
| :--- | :--- |
| **Live Production Logs** | `npx wrangler tail` |
| **Local Preview of Worker Build** | `bun run preview` |
| **Run Migrations on Supabase** | `bun run db:migrate` |
| **Seed Database** | `bun run db:seed` |
| **Prisma Database GUI** | `bun run db:studio` |

---

## 🛠️ Troubleshooting

### 1. `Decryption failed` or WhatsApp HMAC mismatch
Ensure `NEXTAUTH_SECRET` is identical across local and production, as it is used to derive the encryption key for stored tenant WhatsApp access tokens.

### 2. Upstash QStash delivery issues
Check the **QStash Logs** tab in [console.upstash.com](https://console.upstash.com). It displays every message attempt, response status code, payload, and retry history.

### 3. Supabase connection limits
Always use the **Supabase Transaction / Session Pooler URL** (port `5432` or `6543` on `aws-0-[region].pooler.supabase.com`) to prevent exhausting connection limits from serverless edge workers.
