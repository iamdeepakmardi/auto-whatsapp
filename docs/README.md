# WhatsApp Lead Follow-Up SaaS — Documentation Index

Multi-tenant SaaS for real estate brokers — 100% free stack.

---

## Documentation

| Document                                      | Description                                             |
| --------------------------------------------- | ------------------------------------------------------- |
| [🎓 **Master Training Suite**](./training/README.md) | **Complete Agency, Client Admin & Agent Training Manuals** |
| [Cloudflare Deployment](../CLOUDFLARE_DEPLOYMENT.md) | **Step-by-step guide to deploying on Cloudflare Workers** |
| [Architecture](./architecture.md)             | Free stack design, data flow, folder structure          |
| [Database Schema](./database-schema.md)       | Prisma schema with admin quotas + free stack changes    |
| [API Routes](./api-routes.md)                 | All REST endpoints with request/response examples       |
| [Frontend Pages](./frontend-pages.md)         | Page map, components, Supabase Realtime                 |
| [Core Features Reference](./features.md)      | List of core system features and capabilities           |
| [Admin Controls](./admin-controls.md)         | Full guide to managing clients without a payment system |
| [Setup Instructions](./setup.md)              | Dev environment, Supabase, Groq, WhatsApp, Koyeb deploy |
| [Claude Code Prompt](./claude-code-prompt.md) | Ready-to-use prompt for AI-assisted implementation      |

---

## Free Stack at a Glance

| Layer        | Service                        | Cost         |
| ------------ | ------------------------------ | ------------ |
| App Hosting  | Koyeb free nano                | $0           |
| Database     | Supabase PostgreSQL + pgvector | $0           |
| Real-time    | Supabase Realtime              | $0           |
| Job Queue    | pg-boss (PostgreSQL)           | $0           |
| Cron         | cron-job.org                   | $0           |
| AI replies   | Groq (Llama 3.3 70B)           | $0           |
| Embeddings   | HuggingFace API                | $0           |
| File Storage | Supabase Storage (1GB)         | $0           |
| WhatsApp     | Meta Cloud API                 | $0           |
| **Total**    |                                | **$0/month** |

---

## Quick Start

```bash
# 1. Clone and install
git clone https://github.com/yourorg/auto-whatsapp.git
cd auto-whatsapp && pnpm install

# 2. Set up environment
cp .env.example apps/web/.env.local
# → Fill in Supabase, Groq, HuggingFace, Meta credentials

# 3. Run migrations + seed
pnpm db:migrate && pnpm db:seed

# 4. Start app
pnpm dev  → http://localhost:3000
```

---

## Build Phases

| Phase     | Scope                                           | Est.        |
| --------- | ----------------------------------------------- | ----------- |
| Phase 1   | Project scaffold + Supabase + Prisma            | 0.5d        |
| Phase 2   | Auth + multi-tenant middleware + admin CRUD     | 1d          |
| Phase 3   | Lead model + CSV paste + Google Sheets import   | 1d          |
| Phase 4   | WhatsApp send/receive + pg-boss queue           | 1.5d        |
| Phase 5   | Groq AI + HuggingFace embeddings + RAG replies  | 1.5d        |
| Phase 6   | Supabase Realtime conversation inbox + takeover | 1d          |
| Phase 7   | Admin quota controls + analytics dashboard      | 0.5d        |
| **Total** |                                                 | **~7 days** |
