# DOC-CLI-01: Client Administrator & Brokerage Owner Handbook

**Audience:** Real Estate Brokerage Owners, Sales Directors, Marketing Heads  
**Portal Access:** `https://heirviewhq.com/dashboard/[your-company-slug]`  
**Role Required:** `CLIENT_ADMIN`  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. Welcome to Your AI Real Estate Command Center

HeirView HQ is your brokerage's all-in-one AI sales automation engine. It automates first-touch lead engagement on WhatsApp, qualifies buyers around the clock, distributes property brochures and walkthrough videos, books site visits on your calendar, and lets your human sales team take over conversations seamlessly.

---

## 2. Navigating the Client Dashboard

When you log in to `https://heirviewhq.com/dashboard/[your-company-slug]`, you have access to 7 dedicated command modules in the left sidebar:

```
┌────────────────────────────────────────────────────────┐
│  HeirView HQ Real Estate Command Portal                │
├────────────────────────────────────────────────────────┤
│  📊 Dashboard       → Real-time analytics & pipeline   │
│  👥 Leads           → Full CRM pipeline & CSV tools    │
│  💬 Conversations   → Live chat inbox & takeover       │
│  🏠 Knowledge Base  → Property inventory & floor plans │
│  📅 Meetings        → AI-booked site visits & calls    │
│  📢 Campaigns       → Outbound WhatsApp broadcasts     │
│  🎫 Support Tickets → Direct helpdesk to agency team   │
│  ⚙️ Settings        → WhatsApp, AI persona & team      │
└────────────────────────────────────────────────────────┘
```

---

## 3. Analytics Dashboard & Key Performance Indicators (KPIs)

The Overview page provides real-time business intelligence on lead generation and response efficiency:

```
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   TOTAL LEADS   │ │ CONTACTED LEADS │ │ QUALIFIED LEADS │ │ CONVERTED LEADS │
│      1,248      │ │      1,180      │ │       342       │ │       84        │
│   ▲ +12% this wk│ │  94.5% reach rate│ │ 27.4% qual rate │ │  6.7% close rate│
└─────────────────┘ └─────────────────┘ └─────────────────┘ └─────────────────┘
```

### Interactive Charts Explained:
1. **7-Day Lead Volume Trend (Area Chart)**: Tracks new incoming buyer inquiries day-by-day to measure marketing campaign impact.
2. **Lead Stage Funnel (Bar Chart)**: Visualizes where buyers are progressing across the 5 CRM stages:
   - `NEW` → Freshly ingested, awaiting first response.
   - `CONTACTED` → AI or agent engaged in active dialogue.
   - `QUALIFIED` → Buyer confirmed budget, BHK configuration, location preference, and purchase timeline.
   - `CONVERTED` → Site visit completed / booking token paid.
   - `LOST` → Budget mismatch, out of market, or unresponsive.
3. **AI vs. Human Message Volume (Multi-Line Chart)**: Compares the number of messages handled autonomously by AI versus those handled by your human sales consultants.
4. **Average First AI Reply Speed**: Typically **2.8 to 4.2 seconds**, ensuring zero lead decay.

---

## 4. Leads CRM Management & Ingestion

Navigate to `https://heirviewhq.com/dashboard/[slug]/leads` to manage all prospective property buyers:

```
[ Inbound Sources: Meta CTWA Ads, Google Sheets, CSV ]
                        │
                        ▼
       [ E.164 Phone Normalization & Deduplication ]
                        │
                        ▼
       [ CRM Pipeline: NEW ➔ CONTACTED ➔ QUALIFIED ]
                        │
                        ▼
             [ 1-Click CSV Export ]
```

### Key CRM Actions:
- **Filtering & Search**: Filter leads by status badge or search by buyer name, phone number, or property note.
- **Single-Click CSV Export**: Click the **"Export CSV"** button to download your entire filtered database (with phone, email, status, and custom metadata) for offline reporting or remarketing.
- **Bulk Status Updating**: Select multiple leads via checkboxes and update their status in batch (e.g., mark 50 cold leads as `LOST` or 20 new leads as `QUALIFIED`).
- **Bulk CSV Upload**:
  1. Click **"Import CSV"**.
  2. Upload your lead spreadsheet (`.csv`).
  3. HeirView HQ automatically normalizes all phone numbers to international E.164 format (e.g. `+919876543210`) and eliminates duplicates.

---

## 5. Team Management & Sales Agent Seats

To invite your sales reps and property consultants:

1. Open `https://heirviewhq.com/dashboard/[slug]/settings` and scroll to **Team Members**.
2. Click **"+ Add Team Member"**.
3. Fill in:
   - **Full Name**: e.g., *"Rahul Verma"*
   - **Work Email**: e.g., *"rahul@yourbrokerage.com"*
   - **Password**: Initial password
   - **Role**: Select `AGENT` (gives access to inbox, leads, and meetings) or `CLIENT_ADMIN` (gives full settings access).
4. Click **"Add Member"**. The rep can now log in using their email and password.

---

## 6. Customizing Your AI Sales Persona & Prompts

You have complete control over how your AI represents your brand on WhatsApp:

1. In `https://heirviewhq.com/dashboard/[slug]/settings` under **AI Configuration**:
   - **AI Agent Persona Name**: Give your digital agent a human name (e.g., *"Ananya - Luxury Property Advisor"*). The AI introduces itself using this name.
   - **AI Model Selection**: Select the default high-speed LLM (`openai/gpt-oss-20b` or custom configured model).
   - **AI System Prompt Override**: Add customized sales guidelines, pricing disclaimers, or negotiation protocols:
     ```text
     You are Ananya, a senior luxury property advisor for Prestige Estates.
     Always speak in a courteous, highly professional, and consultative manner.
     If a lead asks for a discount, explain that prices are RERA-regulated and invite them for a face-to-face site visit with our sales manager to discuss custom payment schedules.
     ```
   - **Greeting Template**: Customize the message sent to first-time leads:
     ```text
     Hi {name}! Thank you for reaching out to Prestige Estates. I am Ananya. How can I assist you with your 2BHK or 3BHK search today?
     ```
2. Click **"Save AI Configuration"**. Changes take effect globally within seconds.

---

## 7. Direct Agency Support Ticketing System

If you ever encounter technical difficulties or want to report a WhatsApp API issue:

1. Navigate to `https://heirviewhq.com/dashboard/[slug]/tickets`.
2. Click **"+ New Support Ticket"**.
3. Select a **Category** (`WHATSAPP_API`, `TECHNICAL`, `BILLING`, `FEATURE_REQUEST`, `BUG`, `ACCOUNT_ACCESS`).
4. Set the **Priority** (`LOW`, `MEDIUM`, `HIGH`, `URGENT`).
5. Type your subject and detailed description, and attach screenshots or error files.
6. The agency engineering and support team receives instant notifications and will reply directly in your dashboard thread.
