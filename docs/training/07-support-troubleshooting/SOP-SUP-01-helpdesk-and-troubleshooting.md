# SOP-SUP-01: Agency Support Ticketing & Troubleshooting Diagnostic Runbook

**Audience:** Agency Support Engineers, Technical Account Managers, Super Admins  
**Client Helpdesk:** `https://heirviewhq.com/dashboard/[clientSlug]/tickets`  
**Agency Admin Queue:** `https://admin.heirviewhq.com/tickets` (or `https://heirviewhq.com/admin/tickets`)  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. The Multi-Tenant Support Ticketing Subsystem

HeirView HQ includes a native, in-app support ticketing helpdesk. Clients do not need to email or call for support; they can submit tickets directly inside their dashboard with screenshots and logs.

```
[ Client submits ticket (/tickets) ] ──▶ Status: OPEN
                                              │
                                              ▼
                             [ Agency Admin assigns ticket ] ──▶ Status: IN_PROGRESS
                                              │
                                              ▼
                             [ Agency requests info/logs ] ──▶ Status: WAITING_ON_CLIENT
                                              │
                                              ▼
                             [ Fix verified in production ] ──▶ Status: RESOLVED
                                              │
                                              ▼
                             [ Confirmed & Closed ] ──▶ Status: CLOSED
```

### Ticket Metadata & Categorization:
- **Categories**: `TECHNICAL`, `WHATSAPP_API`, `BILLING`, `FEATURE_REQUEST`, `BUG`, `ACCOUNT_ACCESS`, `OTHER`
- **Priorities**: `LOW` (48h SLA), `MEDIUM` (24h SLA), `HIGH` (4h SLA), `URGENT` (1h SLA - System Down / Meta Disconnection)
- **Internal Notes**: Agency admins can post private internal comments on tickets that are visible only to the agency team.

---

## 2. Managing Tickets in the Agency Admin Portal

1. Navigate to `https://admin.heirviewhq.com/tickets` (or `https://heirviewhq.com/admin/tickets`).
2. Filter tickets by **Status** or **Priority**.
3. Click a ticket to view the client's conversation history, uploaded screenshot attachments, and client account quotas.
4. Reply directly in the message thread or click **"Post as Internal Note"** to document troubleshooting steps for your colleagues.
5. Once resolved, update status to **RESOLVED**.

---

## 3. Diagnostic Matrix for Common Production Issues

### Issue 1: Inbound WhatsApp Messages Not Appearing in Live Inbox
| Possible Root Cause | Diagnostic Check | Immediate Fix |
| :--- | :--- | :--- |
| **Meta Webhook Unsubscribed** | Check Meta App Dashboard → WhatsApp → Configuration. | Ensure `messages` is subscribed and verified. |
| **Webhook Secret Mismatch** | Compare `webhookSecret` in Settings with Meta App Verify Token. | Re-enter matching secret in Settings and re-verify in Meta. |
| **System User Token Expired** | Check if token was generated as temporary 24h token instead of permanent. | Follow **RUN-INT-01: WhatsApp Cloud API Setup** to generate a permanent System User Token. |

---

### Issue 2: AI Not Replying to Customer Messages
| Possible Root Cause | Diagnostic Check | Immediate Fix |
| :--- | :--- | :--- |
| **Conversation in HUMAN Mode** | Look at conversation badge in inbox. If status is `HUMAN`, AI is paused. | Click **"Resume AI"** in the top chat header. |
| **Client AI Feature Flag Disabled** | Check `/admin/clients/[id]`. | Toggle **`aiEnabled`** to `ON`. |
| **No Relevant KB Document (Low Similarity)** | Run query in **RAG Simulator** in Knowledge Base. | Add property listing or increase detail in content field so cosine similarity exceeds `0.40`. |
| **Groq API Rate Limit** | Check Cloudflare AI Gateway logs or server logs for `429 Too Many Requests`. | System automatically falls back to secondary LLM endpoints; verify Groq API key balance. |

---

### Issue 3: Media Upload Failures (Brochures / Photos)
| Possible Root Cause | Diagnostic Check | Immediate Fix |
| :--- | :--- | :--- |
| **Storage Quota Exceeded** | Check Storage Used vs `maxStorageMB` in Settings. | Upgrade client storage limit via `/admin/clients/[id]`. |
| **File Size Exceeds WhatsApp Limits** | Check file size. WhatsApp limits: Images (5 MB), Videos (16 MB), PDFs (100 MB). | Compress file or convert video to standard 720p/1080p MP4. |

---

### Issue 4: Calendar Booking Fails / Slots Show Busy
| Possible Root Cause | Diagnostic Check | Immediate Fix |
| :--- | :--- | :--- |
| **OAuth Token Expired or Revoked** | Check Settings → Calendar Status. | Click **"Disconnect"** and re-authorize Google Calendar. |
| **Calendar Conflict** | Check client's personal Google Calendar during working hours (9 AM – 6 PM). | Free up conflicting events on the primary calendar. |
| **Timezone Mismatch** | Check client timezone in `/settings`. | Ensure timezone is correctly set to `Asia/Kolkata` (or client local timezone). |

---

## 4. System Health & Infrastructure Monitoring

Agency engineers can check real-time application health at any time:

- **Health Probe Endpoint**: `https://heirviewhq.com/api/health`
  - Expected Output:
    ```json
    {
      "status": "ok",
      "database": "connected",
      "timestamp": "2026-08-25T15:00:00.000Z"
    }
    ```
- **Database Connection Check**: HeirView HQ uses Cloudflare Hyperdrive connection pooling to keep cold-start database latency under 15 ms. If health check reports database failure, check Supabase project status.
