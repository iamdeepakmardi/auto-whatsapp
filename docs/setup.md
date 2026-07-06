# Setup Instructions (Free Stack)

## Prerequisites

| Tool                   | Version | Notes                              |
| ---------------------- | ------- | ---------------------------------- |
| Node.js                | ≥ 20    | `nvm install 20`                   |
| Docker Desktop         | latest  | For local Postgres + pg-boss       |
| pnpm                   | ≥ 9     | `npm install -g pnpm`              |
| ngrok                  | latest  | For local WhatsApp webhook testing |
| Meta Developer Account | -       | WhatsApp Cloud API                 |
| Supabase Account       | -       | Free at supabase.com               |
| Groq Account           | -       | Free at console.groq.com           |
| HuggingFace Account    | -       | Free at huggingface.co             |
| Google Cloud Project   | -       | For Sheets API                     |

---

## Free Service Accounts to Create

Create these before you start — all are free:

| Service         | Signup URL               | What you need from it                               |
| --------------- | ------------------------ | --------------------------------------------------- |
| Supabase        | supabase.com             | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` |
| Groq            | console.groq.com         | `GROQ_API_KEY`                                      |
| HuggingFace     | huggingface.co           | `HUGGINGFACE_API_KEY`                               |
| Meta Developers | developers.facebook.com  | `PHONE_NUMBER_ID`, `WABA_ID`, `ACCESS_TOKEN`        |
| Google Cloud    | console.cloud.google.com | OAuth credentials for Sheets API                    |
| cron-job.org    | cron-job.org             | No key needed — configure via dashboard             |
| Koyeb           | koyeb.com                | For deployment (later)                              |

---

## 1. Clone & Install

```bash
git clone https://github.com/yourorg/auto-whatsapp.git
cd auto-whatsapp
pnpm install
```

---

## 2. Environment Variables

```bash
cp .env.example apps/web/.env.local
```

Fill in `apps/web/.env.local`:

```env
# ── Database (Supabase) ───────────────────────
# Get from: Supabase Dashboard → Settings → Database → Connection String
DATABASE_URL="postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres"

# Get from: Supabase Dashboard → Settings → API
NEXT_PUBLIC_SUPABASE_URL="https://[ref].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJ..."
SUPABASE_SERVICE_ROLE_KEY="eyJ..."   # For server-side admin operations

# ── NextAuth ──────────────────────────────────
NEXTAUTH_SECRET="run: openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"  # Change to Koyeb URL in prod

# ── Groq (Free LLM) ───────────────────────────
# Get from: console.groq.com → API Keys
GROQ_API_KEY="gsk_..."

# ── HuggingFace (Free Embeddings) ─────────────
# Get from: huggingface.co → Settings → Access Tokens
HUGGINGFACE_API_KEY="hf_..."
HUGGINGFACE_MODEL="sentence-transformers/all-MiniLM-L6-v2"

# ── Meta WhatsApp Cloud API ───────────────────
META_APP_SECRET="your-app-secret"    # Used for HMAC webhook verification

# ── Google Sheets API ─────────────────────────
GOOGLE_CLIENT_ID="xxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="xxx"
GOOGLE_REDIRECT_URI="http://localhost:3000/api/auth/google/callback"

# ── Google Calendar API ───────────────────────
# Uses the same Google Cloud project & OAuth credentials as Sheets
# Add this extra redirect URI in Google Cloud Console:
GOOGLE_CALENDAR_REDIRECT_URI="http://localhost:3000/api/auth/google-calendar/callback"
# (Falls back to NEXTAUTH_URL + /api/auth/google-calendar/callback if not set)

# ── Cron Security ─────────────────────────────
# A secret token that cron-job.org sends as a header to authenticate cron calls
CRON_SECRET="generate-random-string-here"

