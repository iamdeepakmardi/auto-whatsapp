# SOP-AGY-01: Client Workspace Provisioning & Setup

**Audience:** Agency Super Admins, Operations Leads, Solutions Engineers  
**System URL:** `https://admin.heirviewhq.com` (or `https://heirviewhq.com/admin`)  
**Access Required:** `SUPER_ADMIN` credentials  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. Overview & Objective

This Standard Operating Procedure (SOP) defines the exact steps required to provision a brand-new client workspace (e.g., real estate brokerage, builder, or marketing agency client) on HeirView HQ. 

Every client receives a dedicated, isolated multi-tenant workspace accessible at `https://heirviewhq.com/dashboard/[client-slug]` with custom quotas, feature toggles, and dedicated WhatsApp numbers.

---

## 2. Pre-Provisioning Requirements

Before creating a client in the Super Admin panel, ensure you have collected the following details from the client intake agreement:

1. **Company Legal Name & Brand Name**: e.g., *"Apex Realty Group"*
2. **Desired URL Slug**: e.g., `apex-realty` (Lowercase alphanumeric, hyphens only)
3. **Primary Admin Email & Initial Password**: To create the client's initial `CLIENT_ADMIN` account
4. **Subscribed Plan Tier**: `starter`, `growth`, `pro`, or `custom`
5. **Agreed Quota Limits**: Max leads, max agent seats, max KB documents, and storage limit

---

## 3. Step-by-Step Provisioning Procedure

```
┌────────────────────────────────────────────────────────────────────────┐
│                        SUPER ADMIN PROVISIONING FLOW                   │
├────────────────────────────────────────────────────────────────────────┤
│ 1. Log in to Super Admin (https://admin.heirviewhq.com)                │
│    │                                                                   │
│    ▼                                                                   │
│ 2. Click "+ Add Client" & Enter Name, Slug, Plan & Admin Account       │
│    │                                                                   │
│    ▼                                                                   │
│ 3. Configure Resource Quotas (maxLeads, maxAgents, maxKBDocs, Storage) │
│    │                                                                   │
│    ▼                                                                   │
│ 4. Enable Feature Flags (AI Chat, WhatsApp, Calendar, Sheets Sync)     │
│    │                                                                   │
│    ▼                                                                   │
│ 5. Set Expiry Date (expiresAt) & Record Transaction Reference Note    │
│    │                                                                   │
│    ▼                                                                   │
│ 6. Send Login Portal URL & Credentials to Client Owner                 │
└────────────────────────────────────────────────────────────────────────┘
```

### Step 3.1: Access the Super Admin Panel
1. Navigate to `https://admin.heirviewhq.com` (or `https://heirviewhq.com/admin`) in your browser.
2. Sign in using your `SUPER_ADMIN` email and password.
3. You will see the **Admin Clients Overview** displaying all active and suspended tenants.

### Step 3.2: Create the Tenant & Primary Admin Account
1. Click the blue **"+ Add Client"** button in the top-right header.
2. Complete the modal form:
   - **Company Name**: e.g., `Apex Realty Group`
   - **Workspace Slug**: e.g., `apex-realty` (This generates their permanent portal URL: `https://heirviewhq.com/dashboard/apex-realty`)
   - **Subscription Plan**: Select `starter`, `growth`, `pro`, or `custom`.
   - **Max Leads Quota**: e.g., `500` (Starter), `2500` (Growth), `10000` (Pro), or leave empty for unlimited.
   - **Max Agent Seats**: e.g., `3` (Starter), `10` (Growth), `25` (Pro).
   - **Primary Admin Name**: e.g., `Rajesh Sharma`
   - **Primary Admin Email**: e.g., `rajesh@apexrealty.in`
   - **Admin Password**: Generate a secure 12+ character temporary password.
3. Click **"Create Client"**. The system creates the `Client` record and provisions the initial `CLIENT_ADMIN` user in the database.

---

### Step 3.3: Configure Quotas, Feature Flags & Expiration

After creation, click **"Configure"** (or navigate to `/admin/clients/[clientId]`) to adjust client-specific settings:

#### 1. Feature Flags (Enable/Disable per contract)
Toggle the modules included in their contract:
- **AI WhatsApp Auto-Reply (`aiEnabled`)**: `ON` (Activates autonomous 24/7 RAG lead qualification).
- **WhatsApp Cloud API (`whatsappEnabled`)**: `ON` (Activates Meta webhook and sending).
- **Google Sheets Live Sync (`sheetsEnabled`)**: `ON` (Enables automated sheet polling).
- **CSV Bulk Import (`csvImportEnabled`)**: `ON` (Enables manual CSV lead upload).
- **Google Calendar Booking (`calendarEnabled`)**: `ON` (Enables automated AI site visit & consultation scheduling).

#### 2. Resource Quotas
Set resource limits according to their tier:
- **Max Leads (`maxLeads`)**: Max total leads stored in CRM (e.g., `1000`).
- **Max Agent Seats (`maxAgents`)**: Maximum sales reps they can invite (e.g., `5`).
- **Max KB Documents (`maxKBDocs`)**: Maximum property listings in Knowledge Base (e.g., `25`).
- **Max Storage MB (`maxStorageMB`)**: Maximum storage for brochures, images, and videos (e.g., `500 MB`).

#### 3. Expiration Date & Private Notes
- **Account Expiration (`expiresAt`)**: Set the subscription expiration date (e.g., 30 days or 365 days from activation).
- **Private Note (`billingNote`)**: Document contract terms and internal tracking notes:
  ```text
  [2026-08-25] Apex Realty Group - Growth Plan Activated (1 Month). Expires: 2026-09-25. Sales Lead: Deepak.
  ```

---

## 4. Post-Provisioning Verification Checklist

Before handing over credentials to the client, verify the following:

- [ ] Navigate to `https://heirviewhq.com/dashboard/[client-slug]` in an incognito window and log in with the new client credentials.
- [ ] Verify the sidebar displays all enabled features (Conversations, Leads, Knowledge Base, Meetings, Campaigns, Settings).
- [ ] Ensure the default AI persona name is set (default: `Alex` or `Priya`).
- [ ] Confirm the client's quota limits are correctly displayed in Settings.

---

## 5. Client Welcome Message Template

Send the following message to the client's business owner:

```text
Subject: Welcome to HeirView HQ — Your AI Real Estate Assistant Portal

Dear Rajesh,

Welcome to HeirView HQ! Your dedicated real estate AI portal is live and ready for setup.

🔑 Your Login Details:
- Portal URL: https://heirviewhq.com/dashboard/apex-realty
- Admin Email: rajesh@apexrealty.in
- Temporary Password: [TEMP_PASSWORD]

📦 Your Workspace Specifications:
- Plan: Growth Plan (Up to 2,500 leads, 10 sales agents)
- Active Period: 25-Aug-2026 to 25-Sep-2026

Next Steps:
1. Log in and change your temporary password in Settings.
2. Follow our Onboarding Guide to connect your official WhatsApp Business number.
3. Upload your property brochures and listings in the Knowledge Base.

Need assistance? Raise a ticket directly inside your dashboard under the "Support Tickets" tab.

Best regards,
The HeirView HQ Operations Team
```
