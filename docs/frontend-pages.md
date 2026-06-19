# Frontend Pages Reference

## Tech Stack

- **Next.js 14** with App Router
- **Tailwind CSS** for styling
- **shadcn/ui** component library
- **Recharts** for analytics charts
- **SWR** for data fetching
- **Socket.IO / Pusher** for real-time conversation updates

---

## Page Map

```
/login                           → Login
/admin                           → Super Admin: client list
/admin/clients/new               → Create client
/admin/clients/[id]              → Edit client
/dashboard/[slug]                → Broker dashboard home
/dashboard/[slug]/leads          → Lead list
/dashboard/[slug]/leads/[id]     → Lead detail
/dashboard/[slug]/conversations  → Conversation inbox
/dashboard/[slug]/conversations/[id] → Message thread
/dashboard/[slug]/knowledge-base → KB document list
/dashboard/[slug]/knowledge-base/new → Create KB doc
/dashboard/[slug]/settings       → Client settings
```

---

## Page Details

### `/login`

- Email/password form
- On success: redirect to `/admin` (SUPER_ADMIN) or `/dashboard/[slug]` (others)
- Branded with client logo if slug is in query param

---

### `/admin` — Super Admin Dashboard

**Components:**

- Client cards grid (name, slug, lead count, last activity)
- "Create New Client" button → modal form
- Quick actions: impersonate, edit, deactivate

---

### `/admin/clients/new`

**Form fields:**

- Client name, slug (auto-generated, editable)
- Primary color picker
- AI agent name
- Admin user: name, email, temp password
- Timezone

---

### `/dashboard/[slug]` — Main Dashboard

**Layout:** Sidebar nav + main content area

**Sidebar links:**

- Overview
- Leads
- Conversations
- Knowledge Base
- Settings

**Overview page shows:**

- Stat cards: Total Leads | Open Conversations | AI Response Rate | Human Takeovers
- Chart: Leads over time (7/30 days)
- Chart: Conversation status breakdown (donut)
- Table: Recent conversations needing attention

---

### `/dashboard/[slug]/leads`

**Components:**

- Search + filter bar (status, source)
- Data table: Name | Phone | Status badge | Source | Created | Actions
- "Import from Google Sheets" button → slide-over panel
- "Add Lead" button → modal form
- Row click → lead detail

**Google Sheets Import panel:**

- Sheet ID input
- Sheet name input
- Column mapping dropdowns (Name, Phone, Email, Source)
- Preview: show first 5 rows after mapping
- "Sync Now" button
- Last synced timestamp

---

### `/dashboard/[slug]/leads/[id]`

**Sections:**

- Lead info card: name, phone, email, status selector, source, notes textarea
- Conversation preview card with "Open Conversation" button
- Activity timeline (status changes, messages sent)

---

### `/dashboard/[slug]/conversations`

**Layout:** Split pane (conversation list | selected conversation)

**Left panel — Conversation list:**

- Filter tabs: All | Open (AI) | Human | Closed
- Each item shows: lead name, phone, last message preview, time, status indicator
- Unread count badge

**Right panel (empty state):** "Select a conversation"

---

### `/dashboard/[slug]/conversations/[id]`

**Components:**

**ConversationHeader:**

- Lead name + phone
- Status badge (OPEN / HUMAN / CLOSED)
- Assign Agent dropdown
- "Take Over" / "Hand back to AI" button
- Close conversation button

**MessageThread:**

- WhatsApp-style chat bubbles
- IN messages on left, OUT messages on right
- AI messages: subtle "AI" label
- Agent messages: agent avatar
- Timestamps on each message
- Auto-scroll to bottom

**ReplyBar (visible only when status=HUMAN):**

- Text input + Send button
- Character count
- Quick replies (configurable per client)

---

### `/dashboard/[slug]/knowledge-base`

**Components:**

- Doc list: title, preview, last updated, actions (edit, delete)
- "Add Document" button
- Search across docs

---

### `/dashboard/[slug]/knowledge-base/new`

**Components:**

- Title input
- Rich text / Markdown editor
- OR: File upload (PDF → text extracted)
- Preview pane
- Save (triggers background embedding job)

---

### `/dashboard/[slug]/settings`

**Sections:**

- **WhatsApp Config**: Phone Number ID, Access Token (masked), Webhook URL copy button
- **Google Sheets**: OAuth connect/disconnect, configured sheets
- **Agents**: List + invite new agent, remove agent
- **AI Persona**: Agent name, greeting template, handoff phrase list
- **Client Profile**: Logo upload, primary color, timezone

---

## Component Library

| Component          | Props                                      | Description               |
| ------------------ | ------------------------------------------ | ------------------------- |
| `StatusBadge`      | `status: ConversationStatus \| LeadStatus` | Colored pill badge        |
| `LeadTable`        | `leads[], onRowClick`                      | Paginated sortable table  |
| `ConversationList` | `conversations[], onSelect`                | Scrollable list           |
| `MessageBubble`    | `message`                                  | Single chat bubble        |
| `TakeoverToggle`   | `conversationId, status, onToggle`         | Toggle AI/human mode      |
| `StatCard`         | `label, value, delta, icon`                | Dashboard metric card     |
| `ColumnMapper`     | `headers[], onMap`                         | Sheet column mapping UI   |
| `KBDocEditor`      | `doc?, onSave`                             | Doc create/edit form      |
| `AgentSelector`    | `agents[], selected, onChange`             | Searchable agent dropdown |

---

## Real-Time Updates

Use **Pusher** or **Server-Sent Events** to push:

- New inbound messages → update conversation list + thread
- Conversation status changes → update status badge
- New leads imported → update lead count

```typescript
// Client subscribes to channel per client slug
const channel = pusher.subscribe(`client-${clientSlug}`);
channel.bind("new-message", (data) => updateConversation(data));
channel.bind("new-lead", (data) => updateLeadCount(data));
```

---

## Auth Guard Pattern

```typescript
// middleware.ts
export function middleware(request: NextRequest) {
  const token = getToken(request);

  // SUPER_ADMIN can access /admin/*
  // CLIENT users can only access /dashboard/[their-slug]/*
  // Block cross-client access
}
```
