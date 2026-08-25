# DOC-KB-01: Knowledge Base Mastery & Real Estate RAG Engine

**Audience:** Agency Solutions Specialists, Client Content Managers, Marketing Directors  
**Portal Access:** `https://heirviewhq.com/dashboard/[clientSlug]/knowledge-base`  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. How the Real Estate RAG Engine Works

Standard AI models frequently "hallucinate" fake property prices, amenities, or delivery dates. HeirView HQ uses **Retrieval-Augmented Generation (RAG)** backed by PostgreSQL `pgvector` and 384-dimensional vector embeddings (`all-MiniLM-L6-v2`).

```
[ Step 1: Ingestion ]
Property Listing (Text, BHK, Price, RERA, Floor Plans, Video URLs)
          │
          ▼
Generate 384-dim Vector Embedding (HuggingFace Inference)
          │
          ▼
Save to PostgreSQL Vector Store (pgvector)

[ Step 2: Query Matching ]
Buyer WhatsApp Query ("What is the 3BHK starting price?")
          │
          ▼
Cosine Similarity Search (> 0.40 Similarity Threshold)
          │
          ▼
Inject Top Property Document Context + Photo URLs into Groq LLM
          │
          ▼
Verified WhatsApp Response + Floor Plan Image dispatched in 3 seconds!
```

---

## 2. Step-by-Step Property Ingestion

Navigate to `https://heirviewhq.com/dashboard/[clientSlug]/knowledge-base` and click **"+ Add Property Listing"**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 🏠 ADD / EDIT PROPERTY LISTING                                                         │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Title:            [ Aurum Sky Residences - 3BHK Luxury Tower                         ] │
│ Property Code:    [ PROP-AURUM-3BHK      ]  Property Type: [ APARTMENT              ▼] │
│ Location:         [ Outer Ring Road, Whitefield ]  City:   [ Bangalore              ▼] │
│ BHK Configurations:[ [2] [3]             ]  Carpet Area:   [ 1,650 Sq Ft             ] │
│ RERA ID:          [ PRM/KA/RERA/1251/310/PR/171015/000456                            ] │
│ Price Display:    [ ₹1.85 Cr - ₹2.40 Cr  ]  Status:        [ UNDER_CONSTRUCTION     ▼] │
│ ────────────────────────────────────────────────────────────────────────────────────── │
│ Detailed Property Description & Inventory Information:                                 │
│ [ Aurum Sky Residences is a premier 5-acre gated community featuring 2 towers with ... ] │
│ ────────────────────────────────────────────────────────────────────────────────────── │
│ 🖼️ Floor Plans & Elevation Photos (Drag & Drop or Paste URLs):                         │
│ [ + Upload Image (Brochure / Floor Plan / Master Layout) ]                              │
│ 🎥 Walkthrough Video URLs (MP4 / YouTube):                                             │
│ [ https://storage.heirviewhq.com/videos/aurum-3bhk-walkthrough.mp4                   ] │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Best Practices for Property Content Formatting

To maximize AI accuracy and conversion rate, follow this 5-point formatting structure for the **Content Description** field:

### Sample Optimized Property Listing:
```markdown
# Overview
Aurum Sky Residences is an ultra-luxury 4-tower gated community located on Outer Ring Road, Whitefield, Bangalore (Opposite Tech Park).

# Configurations & Pricing
- 2 BHK: 1,250 sq.ft carpet area | Starting at ₹1.35 Crore (All-inclusive).
- 3 BHK Premium: 1,650 sq.ft carpet area | Starting at ₹1.85 Crore.
- 3 BHK Luxury with Maid Room: 1,980 sq.ft carpet area | Starting at ₹2.40 Crore.

# Key Amenities
50,000 sq.ft luxury clubhouse, infinity rooftop pool, squash court, EV charging stations at every car park, 80% open green space, children play area, 24/7 3-tier security.

# Possession & Approvals
- Possession Date: December 2027.
- Approvals: BBMP approved, BDA sanctioned, RERA Reg: PRM/KA/RERA/1251/310/PR/171015/000456.
- Bank Approvals: HDFC, SBI, ICICI, Axis Bank (80% home loan eligible).

# Payment Plan
10% on booking, 10% on agreement (within 30 days), 75% construction-linked milestone payments, 5% on possession.
```

---

## 4. Multi-Media Delivery & Automated Attachment Dispatch

When you attach image URLs and video URLs to a Knowledge Base document, the AI automatically emits specialized delivery tags when answering buyer inquiries:

- **Floor Plan Inquiries**: When a lead asks *"Can I see the 3BHK layout?"*, the AI emits `[SEND_IMAGE: <floor_plan_url>]`. HeirView HQ intercepts this tag and sends the high-resolution image directly into WhatsApp.
- **Walkthrough Inquiries**: When a lead asks *"Do you have a video of the sample flat?"*, the AI emits `[SEND_VIDEO: <video_url>]`. HeirView HQ sends the video directly.

---

## 5. Using the RAG Query Simulator

Before launching campaigns, test your Knowledge Base using the interactive **RAG Simulator** located at the bottom of `https://heirviewhq.com/dashboard/[clientSlug]/knowledge-base`:

1. In the **"Test Knowledge Base Query"** box, type realistic buyer questions:
   - *"What is the carpet area for 3BHK?"*
   - *"Is there an EV charger?"*
   - *"What is the RERA registration number?"*
2. Click **"Test RAG Matching"**.
3. The simulator displays:
   - **Matched Document Title & Code**
   - **Cosine Similarity Score** (e.g., `0.78` — Anything above `0.40` is considered high relevance)
   - **Simulated AI WhatsApp Output** (verifying plain-text formatting, tone, and media triggers).

```
┌────────────────────────────────────────────────────────────────────────┐
│ 🧪 RAG SIMULATOR RESULT                                               │
├────────────────────────────────────────────────────────────────────────┤
│ Query: "What is the starting price for 3BHK?"                          │
│ Matched Doc: Aurum Sky Residences - 3BHK Luxury Tower (Score: 0.82)    │
│                                                                        │
│ 🤖 Simulated WhatsApp Reply:                                           │
│ "Hi! Aurum Sky Residences 3BHK configurations start at ₹1.85 Cr for    │
│  1,650 sq.ft carpet area. Would you like to review the floor plans or  │
│  schedule a site visit for this weekend?"                              │
│ Attached Media: [ 🖼️ 3BHK-Layout.jpg ]                                 │
└────────────────────────────────────────────────────────────────────────┘
```