# ── Super Admin ────────────────────────────────
SUPER_ADMIN_EMAIL="you@yourdomain.com"
SUPER_ADMIN_PASSWORD="changeme-immediately"
SUPER_ADMIN_NAME="Super Admin"
```

---

## 3. Local Development Infrastructure

For local dev, use Docker (Supabase in cloud, but run local Postgres for speed):

```bash
# Start local Postgres with pgvector
docker-compose up -d

# OR: just point DATABASE_URL at your Supabase project directly
# (works fine for dev, just slightly slower)
```

`docker-compose.yml` for local dev:

```yaml
services:
  postgres:
    image: pgvector/pgvector:pg16
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: autowhatsapp
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
```

---

## 4. Database Setup

```bash
# Generate Prisma client
pnpm db:generate

# Run migrations (creates all tables)
pnpm db:migrate

# Run Supabase-specific setup (Realtime + pgvector index)
pnpm db:setup-supabase

# Seed: super-admin + sample client
pnpm db:seed
```

After seed:

```
✅ Super admin: you@yourdomain.com
✅ Sample client: Acme Realty (slug: acme-realty)
✅ Sample agent: agent@acmerealty.com / testpass
✅ 5 sample leads added
✅ 2 sample KB docs added
```

---

## 5. Supabase Realtime Setup

In Supabase Dashboard → Database → Replication:

Enable realtime for tables:

- ✅ `messages`
- ✅ `conversations`
- ✅ `leads`

Or run via SQL editor:

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE leads;
```

---

## 6. WhatsApp Business API Setup

### Step 1: Create Meta App

