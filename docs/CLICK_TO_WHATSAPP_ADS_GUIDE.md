# 📱 Complete Guide: Click-to-WhatsApp (CTWA) Ads, Property Portal & QR Codes

This guide explains how to use Auto-WhatsApp's **Property ID Click-to-WhatsApp Campaign Generator**, **Public Property Showcase Portal**, and **QR Code Engine** to maximize conversions for real estate developers and brokerages.

---

## 📑 Table of Contents
1. [Executive Overview](#1-executive-overview)
2. [How the System Works End-to-End](#2-how-the-system-works-end-to-end)
3. [Creating & Managing Properties in Knowledge Base](#3-creating--managing-properties-in-knowledge-base)
4. [Setting Up Facebook & Instagram Click-to-WhatsApp Ads](#4-setting-up-facebook--instagram-click-to-whatsapp-ads)
5. [Public Property Showcase Portal (`/p/[clientSlug]/[propertyId]`)](#5-public-property-showcase-portal)
6. [Generating Printable QR Codes for Hoardings & Brochures](#6-generating-printable-qr-codes)
7. [AI Context Pinning & Response Logic](#7-ai-context-pinning--response-logic)
8. [Testing & Verification](#8-testing--verification)

---

## 1. Executive Overview

### The Real Estate Problem:
* Real estate agencies run expensive Meta Ads and place physical hoardings for individual towers or projects (e.g. *3BHK starting ₹75L at New Town*).
* When a buyer clicks "WhatsApp" or sends a message, they often say *"Price?"* or send a generic greeting.
* Generic chatbots don't know *which* property the buyer came from, leading to frustrating multi-step menus or human agent delays.

### The Auto-WhatsApp Solution:
1. **Property Ref Tagging (`Ref: PROP-101`)**: Every property gets a unique code embedded in the WhatsApp deep link, ad referral, or QR code.
2. **Auto-Pinning**: The webhook immediately identifies the property, attaches it to the conversation, and instructs the AI to reply with *that exact property's* photos, floor plans, pricing, and site visit booking.
3. **Printable QR Codes**: Instant high-res QR codes for physical hoardings, newspaper ads, and site flyers.

---

## 2. How the System Works End-to-End

```mermaid
flowchart LR
    A["Facebook / Instagram Ad<br/>(or Print QR Code)"] -->|"wa.me link with Ref: PROP-101"| B["Buyer's WhatsApp"]
    B -->|"Inbound WhatsApp Message"| C["Next.js Webhook<br/>(/api/webhooks/whatsapp)"]
    C -->|"1. Detects Ref Code<br/>2. Pins activePropertyId"| D["PostgreSQL Database<br/>(Conversation + Lead)"]
    C -->|"3. Enqueues Job"| E["pg-boss Queue<br/>(ai-reply worker)"]
    E -->|"4. Retrieves Pinned KB Doc<br/>+ Groq LLM"| F["Meta WhatsApp Cloud API"]
    F -->|"5. Delivers Exact Price,<br/>Photos & 1-Tap Buttons"| B
```

---

## 3. Creating & Managing Properties in Knowledge Base

1. Navigate to **Dashboard -> Knowledge Base** (`/dashboard/[clientSlug]/knowledge-base`).
2. Click **"Add Property Listing"**.
3. Fill out the property profile:
   * **Title**: Project or tower name (e.g., *Acme Green Heights*).
   * **Property Ref Code**: A short memorable marketing code (e.g., `PROP-101`, `KOL-NEWTOWN-3BHK`).
   * **Specs**: Configuration (e.g. *2, 3 BHK*), Carpet Area (*1,250 sq.ft*), Starting Price (*₹75L - ₹1.4 Cr*), Possession status, and WBRERA ID.
   * **Content**: Full description, amenities, payment schedules, and specs (vectorized for AI retrieval).
   * **Media**: Drag & drop high-res photos and video walkthroughs.
4. Click **"Save Property"**. The system instantly indexes the property into PostgreSQL with `pgvector` 384-dimensional embeddings.

---

## 4. Setting Up Facebook & Instagram Click-to-WhatsApp Ads

### Option A: Direct `wa.me` Deep Link (Simplest & Fast)
1. On any property card in the Knowledge Base, click **"Ad & QR Links"**.
2. Copy the **WhatsApp Direct Chat Link**:
   ```
   https://wa.me/919876543210?text=Hi!%20I%20am%20interested%20in%20Acme%20Green%20Heights%20(Ref:%20PROP-101).%20Please%20send%20details.
   ```
3. In **Meta Ads Manager (Facebook / Instagram)**:
   * Set your Campaign Objective to **Traffic** or **Engagement**.
   * In the Ad Creative section, set the Destination URL or Action Button to your copied `wa.me` link.
   * When users tap the ad on Instagram or Facebook, WhatsApp opens with the text and Property ID pre-filled!

### Option B: Native Meta Click-to-WhatsApp (CTWA) Ads
1. In Meta Ads Manager, select **Lead Generation -> Messenger & WhatsApp**.
2. Connect your client's WhatsApp Business Account (WABA).
3. In the Ad Headline, enter the project title (e.g., *Acme Green Heights 3BHK*).
4. When a lead clicks the ad, Meta automatically attaches the `message.referral` object. The Auto-WhatsApp webhook extracts `referral.headline`, matches it to the Knowledge Base, and pins the property.

---

## 5. Public Property Showcase Portal

Each client workspace comes with a public, mobile-responsive web showcase:

* **Single Property Landing Page**:
  ```
  https://yourdomain.com/p/[clientSlug]/[propertyCode-or-id]
  ```
  *Example*: `https://auto-whatsapp.com/p/acme-realty/PROP-101`
  * Features: Full photo gallery, video walkthrough player, configuration badges, carpet area, RERA ID, amenities list, and a floating **"Chat on WhatsApp"** CTA button.

* **Client Catalog Directory**:
  ```
  https://yourdomain.com/p/[clientSlug]
  ```
  *Example*: `https://auto-whatsapp.com/p/acme-realty`
  * Features: Complete inventory listing with instant WhatsApp inquiry buttons for every property.

---

## 6. Generating Printable QR Codes

For physical billboards, site office hoardings, newspaper classifieds, and printed flyers:

1. Go to **Dashboard -> Knowledge Base**.
2. Click **"Ad & QR Links"** on any property card.
3. You will see a live preview of the **WhatsApp Direct QR Code**.
4. Click **"Open / Save High-Res QR"** to download the PNG image.
5. Send the image to your graphic designer or print agency.
6. When prospective buyers at a construction site scan the QR code with their phone camera, it opens WhatsApp with the property pre-filled and starts an instant AI conversation.

---

## 7. AI Context Pinning & Response Logic

When a message arrives with `(Ref: PROP-101)`:

1. **Webhook Detection**:
   [`app/api/webhooks/whatsapp/route.ts`](file:///Users/deepakmardi/dev/auto-whatsapp/app/api/webhooks/whatsapp/route.ts) scans for `Ref: ...`, `Property ID: ...`, or matching titles.
2. **Database Binding**:
   * It creates/updates the `Lead` with `notes: "Interested in property: Acme Green Heights (PROP-101)"`.
   * It sets `conversation.activePropertyId = doc.id`.
3. **AI Generation ([`lib/ai/reply.ts`](file:///Users/deepakmardi/dev/auto-whatsapp/lib/ai/reply.ts))**:
   * The AI receives the pinned property context (price, location, carpet area, RERA ID, and photo URLs).
   * It generates a conversational 2-3 sentence response:
     ```text
     Hi Rahul! Thanks for your interest in Acme Green Heights (Ref: PROP-101).

     We have 2 & 3 BHK luxury apartments in New Town starting from ₹75 Lakhs with 1,250 sq.ft carpet area.

     Would you like to see the floor plan photos or schedule a private site visit?
     [BUTTONS: View Photos | Book Site Visit | Speak with Agent]
     ```

---

## 8. Testing & Verification

1. **Test in Knowledge Base Simulator**:
   * In `/dashboard/[clientSlug]/knowledge-base`, type `PROP-101` in the **RAG Simulator** and click **Test Match**.
   * Verify that the exact property card matches with high relevance.
2. **Test Live on WhatsApp**:
   * Send a WhatsApp message to your connected number:
     `Hi, I am interested in Acme Green Heights (Ref: PROP-101)`
   * Check that the AI replies in under 3 seconds with exact pricing and interactive buttons.
3. **Test Public Portal**:
   * Visit `/p/[clientSlug]/[propertyCode]` on your mobile phone or desktop browser.
   * Verify image carousel, specs, and tap the floating **Chat on WhatsApp** button.
