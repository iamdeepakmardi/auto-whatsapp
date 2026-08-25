# SOP-AGT-01: Sales Agent Daily Chat & CRM Playbook

**Audience:** Real Estate Sales Executives, Property Advisors, Relationship Managers  
**Portal Access:** `https://heirviewhq.com/dashboard/[clientSlug]/conversations`  
**Role Required:** `AGENT` or `CLIENT_ADMIN`  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. Overview & Agent Workflow

As a sales agent on HeirView HQ, your role is to partner with your 24/7 AI sales assistant. The AI handles repetitive inquiries, greets new leads within 3 seconds, qualifies budget and BHK preferences, and shares brochures. When a hot buyer wants to negotiate, asks for a custom deal, or requests a human rep, you step in instantly via the **Live Chat Inbox**.

```
[ Buyer sends WhatsApp message ]
                │
                ▼
      { Conversation Status? }
        ├── OPEN (AI Active) ──▶ AI answers in 3s using RAG & Knowledge Base
        │                            │
        │                            ▼
        │                 { Lead asks for human or complex deal? }
        │                            ├── Yes ──▶ Status flips to HUMAN 🚨 (Push Alert to Agent)
        │                            └── No  ──▶ AI continues conversation
        │
        └── HUMAN (Agent Active) ──▶ Agent sends manual text, photos, floor plan PDFs
                                     │
                                     ▼
                          [ Query Resolved? Click "Resume AI" ]
```

---

## 2. The Live Chat Inbox Interface

Navigate to `https://heirviewhq.com/dashboard/[clientSlug]/conversations` to view all buyer threads:

```
┌───────────────────────────────┬────────────────────────────────────────────────────────┐
│ SEARCH & FILTER CONVERSATIONS │ CHAT WINDOW: Rajesh Sharma (+91 98765 43210)           │
├───────────────────────────────┼────────────────────────────────────────────────────────┤
│ [All] [AI (Open)] [Human]     │ Status: [🚨 HUMAN]  Lead Stage: [QUALIFIED ▼]          │
│ ───────────────────────────── │ Assigned To: [Rahul Verma ▼]  [▶ Resume AI]            │
│ 👤 Rajesh Sharma       10:42 AM │ ────────────────────────────────────────────────────── │
│    "Can I get a discount?"    │ [10:40 AM] Lead: Hi, interested in 3BHK at Aurum.      │
│    Status: HUMAN  Stage: QUAL │ [10:40 AM] AI: Hello Rajesh! Aurum 3BHK starts at ...  │
│ ───────────────────────────── │ [10:42 AM] Lead: Can I get a discount for cash down?   │
│ 👤 Ankit Gupta         10:38 AM │ [10:43 AM] Agent (Rahul): Hi Rajesh, we have a festive │
│    "Please share brochure"    │                         offer. When can we meet on site?│
│    Status: OPEN   Stage: NEW  │ ────────────────────────────────────────────────────── │
│                               │ [ 📎 ] Type message here...            [ Send Message ] │
└───────────────────────────────┴────────────────────────────────────────────────────────┘
```

---

## 3. Conversation Modes: AI vs. Human Takeover

Every conversation operates in one of three statuses:

| Status Badge | What It Means | What You Should Do |
| :--- | :--- | :--- |
| 🤖 **OPEN** | **AI is in full control.** The bot autonomously answers property questions, provides prices, and shares media. | Monitor casually. Do not interrupt unless the lead asks for a manager. |
| 👤 **HUMAN** | **Human Takeover is ACTIVE.** AI auto-replies are paused. Only messages typed by human agents are sent to the lead. | Review chat context and reply manually. When conversation concludes, click **"Resume AI"**. |
| 🔒 **CLOSED** | Conversation is finalized or deal is concluded. | Reopen if customer reaches out again. |

### How to Take Over a Chat Manually:
1. Click on the conversation in the left list.
2. In the top-right header, click the **"Take Over"** button.
3. Status changes immediately to **HUMAN (Yellow)**. The AI will not reply.
4. Type your personalized message in the composer and click **"Send Message"**.

### How to Return Control to AI ("Resume AI"):
1. Once you have answered the customer's specific question or booked their appointment, click **"Resume AI"** in the chat header.
2. Status returns to **OPEN (Green)**. The AI will resume answering future questions seamlessly.

---

## 4. WhatsApp Delivery & Read Receipt Checkmarks

HeirView HQ displays real-time delivery status for every outbound message:

| Checkmark Icon | Status | Technical Meaning |
| :--- | :--- | :--- |
| `✓` **Single Check** | **Sent / Queued** | Dispatched from server to Meta WhatsApp Cloud API. |
| `✓✓` **Double Grey Checks** | **Delivered** | Delivered to the customer's phone/device (`deliveredAt` recorded). |
| `✓✓` **Double Blue Checks** | **Read / Opened** | Customer has opened the chat and read the message (`readAt` recorded). |

> **Pro Tip:** If a customer has double blue checks on a brochure message but hasn't replied in 15 minutes, click **"Take Over"** and send a quick nudge: *"Hi Rajesh, did you have a chance to look at the master bedroom floor plan?"*

---

## 5. Sending Brochures, Photos & Videos in Chat

You can send high-resolution property brochures, floor plans, and video tours directly over WhatsApp:

1. Click the **Paperclip icon (`📎`)** next to the chat text box.
2. Choose your media file:
   - **Images (`.jpg`, `.png`, `.webp`)**: Master plans, elevation photos, sample flat photos.
   - **Documents (`.pdf`)**: Official developer brochures, RERA certificates, cost sheets.
   - **Videos (`.mp4`)**: Walkthrough tours (under 16 MB).
3. The file is uploaded to cloud storage and dispatched via WhatsApp.
4. The media preview appears immediately inside the chat history.

---

## 6. Managing Lead Pipeline Stages in Chat

You don't need to switch between screens to update lead status. The top chat header includes an instant **Lead Stage Selector**:

```
[ NEW ]  ──▶  [ CONTACTED ]  ──▶  [ QUALIFIED ]  ──▶  [ CONVERTED ]
                                         │
                                         └──▶  [ LOST ]
```

- **Set to `QUALIFIED`**: As soon as the lead confirms their budget, desired BHK (e.g. 3 BHK), and purchase horizon (e.g. within 3 months).
- **Set to `CONVERTED`**: When the lead books an official site visit or pays a booking advance.
- **Set to `LOST`**: If the buyer budget is significantly below project minimums or they request to be unsubscribed.

---

## 7. Inbound Voice Notes (Audio Messages)

When a buyer sends an audio voice note on WhatsApp:
1. HeirView HQ captures the audio buffer from Meta and transcribes it automatically using **Groq Whisper AI**.
2. The full English/Hindi transcript appears in the chat bubble with a `🎙️ Voice Note` badge.
3. If the conversation is in **OPEN** mode, the AI reads the transcript and answers the buyer's spoken question in text within 4 seconds!
4. If in **HUMAN** mode, you can read the transcription and reply via text or media.
