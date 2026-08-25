# 📚 HeirView HQ — Individual PDF Training Modules & Master Manual Index

**Platform Domain:** https://heirviewhq.com  
**PDF Directory:** `docs/training/pdf/`  
**Master PDF:** `docs/training/pdf/HeirView_HQ_Complete_Training_Manual.pdf` (1.59 MB)  

---

## 🌟 Master Combined Training Manual

| Document | File Size | Description |
| :--- | :--- | :--- |
| **[HeirView_HQ_Complete_Training_Manual.pdf](./pdf/HeirView_HQ_Complete_Training_Manual.pdf)** | 1.59 MB | Complete unified manual containing all 7 tracks sequentially with page breaks |

---

## 📑 Individual PDF Modules by Track

| Module / Track | Generated PDF Document | File Size | Description |
| :--- | :--- | :--- | :--- |
| **Overview** | **[README.pdf](./pdf/README.pdf)** | 297 KB | Master training curriculum index & role matrix |
| **01. Agency Ops** | **[SOP-AGY-01-client-provisioning.pdf](./pdf/SOP-AGY-01-client-provisioning.pdf)** | 385 KB | Super Admin tenant setup, quotas & feature flags |
| **01. Agency Ops** | **[SOP-AGY-02-client-onboarding-checklist.pdf](./pdf/SOP-AGY-02-client-onboarding-checklist.pdf)** | 380 KB | 48-Hour client onboarding & go-live SOP |
| **02. Client Admin** | **[DOC-CLI-01-client-admin-handbook.pdf](./pdf/DOC-CLI-01-client-admin-handbook.pdf)** | 412 KB | Brokerage owner manual, CRM & AI customization |
| **03. Agent Playbook** | **[SOP-AGT-01-sales-agent-daily-playbook.pdf](./pdf/SOP-AGT-01-sales-agent-daily-playbook.pdf)** | 463 KB | Live chat inbox, human takeover & CRM pipeline |
| **03. Agent Playbook** | **[SOP-AGT-02-meetings-and-site-visits.pdf](./pdf/SOP-AGT-02-meetings-and-site-visits.pdf)** | 309 KB | AI-booked site visits, Meet links & reminders |
| **04. Knowledge Base** | **[DOC-KB-01-knowledge-base-and-rag-mastery.pdf](./pdf/DOC-KB-01-knowledge-base-and-rag-mastery.pdf)** | 352 KB | Real estate RAG inventory formatting & testing |
| **05. Campaigns & Ads** | **[DOC-MKT-01-campaigns-and-ctwa-ads-guide.pdf](./pdf/DOC-MKT-01-campaigns-and-ctwa-ads-guide.pdf)** | 349 KB | Click-to-WhatsApp ads attribution & broadcasts |
| **06. Integrations** | **[RUN-INT-01-meta-whatsapp-cloud-api-setup.pdf](./pdf/RUN-INT-01-meta-whatsapp-cloud-api-setup.pdf)** | 359 KB | Meta WhatsApp Cloud API & System Token setup |
| **06. Integrations** | **[RUN-INT-02-google-calendar-and-sheets-setup.pdf](./pdf/RUN-INT-02-google-calendar-and-sheets-setup.pdf)** | 344 KB | Google Calendar sync & Google Sheets auto-sync |
| **07. Support** | **[SOP-SUP-01-helpdesk-and-troubleshooting.pdf](./pdf/SOP-SUP-01-helpdesk-and-troubleshooting.pdf)** | 386 KB | In-app ticketing system & diagnostic runbook |
| **08. Sales Kit** | **[KIT-SLS-01-agency-sales-and-demo-playbook.pdf](./pdf/KIT-SLS-01-agency-sales-and-demo-playbook.pdf)** | 413 KB | Developer pitch scripts, pricing & 15-min demo |

---

## 🔄 How to Regenerate PDFs

If you update any markdown documents in the future, regenerate all individual PDFs and the master manual using:

```bash
bun run scripts/convert-docs-to-pdf.ts
```
