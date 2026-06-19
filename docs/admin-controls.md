# Admin Control Reference

This document details everything you (the super admin) can control per client — without any payment system.

---

## Admin Panel Pages

### `/admin` — Client Overview

- List of all client accounts
- Columns: Name, Slug, Plan, Status, Leads Used / Max, Expires At, Last Active
- Quick actions: Edit, Disable, View Dashboard

### `/admin/clients/new` — Create Client

Full form to set up a new broker.

### `/admin/clients/[id]` — Edit Client

The full power dashboard for managing any client's settings.

---

## Per-Client Controls

### 1. Account Status

| Field         | Type        | Effect                                                      |
| ------------- | ----------- | ----------------------------------------------------------- |
| `isActive`    | Toggle      | If false: all API calls return 403, login blocked           |
| `expiresAt`   | Date picker | Auto-disables account after this date (cron runs nightly)   |
| `plan`        | Text label  | e.g. "starter", "growth", "pro", "custom" — your label only |
| `billingNote` | Textarea    | Private note: "Paying ₹2000/mo via UPI, next due June 30"   |

**Use case:** Client doesn't pay → set `isActive=false`. Client renews → toggle back on.

---

### 2. Feature Flags

| Toggle             | Effect when OFF                                                       |
| ------------------ | --------------------------------------------------------------------- |
| `aiEnabled`        | Incoming WhatsApp messages only notify agents. No AI reply generated. |
| `whatsappEnabled`  | All outbound WhatsApp sends blocked. Import still works.              |
| `sheetsEnabled`    | Google Sheets sync UI hidden. API endpoint returns 403.               |
| `csvImportEnabled` | CSV paste UI hidden.                                                  |

**Use case:** Offer a "WhatsApp only, no AI" lower-tier plan.

---

### 3. Usage Quotas

| Field          | Default          | Behavior when limit hit               |
| -------------- | ---------------- | ------------------------------------- |
| `maxLeads`     | null (unlimited) | Import returns 429, new leads blocked |
| `maxAgents`    | null (unlimited) | Agent invite blocked after limit      |
| `maxKBDocs`    | null (unlimited) | Doc create blocked after limit        |
| `maxStorageMB` | null (unlimited) | File upload blocked after limit       |

**Use case pricing ideas:**

```
Starter ₹1,500/mo:
  maxLeads: 500
  maxAgents: 2
  maxKBDocs: 10
  aiEnabled: true
  whatsappEnabled: true

Growth ₹3,500/mo:
  maxLeads: 2000
  maxAgents: 5
  maxKBDocs: 50
  aiEnabled: true
  whatsappEnabled: true
  sheetsEnabled: true

Pro ₹7,000/mo:
  maxLeads: null (unlimited)
  maxAgents: null (unlimited)
  maxKBDocs: null (unlimited)
  aiEnabled: true
  whatsappEnabled: true
  sheetsEnabled: true
```

---

### 4. AI Customization

| Field            | Effect                                                                |
| ---------------- | --------------------------------------------------------------------- |
| `agentName`      | AI signs off as this name e.g. "Priya from Acme Realty"               |
| `aiModel`        | Which Groq model: `llama-3.3-70b-versatile` or `llama-3.1-8b-instant` |
| `aiSystemPrompt` | Override the full system prompt for this client                       |

**Use case:** Give a broker a faster/cheaper model if they have high volume.

---

### 5. Branding

| Field          | Effect                                              |
| -------------- | --------------------------------------------------- |
| `logoUrl`      | Client logo shown in dashboard sidebar + login page |
| `primaryColor` | Accent color for their dashboard (buttons, badges)  |
| `timezone`     | All timestamps shown in their local time            |

---

### 6. WhatsApp Config

| Field              | Notes                                      |
| ------------------ | ------------------------------------------ |
| `phoneNumberId`    | Meta's ID for their WhatsApp number        |
| `accessToken`      | Meta API token (you enter on their behalf) |
| `webhookSecret`    | HMAC secret for webhook verification       |
| `displayPhone`     | Human-readable phone shown in UI           |
| `greetingTemplate` | First message sent to new leads            |

---

## Admin Dashboard Stats Per Client

In `/admin/clients/[id]` you can see:

```
Usage Summary (Acme Realty)
─────────────────────────────
Leads:        342 / 500 (68%)     [████████░░]
Agents:       2 / 3               [██████░░░░]
KB Docs:      8 / 20              [████░░░░░░]
Storage:      12 MB / 100 MB      [█░░░░░░░░░]

AI Replies this month:   1,204
WhatsApp sends:          1,587
Avg response time:       22 sec
Human takeovers:         34
```

---

## Automated Client Expiry

Cron job at midnight daily (`/api/cron/cleanup`):

```typescript
// Finds clients with expiresAt in the past and sets isActive = false
await prisma.client.updateMany({
  where: {
    expiresAt: { lt: new Date() },
    isActive: true,
  },
  data: { isActive: false },
});
```

You get an email summary of which clients were auto-disabled.

---

## Ideas for Additional Admin Controls (Future)

| Feature            | Description                                              |
| ------------------ | -------------------------------------------------------- |
| Usage alerts       | Email you when client hits 80% of their lead limit       |
| Client notes       | Internal log of billing history and support notes        |
| Impersonation      | Super-admin "login as" any client without their password |
| Export             | Download all of a client's data (leads, messages) as CSV |
| White-label domain | Map `broker.yourdomain.com` to their dashboard           |
| API key per client | Let advanced clients integrate via REST API              |
| Agent performance  | Show per-agent response time and takeover count          |
| Lead tagging       | Custom tags per client for lead categorization           |
| Bulk messaging     | Send a broadcast WhatsApp to all leads (if compliant)    |
