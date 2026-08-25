# RUN-INT-02: Google Calendar & Google Sheets Integration Runbook

**Audience:** Solutions Engineers, Technical Onboarding Leads  
**Prerequisites:** Google Cloud Platform (GCP) Console Admin Access, Client Google Workspace Account  
**Platform Domain:** `https://heirviewhq.com`  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. Google Calendar Integration Setup

HeirView HQ connects to Google Calendar via OAuth 2.0 to calculate free/busy slots and create Google Meet site visits.

```
[ Client Admin clicks "Connect Google Calendar" in /settings ]
                               │
                               ▼
        [ Redirect to Google OAuth Consent Screen ]
                               │
                               ▼
  [ Grant Google Calendar Scopes (calendar.events, readonly) ]
                               │
                               ▼
[ Tokens stored encrypted (AES-256-GCM) in Supabase Database ]
                               │
                               ▼
       [ "Calendar Connected" Active Badge Displayed ]
```

### Step 1.1: GCP Console Configuration
1. Open `https://console.cloud.google.com`.
2. Create a new project: `HeirView HQ Production`.
3. Enable APIs:
   - **Google Calendar API**
   - **Google Sheets API**
4. Configure **OAuth Consent Screen**:
   - User Type: **External**.
   - App Name: `HeirView HQ Lead Automation`.
   - Authorized Domains: `heirviewhq.com`.
   - Scopes: `https://www.googleapis.com/auth/calendar.events`, `https://www.googleapis.com/auth/calendar.readonly`.
5. Create **OAuth 2.0 Client ID**:
   - Application Type: **Web Application**.
   - Authorized Redirect URIs: `https://heirviewhq.com/api/auth/google-calendar/callback`.
6. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` into server environment variables.

---

### Step 1.2: Client OAuth Authorization
1. Log in to the client portal at `https://heirviewhq.com/dashboard/[clientSlug]/settings`.
2. Scroll to the **Google Calendar AI Scheduling** section.
3. Click the **"Connect Google Calendar"** button.
4. Sign in with the official brokerage booking email (e.g. `bookings@apexrealty.in`) and click **"Allow"**.
5. The portal will show a green **"Connected"** badge.
6. Configure:
   - **Meeting Duration**: `30` or `45` minutes.
   - **Timezone**: `Asia/Kolkata` (or client's local timezone).
   - **Event Title Prefix**: e.g., *"Property Site Visit & Consultation"*.

---

## 2. Google Sheets Live Lead Synchronization

When real estate clients generate leads through external landing pages, Facebook Lead Gen forms, or portal exports into Google Sheets, HeirView HQ synchronizes new lead rows automatically in the background.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 📊 GOOGLE SHEETS LIVE SYNC CONFIGURATION                                               │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Google Sheet ID:     [ 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms                  ] │
│ Sheet Tab Name:      [ July_Leads                                                    ] │
│ Poll Interval:       [ 15 Minutes                                                    ] │
│ ────────────────────────────────────────────────────────────────────────────────────── │
│ Column Mapping (0-Indexed Column Position in Sheet):                                   │
│ Name Column:   [ Column A (Index 0) ]   Phone Column:  [ Column B (Index 1) ]          │
│ Email Column:  [ Column C (Index 2) ]   Notes Column:  [ Column D (Index 3) ]          │
│ ────────────────────────────────────────────────────────────────────────────────────── │
│ [ 🔄 Test & Sync Now ]                                                                 │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Step 2.1: Setting Up the Sheet
1. Open the client's Google Sheet.
2. Ensure row 1 contains header titles (`Name`, `Phone`, `Email`, `Notes/Project`).
3. Share the Google Sheet with **"Anyone with the link can view"** or invite your agency Google Service Account.
4. Extract the **Sheet ID** from the URL:
   `https://docs.google.com/spreadsheets/d/`**`1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms`**`/edit`

### Step 2.2: Configuring in HeirView HQ
1. In `https://heirviewhq.com/dashboard/[clientSlug]/settings`, scroll to **Google Sheets Lead Sync**.
2. Click **"+ Add Sheet Sync"**.
3. Enter the Sheet ID, Sheet Tab Name (e.g., `Sheet1`), and column mapping numbers.
4. Click **"Save & Test Sync"**.
5. The system performs an initial fetch and imports all new unique phone numbers as `NEW` leads.
6. The automated cron endpoint (`https://heirviewhq.com/api/cron/sheet-sync`) polls this sheet every 15 minutes in the background!

---

## 3. Bulk CSV Database Ingestion

For one-off database uploads (e.g. 5,000 existing builder database contacts):

1. Navigate to `https://heirviewhq.com/dashboard/[clientSlug]/leads`.
2. Click **"Import CSV"**.
3. Select a `.csv` file formatted with columns: `Name`, `Phone`, `Email`, `Notes`.
4. HeirView HQ:
   - Formats phone numbers (stripping dashes, spaces, and leading zeros, prefixing country code).
   - Skips duplicate phone numbers already existing for this client.
   - Enforces the client's `maxLeads` quota cap.
5. Imported leads immediately appear in the CRM table.
