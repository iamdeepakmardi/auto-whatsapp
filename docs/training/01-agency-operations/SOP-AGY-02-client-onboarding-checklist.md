# SOP-AGY-02: 48-Hour Client Onboarding & Go-Live Checklist

**Audience:** Agency Onboarding Specialists, Technical Account Managers  
**Estimated Time:** 48 Hours from Contract Execution to Live Lead Processing  
**Portal Domain:** `https://heirviewhq.com`  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. Overview & Phased Roadmap

This Standard Operating Procedure outlines the end-to-end process of onboarding a new real estate client onto HeirView HQ. Following this standardized checklist ensures that the client's WhatsApp Cloud API, AI Knowledge Base, Google Calendar, and team workflows are fully operational with zero downtime.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   48-HOUR CLIENT ONBOARDING TIMELINE                   │
├────────────────────────────────────────────────────────────────────────┤
│ Hours 00–08: Phase 1 — Intake, Provisioning & Branding                 │
│ Hours 08–26: Phase 2 — Meta WhatsApp API & Google Calendar Setup       │
│ Hours 26–42: Phase 3 — Knowledge Base Ingestion & RAG Verification     │
│ Hours 42–48: Phase 4 — Team Training, Test Conversations & Go-Live     │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Phase 1: Intake & Account Setup (Hours 0 – 8)

### Checklist
- [ ] **Step 1.1: Intake & Verification**
  - Collect client business manager details, brand logo, and property brochures.
  - Record the contract details in `client.billingNote` via `/admin/clients/[id]`.
- [ ] **Step 1.2: Workspace Provisioning**
  - Create the tenant slug (e.g. `https://heirviewhq.com/dashboard/lodha-luxury`) as outlined in **SOP-AGY-01: Client Provisioning**.
- [ ] **Step 1.3: Brand Configuration**
  - Log in to `https://heirviewhq.com/dashboard/[clientSlug]/settings`.
  - Set the client's **Primary Brand Hex Color** (e.g., `#1E3A8A` or `#D97706`).
  - Set the **AI Agent Persona Name** (e.g., *"Priya - Luxury Consultant"* or *"Rahul"*).
  - Configure the default **Greeting Message**:
    ```text
    Hi {name}! Welcome to Lodha Luxury Properties. I am Priya, your digital property advisor. How can I assist you with our luxury residences today?
    ```

---

## 3. Phase 2: Technical Integrations (Hours 8 – 26)

### 2.1 Meta WhatsApp Cloud API Setup
Follow **RUN-INT-01: Meta WhatsApp Cloud API Setup Runbook** to:
1. Connect or create the client's Meta WhatsApp Business Account (WABA).
2. Register their dedicated 10-digit SIM/phone number with Meta.
3. Generate a **Permanent System User Access Token** with `whatsapp_business_messaging` and `whatsapp_business_management` permissions.
4. Input credentials into `https://heirviewhq.com/dashboard/[clientSlug]/settings`:
   - **Phone Number ID** (e.g., `105938492019482`)
   - **WABA ID** (e.g., `294820194857291`)
   - **Access Token** (Encrypted in DB)
   - **Webhook Secret** (Edge HMAC validation key)
5. Configure Meta Webhook URL: `https://heirviewhq.com/api/webhooks/whatsapp` and subscribe to `messages` and `message_template_status_update`.

### 2.2 Google Calendar Site Visit Integration
Follow **RUN-INT-02: Google Calendar & Google Sheets Runbook** to:
1. Instruct the client admin to open `https://heirviewhq.com/dashboard/[clientSlug]/settings`.
2. Click **"Connect Google Calendar"** and authorize their official booking Google account.
3. Configure default **Meeting Duration** (e.g. `30` or `45` minutes) and timezone (e.g., `Asia/Kolkata`).

### 2.3 Lead Sources Connection
1. **Google Sheets Sync**: If the client receives leads via Google Forms or website webhooks to Google Sheets, connect the Google Sheet in Settings and map columns (`Name`, `Phone`, `Email`, `Notes`).
2. **CSV Database Upload**: If importing existing cold/warm databases, use the Leads tab to import a sanitized CSV.

---

## 4. Phase 3: Knowledge Base & RAG Ingestion (Hours 26 – 42)

Follow **DOC-KB-01: Knowledge Base Mastery & Real Estate RAG Engine** for formatting rules:

1. Obtain official property brochures, price lists, RERA certificates, and master layouts from the developer.
2. In `https://heirviewhq.com/dashboard/[clientSlug]/knowledge-base`, click **"+ Add Property Listing"**:
   - Enter **Property Code** (e.g. `PROP-AURUM-3BHK`).
   - Enter **RERA Registration ID** (e.g. `PRM/KA/RERA/1251/310/PR/171015/000456`).
   - Fill in structured fields: Carpet Area, BHK configurations (`2, 3`), Price range (`₹1.8 Cr - 2.6 Cr`).
   - Upload 3–5 high-quality floor plan images and 1 YouTube/MP4 video walkthrough link.
3. Write a comprehensive 300-word descriptive text including location landmarks, construction status, amenities, and payment plans.
4. Click **"Save Document"** to trigger automatic 384-dimensional vector embedding generation.
5. **Simulate & Test**:
   - Open the Knowledge Base **RAG Simulator** and test realistic customer queries:
     - *"What is the price of 3BHK?"*
     - *"Share floor plans and amenities."*
     - *"Is this project RERA approved?"*
   - Verify the AI returns accurate numbers and attaches media without hallucinations.

---

## 5. Phase 4: Training, Agent Onboarding & Go-Live (Hours 42 – 48)

### 5.1 Invite Sales Agents
1. In `https://heirviewhq.com/dashboard/[clientSlug]/settings` under **Team Members**, add each sales consultant's name and work email.
2. Ensure credentials are sent to each agent.

### 5.2 Conduct 30-Minute Live Training Call
Conduct a live video walkthrough covering:
1. **The Live Chat Inbox** (`/conversations`): Taking over conversations (`HUMAN` mode) and releasing back to AI (`OPEN` mode).
2. **CRM Lead Pipeline** (`/leads`): Updating lead statuses (`NEW` → `QUALIFIED` → `CONVERTED`).
3. **Meetings Calendar** (`/meetings`): Joining Google Meet links for consultations.
4. **Raising Tickets** (`/tickets`): How to contact the agency support team if an issue occurs.

### 5.3 Live Traffic Switchover
1. Point live Meta Click-to-WhatsApp (CTWA) ad campaigns or website QR codes to the connected WhatsApp number.
2. Send a live test message from a personal device.
3. Confirm sub-5-second reply speed and proper delivery checkmarks in the agent inbox.
4. Mark onboarding as **COMPLETED** in the agency CRM.
