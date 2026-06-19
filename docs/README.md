# WhatsApp Lead Follow-Up SaaS — Documentation Index

Multi-tenant SaaS for real estate brokers to automatically follow up on leads via WhatsApp.

---

## Documentation

| Document | Description |
|---|---|
| [Architecture](./architecture.md) | System design, data flow diagrams, folder structure |
| [Database Schema](./database-schema.md) | Full Prisma schema, ER diagram, pgvector setup |
| [API Routes](./api-routes.md) | All REST endpoints with request/response examples |
| [Frontend Pages](./frontend-pages.md) | Page map, component library, real-time strategy |
| [Setup Instructions](./setup.md) | Dev environment, WhatsApp API, Google Sheets, deployment |
| [Claude Code Prompt](./claude-code-prompt.md) | Ready-to-use prompt for AI-assisted implementation |

---

## Quick Start

```bash
# 1. Start infrastructure
docker-compose up -d

# 2. Install dependencies
pnpm install

# 3. Set up environment
cp .env.example apps/web/.env.local
# → Fill in all values

# 4. Set up database
pnpm db:migrate && pnpm db:setup-vector && pnpm db:seed

# 5. Run app
pnpm dev
# → http://localhost:3000
```

---

## Build Phases

| Phase | Scope |
|---|---|
| Phase 1 | Project scaffold + Docker + DB schema |
| Phase 2 | Auth + multi-tenant middleware + admin CRUD |
| Phase 3 | Lead model + Google Sheets sync |
| Phase 4 | WhatsApp send/receive + BullMQ queues |
| Phase 5 | AI RAG replies + handoff detection |
| Phase 6 | Conversation inbox UI + takeover |
| Phase 7 | Analytics dashboard |