1. Go to [developers.facebook.com](https://developers.facebook.com)
2. My Apps → Create App → Business type
3. Add **WhatsApp** product

### Step 2: Get credentials

From WhatsApp → Getting Started in Meta console:

- Copy **Phone Number ID** (format: `1234567890`)
- Copy **WhatsApp Business Account ID**
- Copy **Temporary Access Token** (expires in 24h for testing)
- For production: generate a **permanent system user token** in Business Manager

### Step 3: Local webhook via ngrok

```bash
ngrok http 3000
# Copy the https URL e.g. https://abc123.ngrok.io
```

### Step 4: Configure webhook in Meta console

- WhatsApp → Configuration → Webhook
- Callback URL: `https://abc123.ngrok.io/api/webhooks/whatsapp`
- Verify token: any string (e.g. `mywebhooksecret`)
- Subscribe to: `messages`

### Step 5: Add in Admin Panel

After local app is running:

1. Login as super admin
2. Go to client → WhatsApp Config
3. Fill in: Phone Number ID, Access Token, Webhook Secret

---

## 7. cron-job.org Setup (Free Cron)

After deploying to Koyeb:

1. Go to [cron-job.org](https://cron-job.org) → Create cronjob
2. Create these 3 jobs:

| Job                    | URL                                                  | Schedule          | Auth Header                       |
| ---------------------- | ---------------------------------------------------- | ----------------- | --------------------------------- |
| Sheet sync             | `POST https://yourapp.koyeb.app/api/cron/sheet-sync` | Every 15 min      | `x-cron-secret: YOUR_CRON_SECRET` |
| Supabase keepalive     | `GET https://yourapp.koyeb.app/api/health`           | Every 6 days      | none                              |
| Expired client cleanup | `POST https://yourapp.koyeb.app/api/cron/cleanup`    | Daily at midnight | `x-cron-secret: YOUR_CRON_SECRET` |

The cleanup job automatically disables clients where `expiresAt` has passed.

---

## 8. Google Sheets API Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. New project → Enable **Google Sheets API** and **Google Calendar API**
3. Create OAuth 2.0 credentials → Web Application
4. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/google/callback`
   - `http://localhost:3000/api/auth/google-calendar/callback`
   - `https://yourapp.koyeb.app/api/auth/google/callback`
   - `https://yourapp.koyeb.app/api/auth/google-calendar/callback`
5. Copy Client ID + Secret to `.env.local`

Each broker client goes through OAuth once from their dashboard settings page (for Sheets) and a separate OAuth for Calendar.

---

## 8b. Google Calendar Setup (AI Meeting Scheduling)

1. In the same Google Cloud project, enable **Google Calendar API**
2. Ensure the same OAuth 2.0 credentials include the calendar redirect URI above
3. In the **Super Admin panel**, enable `calendarEnabled = true` for any client that should use this feature
4. The client then goes to **Settings → Integrations → Google Calendar** and clicks **Connect Google Calendar**
5. After OAuth, the AI will automatically detect scheduling intent and book meetings

---

## 9. HuggingFace Embeddings Setup

1. Sign up at [huggingface.co](https://huggingface.co)
2. Settings → Access Tokens → New Token (read)
3. Add to `.env.local` as `HUGGINGFACE_API_KEY`

The model `sentence-transformers/all-MiniLM-L6-v2` is free and produces 384-dim embeddings.

> ⚠️ HuggingFace free tier has rate limits. For heavy usage, switch to a self-hosted model. For MVP this is fine.

---

## 10. Run Development Server

```bash
pnpm dev
```

App at `http://localhost:3000`

**Super admin:** `you@yourdomain.com` / your password → `/admin`
**Sample broker:** `agent@acmerealty.com` / `testpass` → `/dashboard/acme-realty`

---

## 11. Deploy to Koyeb (Free, Always-On)

```bash
# Create a Dockerfile (already in repo)
# Push to GitHub

# In Koyeb dashboard:
# 1. New Service → GitHub
# 2. Select repo + branch
# 3. Service type: Web Service
# 4. Port: 3000
# 5. Add all environment variables
# 6. Deploy
```

Your app gets a URL like `https://auto-whatsapp-xxx.koyeb.app`

Update:

- `NEXTAUTH_URL` → your Koyeb URL
- Meta webhook URL → your Koyeb URL
- Google OAuth redirect → your Koyeb URL

---

## 12. Useful Commands

```bash
pnpm dev              # Start dev server
pnpm build            # Production build
pnpm db:generate      # Regenerate Prisma client
pnpm db:migrate       # Run migrations
pnpm db:seed          # Seed super-admin + sample data
pnpm db:studio        # Prisma Studio (DB GUI)
pnpm db:reset         # Reset DB (dev only!)
pnpm typecheck        # TypeScript check
pnpm lint             # ESLint
```

---

## Troubleshooting

| Issue                   | Fix                                                           |
| ----------------------- | ------------------------------------------------------------- |
| Supabase project paused | Hit `/api/health` endpoint or use cron-job.org keepalive      |
| WhatsApp webhook 403    | HMAC mismatch — check webhookSecret in DB matches Meta config |
| Groq rate limit         | Switch to `llama-3.1-8b-instant` (faster, lighter)            |
| HuggingFace 503         | Model is loading — retry after 20s; or pre-warm on startup    |
| `clientId` mismatch     | Log out and back in; JWT token has wrong slug                 |
| pg-boss jobs stuck      | Check `pgboss.job` table in Supabase; requeue stuck jobs      |
| Koyeb build fails       | Check `Dockerfile` + ensure `DATABASE_URL` is set in env      |

---

## Free Tier Limits — Know Before You Scale

| Service           | Free Limit                       | When you'll hit it              |
| ----------------- | -------------------------------- | ------------------------------- |
| Supabase DB       | 500 MB                           | ~500K leads OR heavy KB docs    |
| Supabase Realtime | 2M msg/month                     | ~65K incoming WhatsApp msgs/day |
| Groq              | 14,400 req/day (varies by model) | ~14K AI replies/day             |
| HuggingFace       | ~100 req/min                     | ~6K KB doc embeddings/hour      |
| Koyeb             | 1 service, 512 MB RAM            | 1 app instance                  |
| cron-job.org      | Unlimited                        | No limit on free                |

When you're ready to scale: move to Supabase Pro ($25/mo) + paid Groq/HF.
