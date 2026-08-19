# AutoWhatsApp — Production Roadmap & Feature Implementation Plan

This document outlines the complete architectural roadmap and implementation details for AutoWhatsApp, transforming it into an enterprise-grade AI WhatsApp Sales & CRM platform.

---

## 📋 Comprehensive Feature Checklist

### 1. 💬 Inbox & Live Chat Experience

- [x] **Agent Media Sending in Chat**: Added file/image picker (`📎`) in the dashboard inbox to upload media to Supabase Storage and dispatch to WhatsApp leads via Meta Cloud API.
- [x] **API Media Support**: Updated `/api/clients/[slug]/conversations/[id]/messages` to accept `mediaUrl` and `mediaType` (`image`, `video`, `document`).
- [x] **In-Chat CRM Actions**: Added direct lead status updating (`NEW` → `CONTACTED` → `QUALIFIED` → `CONVERTED` → `LOST`) in the chat conversation header.
- [x] **In-Chat Meeting Launcher**: Direct slot scheduling and takeover controls in the chat header.

### 2. 🤖 AI Engine & Multimodal Inbound Ingestion

- [x] **Voice Note (Audio) Transcription**: Process incoming WhatsApp voice messages (`message.type === "audio"`), fetch the audio buffer from Meta Graph API, transcribe via Groq Whisper API (`whisper-large-v3`), and pass the transcribed text to the RAG AI agent.
- [x] **Inbound Image/Document Ingestion**: Save inbound customer media (`image`, `document`) into messages with Supabase storage URLs so agents can view sent property photos, documents, and payment receipts.
- [x] **Structured Consultative Prompting**: Enforced clean formatting with no asterisks, friendly consultative tone, and automatic multi-image dispatching.

### 3. 👥 Leads CRM & Management

- [x] **Lead CSV Export**: Added single-click export of filtered leads into a downloadable CSV file using PapaParse.
- [x] **Bulk Actions**: Added multi-select checkboxes for batch status updates and batch deletion of leads.
- [x] **Automated Google Sheet Background Sync**: Created `/api/cron/sheet-sync` route to automatically sync all active client Google Sheets in the background without requiring manual clicks.

### 4. 📅 Calendar & Site Visit Automation

- [x] **Automated WhatsApp Meeting Reminders**: Created `/api/cron/meeting-reminders` to automatically send WhatsApp reminders 24 hours and 2 hours prior to scheduled meetings.
- [x] **Interactive Site Visit Booking**: Automated Google Calendar event creation and interactive WhatsApp confirmation message dispatching.

### 5. 🛡️ Security, Rate Limiting & Resilience

- [x] **Webhook & Auth Rate Limiting**: Implemented a sliding-window rate limiter in `lib/rate-limit.ts` and applied to `/api/webhooks/whatsapp`.
- [x] **Storage Sync on Deletion**: Complete cleanup of all Supabase Storage files (`kb-media`) whenever Knowledge Base items or attachments are deleted or updated.
