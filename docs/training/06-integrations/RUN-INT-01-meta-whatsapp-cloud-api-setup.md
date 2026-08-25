# RUN-INT-01: Meta WhatsApp Cloud API Setup Runbook

**Audience:** Solutions Engineers, DevOps, Technical Onboarding Leads  
**Prerequisites:** Meta Business Manager Account with Admin Access, Dedicated SIM/Phone Number  
**Platform Domain:** `https://heirviewhq.com`  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. Overview & Architecture

HeirView HQ communicates directly with the **Official Meta WhatsApp Cloud API** (Graph API v21.0+). Unlike unofficial browser-based automation tools that risk phone bans, HeirView HQ uses the official API, ensuring 99.99% message deliverability, zero phone bans, and verified green badge eligibility.

```
[ Meta Graph API Cloud ] ◄──HTTPS Webhook & REST──► [ HeirView HQ (/api/webhooks/whatsapp) ]
                                                                     │
                                                                     ▼
                                                         [ PostgreSQL + pgvector ]
```

---

## 2. Step-by-Step Meta Developer Setup

### Step 2.1: Create a Meta Developer App
1. Go to `https://developers.facebook.com` and log in with your Facebook account.
2. Click **"My Apps"** → **"Create App"**.
3. Select **"Other"** → **"Next"** → Select **"Business"** as the app type.
4. App Name: Enter `HeirView HQ - [Client Name]` (e.g., `HeirView HQ - Apex Realty`).
5. Select the client's official **Meta Business Account** and click **"Create App"**.

---

### Step 2.2: Set Up WhatsApp Cloud API
1. In the App Dashboard left sidebar, find **"Add products to your app"** and click **"Set Up"** on **WhatsApp**.
2. Navigate to **WhatsApp** → **API Setup** in the left menu.
3. You will see your temporary test credentials:
   - **Phone Number ID**
   - **WhatsApp Business Account ID (WABA ID)**

---

### Step 2.3: Register the Client's Real Phone Number
1. Under **API Setup**, scroll down to **Step 5: Add a Phone Number**.
2. Click **"Add Phone Number"**.
3. Enter the **Display Name** (e.g. `Apex Realty Concierge`) and Business Category (`Real Estate`).
4. Enter the client's dedicated phone number (must not be currently active on standard WhatsApp consumer app; if active, delete the WhatsApp account from the mobile app first).
5. Verify via SMS or Voice Call OTP.
6. Meta will display the official **Phone Number ID** for this number.

---

### Step 2.4: Generate a Permanent System User Access Token
> **CRITICAL:** Do NOT use the temporary 24-hour token shown on the API setup page! Follow these steps to generate a permanent token:

1. Open `https://business.facebook.com/settings`.
2. In the left navigation, go to **Users** → **System Users**.
3. Click **"Add"**, name the user `HeirView HQ System User`, and select role **Admin**.
4. Click **"Add Assets"** → Select **Apps** → Select your App → Enable **Full Control**.
5. Click **"Generate New Token"**:
   - Select your App.
   - Set **Token Expiration** to **Never**.
   - Check the following two required permissions:
     - `whatsapp_business_messaging`
     - `whatsapp_business_management`
6. Click **"Generate Token"** and copy the resulting permanent token string (`EAAG...`). Store it securely!

---

### Step 2.5: Configure Webhook in Meta Developer Portal
1. In the Meta App Dashboard, go to **WhatsApp** → **Configuration**.
2. In the **Webhook** section, click **"Edit"**:
   - **Callback URL**: `https://heirviewhq.com/api/webhooks/whatsapp`
   - **Verify Token**: Generate a secure 32-character random string (e.g. `whsec_98f4a1c028e47b2c99a01f`)
3. Click **"Verify and Save"**. Meta will send a GET challenge to verify your server.
4. Under **Webhook Fields**, click **"Manage"** and subscribe to:
   - `messages` (Mandatory for inbound lead messages, photos, and voice notes)
   - `message_template_status_update` (Mandatory for template status updates)

---

## 3. Saving Credentials in HeirView HQ

1. Log in to `https://heirviewhq.com/dashboard/[clientSlug]/settings`.
2. Scroll to the **WhatsApp Cloud API Configuration** card:
   - **Phone Number ID**: Paste the 15-digit Phone Number ID.
   - **WABA ID**: Paste the 15-digit WhatsApp Business Account ID.
   - **Access Token**: Paste the permanent `EAAG...` System User Token.
   - **Webhook Secret**: Paste the verify token string entered in Step 2.5.
   - **Display Phone**: e.g., `+91 98765 43210`.
3. Click **"Save WhatsApp Configuration"**.

---

## 4. Verification & Health Check

Test the live webhook connection:
1. Send a WhatsApp message from your personal mobile phone (e.g., *"Hello, is this Apex Realty?"*) to the registered client number.
2. In HeirView HQ, open `https://heirviewhq.com/dashboard/[clientSlug]/conversations`.
3. You should see:
   - A new lead created in the list with your phone number.
   - An instant AI reply sent back to your phone within 3 seconds.
   - A single checkmark turning into double blue checks on delivery.
