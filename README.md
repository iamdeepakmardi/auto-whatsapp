# 🏠 Auto-WhatsApp Real Estate AI Lead Automation

Multi-tenant WhatsApp AI SaaS for real estate brokers and property developers. Powered by **Next.js 16**, **Cloudflare Workers (OpenNext)**, **Upstash QStash**, **Supabase (PostgreSQL + pgvector)**, **Groq AI (Llama 3.3)**, and **Meta WhatsApp Cloud API**.

---

## ⚡ Quick Start

### 1. Install Dependencies
```bash
bun install
```

### 2. Setup Database
```bash
# Generate Prisma client
bun run db:generate

# Push schema migrations to Supabase
bun run db:migrate

# Seed sample data (Super Admin & Demo Tenant)
bun run db:seed
```

### 3. Run Locally (Single Service)
```bash
bun dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

* **Super Admin Panel:** `http://localhost:3000/admin` (Credentials from `.env`)
* **Broker Dashboard:** `http://localhost:3000/dashboard/acme-realty`

---

## 🌐 Deploy to Cloudflare Workers

The project is pre-configured for 1-command deployment to **Cloudflare Workers** using OpenNext:

```bash
# 1. Login to Cloudflare
npx wrangler login

# 2. Deploy
bun run deploy
```

For full setup instructions, environment secret configuration, and webhook setup, see the **[Cloudflare Deployment Guide](./CLOUDFLARE_DEPLOYMENT.md)**.

---

## 📚 Documentation

* 📖 **[Cloudflare Deployment Guide](./CLOUDFLARE_DEPLOYMENT.md)** — Step-by-step production deployment & secrets guide.
* 🏛️ **[Architecture Overview](./docs/architecture.md)** — System architecture, RAG search, and data flow.
* 🗄️ **[Database Schema](./docs/database-schema.md)** — Multi-tenant schema, quotas, and pgvector embeddings.
* 🔌 **[API Routes Reference](./docs/api-routes.md)** — REST API and webhook endpoints.
* 📅 **[Google Calendar Integration](./docs/calendar-integration.md)** — AI slot suggestions and meeting booking.
* 📢 **[Meta Click-to-WhatsApp Ads Guide](./docs/CLICK_TO_WHATSAPP_ADS_GUIDE.md)** — Ad attribution and auto-tagging.
