# Setup Instructions

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | ≥ 20 | Use `nvm install 20` |
| Docker + Docker Compose | latest | For Postgres + Redis |
| pnpm | ≥ 9 | `npm install -g pnpm` |
| ngrok | latest | For local WhatsApp webhook |
| Meta Developer Account | - | For WhatsApp Business API |
| Google Cloud Project | - | For Sheets API |
| OpenAI API Key | - | For GPT-4o + embeddings |

---

## 1. Clone & Install

```bash
git clone https://github.com/yourorg/auto-whatsapp.git
cd auto-whatsapp
pnpm install
```

---

## 2. Environment Variables

Copy and fill `.env.example`:

```bash
cp .env.example apps/web/.env.local
```

```env
# ── Database ──────────────────────────────────
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/autowhatsapp"

# ── NextAuth ──────────────────────────────────
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"
NEXTAUTH_URL="http://localhost:3000"

# ── OpenAI ────────────────────────────────────
OPENAI_API_KEY="sk-..."

# ── Redis (BullMQ) ────────────────────────────
REDIS_URL="redis://localhost:6379"

# ── Meta WhatsApp Cloud API ───────────────────
# These are stored per-client in DB, but set defaults here for testing:
META_APP_SECRET="your-meta-app-secret"

# ── Google Sheets API ─────────────────────────
GOOGLE_CLIENT_ID="xxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="xxx"
GOOGLE_REDIRECT_URI="http://localhost:3000/api/auth/google/callback"

# ── Super Admin (seed script uses this) ───────
SUPER_ADMIN_EMAIL="superadmin@yourdomain.com"
SUPER_ADMIN_PASSWORD="changeme123"
SUPER_ADMIN_NAME="Super Admin"
```

---

## 3. Start Infrastructure

```bash
docker-compose up -d
```

This starts:
- PostgreSQL on port `5432`
- Redis on port `6379`

Verify:
```bash
docker-compose ps
```

---

## 4. Database Setup

```bash
# Run migrations
pnpm db:migrate

# Enable pgvector extension (run once)
pnpm db:setup-vector

# Seed super-admin + sample client
pnpm db:seed
```

After seed, you'll see:
```
✅ Super admin created: superadmin@yourdomain.com
✅ Sample client created: Acme Realty (slug: acme-realty)
✅ Sample agent created: agent@acmerealty.com
✅ 5 sample leads created
```

---

## 5. WhatsApp Business API Setup

### 5a. Create Meta App

1. Go to [developers.facebook.com](https://developers.facebook.com)
2. Create a new app → choose **Business** type
3. Add **WhatsApp** product
4. Note your:
   - `App ID`
   - `App Secret`
   - `Phone Number ID` (under WhatsApp > Getting Started)
   - `Access Token` (temporary for testing, permanent for prod)

### 5b. Configure Webhook

1. Start ngrok:
   ```bash
   ngrok http 3000
   ```
   Note the HTTPS URL, e.g. `https://abc123.ngrok.io`

2. In Meta Developer Console → WhatsApp → Configuration → Webhook:
   - Callback URL: `https://abc123.ngrok.io/api/webhooks/whatsapp`
   - Verify token: any string you choose (store in DB per client)
   - Subscribe to: `messages`

3. In Admin Panel, create a WhatsApp config for your test client:
   - Phone Number ID: from Meta console
   - Access Token: from Meta console
   - Webhook Secret: the verify token you used

### 5c. Add Test Phone Numbers

In Meta console, add your personal phone as a test recipient.

---

## 6. Google Sheets API Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Enable **Google Sheets API**
3. Create OAuth 2.0 credentials (Web application)
4. Add authorized redirect URI: `http://localhost:3000/api/auth/google/callback`
5. Copy Client ID and Secret to `.env.local`

In the Admin Panel:
1. Go to client → Google Sheets
2. Click "Connect Google Account" (OAuth flow)
3. Paste Sheet ID from the sheet URL
4. Map columns

---

## 7. Run Development Server

```bash
pnpm dev
```

App runs at `http://localhost:3000`

**Login as super admin:**
- URL: `http://localhost:3000/login`
- Email: `superadmin@yourdomain.com`
- Password: `changeme123`

**Test client dashboard:**
- URL: `http://localhost:3000/dashboard/acme-realty`
- Login: `agent@acmerealty.com` / `testpassword`

---

## 8. Running Workers

BullMQ workers run in the same Next.js process in development.
For production, run them separately:

```bash
pnpm workers:start
```

---

## 9. Production Deployment

### Recommended Stack
- **App**: Vercel or Railway
- **DB**: Supabase (Postgres + pgvector built in) or Neon
- **Redis**: Upstash (serverless Redis, BullMQ compatible)
- **Workers**: Railway background service or Fly.io

### Vercel Deployment

```bash
# Install Vercel CLI
pnpm add -g vercel

# Deploy
vercel --prod
```

Set all environment variables in Vercel dashboard.

### Database Migration in Production

```bash
DATABASE_URL="<prod-url>" pnpm db:migrate:deploy
```

---

## 10. Useful Commands

```bash
pnpm dev              # Start Next.js dev server
pnpm build            # Production build
pnpm db:migrate       # Run pending migrations
pnpm db:seed          # Seed super-admin + sample data
pnpm db:studio        # Open Prisma Studio (DB GUI)
pnpm db:reset         # Reset DB (dev only!)
pnpm test             # Run unit tests
pnpm typecheck        # TypeScript type check
pnpm lint             # ESLint
```

---

## Troubleshooting

| Issue | Fix |
|---|---|
| `pgvector` extension missing | Run `pnpm db:setup-vector` or enable in Supabase dashboard |
| WhatsApp webhook 403 | Check HMAC verification — ensure webhook secret matches |
| AI not replying | Check `OPENAI_API_KEY`, check Redis/BullMQ worker is running |
| Google Sheet access denied | Re-do OAuth flow from admin panel |
| `clientId` mismatch error | JWT token's clientId doesn't match URL slug — log out and back in |
