# DOC-MKT-01: Click-to-WhatsApp Ads & Outbound Broadcast Campaigns Guide

**Audience:** Performance Marketers, Media Buyers, Agency Growth Leads  
**Portal Access:** `https://heirviewhq.com/dashboard/[clientSlug]/campaigns`  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. Overview & Marketing Architecture

HeirView HQ provides a complete dual-channel marketing engine for real estate:
1. **Inbound Paid Acquisition (Meta CTWA Ads)**: Seamlessly connects Facebook and Instagram ads directly to WhatsApp with automated ad attribution and personalized AI greetings.
2. **Outbound Remarketing Broadcasts (Campaigns Tab)**: Re-engages cold, qualified, or lost lead segments with new property launches, pre-launch price discounts, and festive offers.

```
[ Inbound: Facebook / Instagram CTWA Ad ] ──▶ [ Meta Webhook with Referral Payload ]
                                                              │
                                                              ▼
                                               [ Extract Headline, Body & Ad ID ]
                                                              │
                                                              ▼
                                               [ Save to CRM Lead Profile Notes ]
                                                              │
                                                              ▼
                                               [ Personalized First-Touch AI Greeting ]

[ Outbound: Campaigns Tab ] ──▶ [ Select Target Status (e.g. QUALIFIED) ]
                                          │
                                          ▼
                                [ Compose Broadcast Copy ]
                                          │
                                          ▼
                                [ Async Worker Throttle Dispatch ]
                                          │
                                          ▼
                                [ Delivered to 500+ Buyers on WhatsApp ]
```

---

## 2. Setting Up Click-to-WhatsApp (CTWA) Ads on Meta Ads Manager

To ensure full end-to-end ad attribution, follow these settings in **Meta Ads Manager**:

### Step 1: Campaign & Ad Set Configuration
1. **Campaign Objective**: Select **"Engagement"** or **"Leads"**.
2. **Conversion Location**: Select **"Messaging Apps"**.
3. **App Selection**: Check **WhatsApp** and select the official WhatsApp Business page connected to HeirView HQ.
4. **Targeting**: Target your real estate geographic radius (e.g. Bangalore IT Corridor, 15 km radius), age (28–55), and interest targeting (Real Estate Investing, Luxury Goods, Apartments).

### Step 2: Ad Creative & Message Template Setup
1. In the Ad Creative section, add high-quality renders or video reels of the property.
2. In the **Message Template (Start Conversations)** section, configure the pre-filled message:
   - Example Pre-filled Message: *"Hi, I saw your ad for Aurum Sky 3BHK and would like to receive the pricing and brochure."*

### Step 3: Automated Ingestion in HeirView HQ
When a buyer clicks the ad, Meta includes a `referral` payload in the webhook:
- HeirView HQ captures:
  - `referral.headline` (e.g., *"3BHK Luxury Residences - Outer Ring Road"*)
  - `referral.body` (e.g., *"Exclusive ₹10 Lakh launch discount this weekend"*)
  - `referral.source_id` (Facebook Ad ID)
- This information is saved into `lead.notes` and `lead.metadata`.
- The AI uses this context to greet the buyer mentioning the exact project and offer they clicked!

---

## 3. Launching Outbound Broadcast Campaigns

Navigate to `https://heirviewhq.com/dashboard/[clientSlug]/campaigns` to broadcast messages to existing lead segments:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 📢 CREATE OUTBOUND BROADCAST CAMPAIGN                                                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Campaign Name:      [ August 2026 Pre-Launch Price Lock Offer                        ] │
│ Target Lead Status: [ QUALIFIED (342 Leads)                                         ▼] │
│ ────────────────────────────────────────────────────────────────────────────────────── │
│ Broadcast Message Copy:                                                                │
│ [ Hi {name}! Exclusive update from Prestige Estates. We have just released 15 tower A  │
│   corner 3BHK units at the pre-launch rate of ₹1.85 Cr before our official price hike. │
│   Reply 'BROCHURE' to receive the master plan or 'VISIT' to reserve a private preview. ]│
│ ────────────────────────────────────────────────────────────────────────────────────── │
│ Character Count: 248 / 1024                                                            │
│ [ 🚀 Schedule / Send Broadcast to 342 Leads ]                                          │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Steps to Dispatch:
1. Enter a descriptive **Campaign Name** (for your internal audit trail).
2. Choose **Target Lead Status**:
   - `ALL`: Broadcasts to all non-deleted leads in your CRM.
   - `NEW`: Re-engages fresh leads who didn't complete their initial questionnaire.
   - `QUALIFIED`: Pitches exclusive deals to high-budget buyers.
   - `CONTACTED`: Follows up with active discussions.
   - `LOST`: Reactivates old leads with new inventory or lower price points.
3. Type your broadcast copy.
4. Click **"Send Broadcast"** and confirm the confirmation dialog.
5. The campaign is queued in background workers to send with automated rate throttling to protect your WhatsApp number health.

---

## 4. Meta 24-Hour Messaging Window & Anti-Ban Compliance

To maintain a **High Quality Tier** rating on Meta and avoid phone number bans, follow these rules:

1. **The 24-Hour Customer Care Window**:
   - When a customer sends an inbound message, you have 24 hours of free-form conversation where the AI or agent can reply with any message, photos, or videos.
2. **Outbound Messaging Rules**:
   - Only broadcast to leads who previously opted in or contacted your business.
   - Keep broadcast copy conversational, transparent, and non-spammy.
   - Always honor unsubscription requests (if a lead types *"Stop"* or *"Not interested"*, mark them as `LOST` and do not include in future broadcasts).
3. **Throttling & Pacing**:
   - HeirView HQ's queue worker automatically paces outbound campaign messages at 10–20 messages per second to comply with Meta Graph API rate limits.
