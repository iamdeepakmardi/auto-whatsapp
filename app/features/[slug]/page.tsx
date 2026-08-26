"use client";

import React, { useState, use } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Sparkles,
  Table,
  Check,
  ArrowRight,
  Play,
  Terminal,
  HelpCircle,
  Clock,
} from "lucide-react";

// Types
interface KPIItem {
  value: string;
  label: string;
  detail: string;
}

interface FeatureDetailItem {
  title: string;
  description: string;
}

interface StepItem {
  title: string;
  description: string;
}

interface FAQItem {
  q: string;
  a: string;
}

interface FeatureData {
  slug: string;
  badge: string;
  title: string;
  subtitle: string;
  accentColor: string;
  kpis: KPIItem[];
  detailedFeatures: FeatureDetailItem[];
  steps: StepItem[];
  faqs: FAQItem[];
  caseStudy: {
    client: string;
    metric: string;
    description: string;
    outcome: string;
  };
}

// Full Config Data for the 6 Features
const featuresData: Record<string, FeatureData> = {
  "ai-agent": {
    slug: "ai-agent",
    badge: "AI & Automation",
    title: "AI Conversational Agent",
    subtitle:
      "Deliver autonomous lead responses on WhatsApp that feel human, localized, and contextually aware.",
    accentColor: "sky",
    kpis: [
      {
        value: "< 2.8s",
        label: "Average Response Time",
        detail: "Instantly replies to buyer inquiries.",
      },
      {
        value: "84%",
        label: "First-Contact Resolution",
        detail:
          "Resolves pricing & floor plan questions without human broker intervention.",
      },
      {
        value: "24/7/365",
        label: "Autopilot Availability",
        detail: "Constant engagement for incoming Meta Ad & portal leads.",
      },
    ],
    detailedFeatures: [
      {
        title: "Intent Recognition",
        description:
          "Classifies whether a lead is asking about prices, scheduling site visits, or negotiation.",
      },
      {
        title: "Multilingual Support",
        description:
          "Dynamically translates and replies in localized dialects and Indian regional languages.",
      },
      {
        title: "Tone Customization",
        description:
          "Adjust persona from professional property broker to friendly sales consultant.",
      },
      {
        title: "Dynamic Fallback",
        description:
          "Detects negotiation requests or high-ticket leads and silently flags conversations for live brokers.",
      },
      {
        title: "Smart Scheduling",
        description:
          "Integrates with Google Calendar to book confirmed property tours directly inside WhatsApp.",
      },
      {
        title: "Media Attachments",
        description:
          "Automatically sends brochures, layouts, and site maps depending on the context.",
      },
    ],
    steps: [
      {
        title: "Lead Ingestion",
        description:
          "Buyer sends a WhatsApp inquiry regarding booking price, floor plan, or availability.",
      },
      {
        title: "RAG & Context Lookup",
        description:
          "AI queries your synced spreadsheet and verified brochures to fetch exact unit details.",
      },
      {
        title: "Response Delivered",
        description:
          "A highly tailored, accurate response is drafted and sent within 3 seconds via Meta Cloud API.",
      },
    ],
    faqs: [
      {
        q: "How does the AI know my property details?",
        a: "The AI is grounded in your RAG Knowledge Base. You sync spreadsheets, PDFs, or brochures, and the AI refers directly to that source data before composing replies.",
      },
      {
        q: "Can it handle negotiations or custom discounts?",
        a: "You can define exact boundaries. If the lead asks for pricing outside standard metrics, the AI escalates to human broker takeover.",
      },
      {
        q: "Is this compliant with WhatsApp Business guidelines?",
        a: "Yes, we run on official Meta Cloud API protocols ensuring full compliance and zero number bans.",
      },
      {
        q: "How does it handle regional dialects?",
        a: "Our LLM incorporates regional linguistic models to understand slang and regional terminology fluently.",
      },
    ],
    caseStudy: {
      client: "Prestige Realty Group",
      metric: "+140% Lead Engagements",
      description:
        "Prestige struggled to reply to off-hours Facebook lead imports. We synced their leads to Heirview AI.",
      outcome:
        "Increased off-hour bookings by 140% and reduced manual broker workload by 35 hours per week.",
    },
  },
  "knowledge-base": {
    slug: "knowledge-base",
    badge: "Knowledge & RAG",
    title: "RAG Knowledge Base",
    subtitle:
      "Import inventory sheets, upload architectural PDFs, and link brochures into structured vector spaces.",
    accentColor: "indigo",
    kpis: [
      {
        value: "100%",
        label: "Zero-Hallucination Guard",
        detail: "Strict RAG queries only output verified inventory facts.",
      },
      {
        value: "< 5 Min",
        label: "Knowledge Sync Frequency",
        detail: "Vector database updates regularly upon sheet changes.",
      },
      {
        value: "50+ MB",
        label: "Supported File Size Limit",
        detail:
          "Handles massive project brochures, blueprints, and inventory sheets.",
      },
    ],
    detailedFeatures: [
      {
        title: "Dynamic Chunking",
        description:
          "Intelligently parses table grids, lists, and headers from PDFs and spreadsheets.",
      },
      {
        title: "Vector Embeddings",
        description:
          "Leverages HuggingFace models (384 dimensions) to capture contextual property relationships.",
      },
      {
        title: "Source Citation",
        description:
          "Tells brokers exactly which document line was used to answer the client.",
      },
      {
        title: "Automatic Retraining",
        description:
          "Triggers sync automatically whenever your source Google Sheet updates.",
      },
      {
        title: "Data Isolation",
        description:
          "Your property information is encrypted and completely isolated in custom vector schemas.",
      },
      {
        title: "Multi-Source Merging",
        description:
          "Combines pricing sheets, brochures, and sales scripts into a single workspace query.",
      },
    ],
    steps: [
      {
        title: "Upload Files / Link Sheets",
        description:
          "Drag and drop brochures, PDFs, or master inventory spreadsheets into the dashboard.",
      },
      {
        title: "Vector Chunking & Storage",
        description:
          "Documents are tokenized and stored in PostgreSQL pgvector tables.",
      },
      {
        title: "Semantic Query Matching",
        description:
          "When a lead asks a question, the vector database pulls the relevant context block.",
      },
    ],
    faqs: [
      {
        q: "Can I connect multiple Google Sheets?",
        a: "Yes, you can merge multiple sources including Sheets, PDFs, and website text into a single vector knowledge workspace.",
      },
      {
        q: "What happens if a sheet has outdated pricing?",
        a: "The database updates on a periodic sync. If you update the price in your Google Sheet, the next sync refreshes the vectors.",
      },
      {
        q: "Is my proprietary property data public?",
        a: "No. All database rows and vectors are strictly isolated to your tenant workspace and encrypted at rest.",
      },
      {
        q: "What document formats are supported?",
        a: "We support PDF, DOCX, CSV, XLSX, TXT, and raw webpage URLs.",
      },
    ],
    caseStudy: {
      client: "Vertex Brokerage",
      metric: "99.8% Accuracy Score",
      description:
        "Vertex had 500+ dynamic listings that changed hourly. Manual updates led to outdated WhatsApp information.",
      outcome:
        "Automated vector sync reduced customer service pricing errors to absolute zero.",
    },
  },
  "lead-routing": {
    slug: "lead-routing",
    badge: "Inbox & Override",
    title: "Smart Lead Routing",
    subtitle:
      "Distribute leads to regional brokers and step in instantly with 1-click human takeover overlays.",
    accentColor: "emerald",
    kpis: [
      {
        value: "0ms",
        label: "Inbox Takeover Latency",
        detail: "AI pauses immediately when a broker types.",
      },
      {
        value: "15+",
        label: "Routing Variables",
        detail: "Route by location, price, language, and ad campaign source.",
      },
      {
        value: "100%",
        label: "Realtime Synchronization",
        detail: "Shared multi-agent team inbox with live updates.",
      },
    ],
    detailedFeatures: [
      {
        title: "Round-Robin Assignment",
        description:
          "Evenly distributes incoming property leads to active agents.",
      },
      {
        title: "Manual Override Toggle",
        description:
          "One-click button instantly halts the AI conversationalist for manual messaging.",
      },
      {
        title: "Smart Notification Alerts",
        description:
          "Sends email/browser notifications the second a high-value lead requests a broker.",
      },
      {
        title: "Activity Dashboard",
        description:
          "Monitor broker response times, takeover durations, and satisfaction scores.",
      },
      {
        title: "Lead Status Pipelines",
        description:
          "Move leads from 'New Contact' to 'Site Visit Scheduled' to 'Negotiating' in real time.",
      },
      {
        title: "Shared Team Inbox",
        description:
          "Consolidated team inbox view so multiple agents can view incoming chats simultaneously.",
      },
    ],
    steps: [
      {
        title: "Lead Ingested & Analyzed",
        description:
          "Lead comes in and AI identifies the location and budget category.",
      },
      {
        title: "Broker Match & Notification",
        description:
          "The system matches the lead to the best available regional agent.",
      },
      {
        title: "Handoff / Override Trigger",
        description:
          "Agent receives an alert and can take over the chat instantly.",
      },
    ],
    faqs: [
      {
        q: "How does the AI hand over to a human?",
        a: "When the AI detects negotiation or if the lead types keywords like 'agent' or 'call me', it triggers an override. The AI is paused, and the agent is alerted.",
      },
      {
        q: "Can an agent manually pause the AI anytime?",
        a: "Yes. In the shared dashboard inbox, clicking anywhere on the typing box or hitting the 'Pause AI' toggle gives you full manual control.",
      },
      {
        q: "How are agents notified of a takeover?",
        a: "Agents get immediate desktop alerts, push notifications, or custom webhooks.",
      },
      {
        q: "Can I set routing based on property budget?",
        a: "Absolutely. Route luxury leads (e.g. >$1M) to senior brokers and standard leads to junior agents automatically.",
      },
    ],
    caseStudy: {
      client: "Apex Real Estate",
      metric: "98% Broker Satisfaction",
      description:
        "Apex's team of 40 agents struggled with lead division and response tracking. Chats went unreplied.",
      outcome:
        "Average lead response times dropped from 2 hours to 4 seconds, boosting booking rates by 48%.",
    },
  },
  "sheets-sync": {
    slug: "sheets-sync",
    badge: "Automation & Sheets",
    title: "Google Sheets Sync",
    subtitle:
      "The easiest real estate CRM. Append rows to trigger WhatsApp sequences, and write replies back to your sheet.",
    accentColor: "amber",
    kpis: [
      {
        value: "Realtime",
        label: "Row Ingestion Speed",
        detail: "Monitors and acts on new spreadsheet rows instantly.",
      },
      {
        value: "2-Way",
        label: "Writeback Synchronization",
        detail: "Writes chat history and lead status back to the sheet.",
      },
      {
        value: "0",
        label: "Coding Needed",
        detail: "Pure visual mapping UI for non-technical users.",
      },
    ],
    detailedFeatures: [
      {
        title: "Instant Ingestion",
        description:
          "Listens to sheet changes and queues WhatsApp outreach messages automatically.",
      },
      {
        title: "Dynamic Mapping",
        description:
          "Map 'Phone' or 'Name' columns using a simple dropdown visual layout.",
      },
      {
        title: "Custom Formatting Rules",
        description:
          "Ensures international numbers (+1, +91) are auto-formatted correctly for API delivery.",
      },
      {
        title: "Status Sync Column",
        description:
          "Automatically writes 'Delivered', 'Replied', or 'Tour Booked' to target sheet columns.",
      },
      {
        title: "Row Filtering",
        description:
          "Only message leads where custom criteria or verification flags are met.",
      },
      {
        title: "Error Logs",
        description:
          "Provides details of skipped rows directly inside our dashboard sync report.",
      },
    ],
    steps: [
      {
        title: "Connect Google Account",
        description:
          "Authorize secure OAuth read/write access to your Google Drive account.",
      },
      {
        title: "Map Sheet Columns",
        description:
          "Select the sheet and map columns for Name, Phone, and Custom attributes.",
      },
      {
        title: "Start Live Synchronization",
        description:
          "Any new row appended dynamically starts its customized WhatsApp outreach sequence.",
      },
    ],
    faqs: [
      {
        q: "Do I need developer skills to sync?",
        a: "No! The setup is entirely visual. You select your sheet and assign columns using simple dropdown elements.",
      },
      {
        q: "What if there are duplicate phone numbers in the sheet?",
        a: "We run a de-duplication script that flags repeats and prevents messaging the same client twice.",
      },
      {
        q: "Does this require a Zapier subscription?",
        a: "No. This is a direct integration built into Heirview, saving you hundreds of dollars in Zapier task fees.",
      },
      {
        q: "Can I sync multiple tabs within the same sheet?",
        a: "Yes, you can configure unique campaign triggers for separate tabs.",
      },
    ],
    caseStudy: {
      client: "Urban Nest Agency",
      metric: "40+ Hours Saved / Week",
      description:
        "Agents manually copied contact info from sheets into WhatsApp Web. Typo rates were high.",
      outcome:
        "Eliminated copy-paste tasks, enabling immediate lead greetings that improved response rates by 60%.",
    },
  },
  "crm-sync": {
    slug: "crm-sync",
    badge: "Enterprise & CRM",
    title: "Multi-Channel CRM Sync",
    subtitle:
      "Keep Salesforce, HubSpot, and Zoho updated with WhatsApp logs and pipeline progress.",
    accentColor: "blue",
    kpis: [
      {
        value: "100%",
        label: "Log Completeness",
        detail: "Every chat message, response, and status synced.",
      },
      {
        value: "< 10s",
        label: "Sync Latency",
        detail: "Updates deal pipelines the second status changes.",
      },
      {
        value: "3+",
        label: "Top CRMs Supported",
        detail: "HubSpot, Salesforce, and Zoho integrations built-in.",
      },
    ],
    detailedFeatures: [
      {
        title: "Deal Stage Progression",
        description:
          "Moves pipeline cards (e.g. from Prospect to Site Tour Scheduled) based on WhatsApp triggers.",
      },
      {
        title: "Contact Enrichment",
        description:
          "Pulls property preferences gathered by the AI and saves them directly to CRM contacts.",
      },
      {
        title: "Unified Conversation Timeline",
        description:
          "Saves chat logs inside the HubSpot/Salesforce activity stream.",
      },
      {
        title: "Sync Status Dashboard",
        description:
          "Monitor active API request rates and logs to ensure sync runs smoothly.",
      },
      {
        title: "Custom Field Mapping",
        description:
          "Map custom WhatsApp responses to custom lead properties in your CRM.",
      },
      {
        title: "Bi-Directional Triggers",
        description:
          "Trigger WhatsApp messages when an agent changes a deal stage inside the CRM.",
      },
    ],
    steps: [
      {
        title: "Authenticate CRM Portal",
        description:
          "Log in through secure OAuth credentials (e.g. HubSpot App).",
      },
      {
        title: "Configure Field Mapping",
        description:
          "Select which fields sync details like property interest and visit timing.",
      },
      {
        title: "Activate Pipeline Automation",
        description:
          "Deal card updates and WhatsApp events are now bi-directionally aligned.",
      },
    ],
    faqs: [
      {
        q: "Does this work with custom fields in HubSpot?",
        a: "Yes! Our dynamic field mapper scans your CRM properties and lets you map custom properties easily.",
      },
      {
        q: "Are chat logs saved as activities?",
        a: "Yes. They are synced as notes/conversations on the contact's timeline, visible to all sales reps.",
      },
      {
        q: "What happens if our Salesforce quota is exceeded?",
        a: "We queue the sync requests and retry automatically when the API limits reset, ensuring zero lost data.",
      },
      {
        q: "Can I trigger campaigns from CRM workflows?",
        a: "Yes. Use our webhook or direct automation trigger inside your CRM workflows.",
      },
    ],
    caseStudy: {
      client: "Global Homes Ltd",
      metric: "100% CRM Adoption",
      description:
        "Agents skipped logging WhatsApp details into Salesforce manually because it was time-consuming.",
      outcome:
        "Automated logging ensured managers had complete visibility into lead history, increasing closure rates by 18%.",
    },
  },
  "developer-api": {
    slug: "developer-api",
    badge: "Developers & API",
    title: "Developer API & Webhooks",
    subtitle:
      "Integrate custom systems, listen to message events, and programmatically trigger WhatsApp templates.",
    accentColor: "cyan",
    kpis: [
      {
        value: "< 150ms",
        label: "API Response Time",
        detail: "Ultra-fast response endpoints.",
      },
      {
        value: "99.99%",
        label: "Uptime SLA",
        detail: "Enterprise-grade container orchestration.",
      },
      {
        value: "10k+",
        label: "Supported RPM Limit",
        detail: "Capable of handling massive message volumes.",
      },
    ],
    detailedFeatures: [
      {
        title: "Event Webhooks",
        description:
          "Receive JSON payloads for sent, delivered, read, and incoming message events.",
      },
      {
        title: "API Key Management",
        description:
          "Generate, rotate, and restrict scoped API keys for multiple environments.",
      },
      {
        title: "SDKs & Code Snippets",
        description:
          "Quickly paste pre-written snippets in Python, JavaScript, and cURL.",
      },
      {
        title: "Detailed Log History",
        description:
          "Trace every request payload, response status code, and delivery latency.",
      },
      {
        title: "Sandbox Mode",
        description:
          "Test your endpoints without using real SMS/WhatsApp quotas.",
      },
      {
        title: "Rate Limiting Controls",
        description:
          "Set customizable throttling parameters to protect internal backend servers.",
      },
    ],
    steps: [
      {
        title: "Generate API Key",
        description: "Create a scoped secret token in your Heirview dashboard.",
      },
      {
        title: "Configure Webhook URL",
        description:
          "Provide an endpoint URL to listen to message delivery events.",
      },
      {
        title: "Trigger First API Call",
        description:
          "Send a POST request with contact details and payload templates.",
      },
    ],
    faqs: [
      {
        q: "Do you support webhook signature verification?",
        a: "Yes, all webhook payloads include a custom HMAC SHA-256 header signature hash to verify requests originate from our servers.",
      },
      {
        q: "Is there a limit on webhook endpoints?",
        a: "You can add multiple webhook endpoints per environment (Sandbox, Production, Staging).",
      },
      {
        q: "What happens if my webhook endpoint is down?",
        a: "We implement an exponential backoff retry policy (retrying up to 5 times over 24 hours).",
      },
      {
        q: "Can I send media through the API?",
        a: "Yes, you can send images, video, PDFs, and audios by providing a secure file URL in the JSON payload.",
      },
    ],
    caseStudy: {
      client: "CodeCraft SaaS",
      metric: "12M Messages / Month",
      description:
        "CodeCraft needed to dispatch high-volume transactional alerts via WhatsApp to their client base.",
      outcome:
        "Integrated our API within 2 hours, maintaining stable delivery rates at high volumes.",
    },
  },
};

export default function FeaturePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = use(params);
  const data = featuresData[resolvedParams.slug];

  // Simulator states
  const [inputText, setInputText] = useState("");
  const [chatMessages, setChatMessages] = useState<
    Array<{ sender: "user" | "ai" | "system"; text: string }>
  >([]);
  const [isTyping, setIsTyping] = useState(false);
  const [vectorQuery, setVectorQuery] = useState("");
  const [vectorMatches, setVectorMatches] = useState<
    Array<{ text: string; score: number }>
  >([]);
  const [routingState, setRoutingState] = useState<"ai" | "takeover">("ai");
  const [sheetsRows, setSheetsRows] = useState<
    Array<{ name: string; phone: string; status: string }>
  >([
    { name: "John Doe", phone: "+1 (555) 019-2834", status: "Synced" },
    { name: "Sarah Connor", phone: "+1 (555) 024-8849", status: "Synced" },
  ]);
  const [crmLogs, setCrmLogs] = useState<
    Array<{ time: string; event: string; status: string }>
  >([
    {
      time: "12:04:02",
      event: "Contact John Doe enriched inside HubSpot",
      status: "Success",
    },
    {
      time: "12:04:05",
      event: "Deal Stage updated to 'Site Visit Scheduled'",
      status: "Success",
    },
  ]);
  const [apiLang, setApiLang] = useState<"curl" | "js" | "python">("curl");
  const [apiResponse, setApiResponse] = useState<string | null>(null);

  // If slug is invalid, render custom 404 block
  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center font-sans p-6">
        <h1 className="text-3xl font-bold">Feature Not Found</h1>
        <p className="text-slate-600 mt-2 text-sm">
          The requested feature page does not exist.
        </p>
        <Link
          href="/"
          className="mt-6 px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl transition-colors"
        >
          Return Home
        </Link>
      </div>
    );
  }

  // AI Conversational Agent Simulator Logic
  const handleAISimulatorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userText = inputText;
    setChatMessages((prev) => [...prev, { sender: "user", text: userText }]);
    setInputText("");
    setIsTyping(true);

    setTimeout(() => {
      let aiText =
        "I can definitely help with that. Which property budget range are you looking at?";
      if (
        userText.toLowerCase().includes("price") ||
        userText.toLowerCase().includes("cost")
      ) {
        aiText =
          "Based on our synced inventory: Grandview Palms 3 BHK units start at $380,000, and corner penthouses are $520,000. 10% booking token applies.";
      } else if (
        userText.toLowerCase().includes("visit") ||
        userText.toLowerCase().includes("schedule")
      ) {
        aiText =
          "I can schedule a visit! We have openings tomorrow at 2:30 PM and 4:30 PM. Would either work for you?";
      }
      setChatMessages((prev) => [...prev, { sender: "ai", text: aiText }]);
      setIsTyping(false);
    }, 900);
  };

  // Vector / RAG Search Logic
  const handleVectorSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vectorQuery.trim()) return;

    setVectorMatches([
      { text: "Loading semantic vector spaces...", score: 1.0 },
    ]);

    setTimeout(() => {
      const q = vectorQuery.toLowerCase();
      if (q.includes("price") || q.includes("cost") || q.includes("bhk")) {
        setVectorMatches([
          {
            text: "File: inventory_master.xlsx - Row 42: Grandview Palms 3 BHK units pricing starts at $380,000.",
            score: 0.942,
          },
          {
            text: "File: brochure_tower_b.pdf - Page 3: Booking fee parameters require a 10% upfront token deposit.",
            score: 0.811,
          },
          {
            text: "File: configurations.docx - Lines 12-14: Available layouts include 2 BHK and 3 BHK.",
            score: 0.729,
          },
        ]);
      } else {
        setVectorMatches([
          {
            text: "File: configurations.pdf - Page 2: Visits must be scheduled with verified brokers.",
            score: 0.871,
          },
          {
            text: "File: agent_guideline.docx - Line 88: Default customer contact guidelines listed.",
            score: 0.612,
          },
        ]);
      }
    }, 600);
  };

  // Spreadsheet Row Simulator
  const simulateRowAddition = () => {
    const names = [
      "Marcus Aurelius",
      "Leia Organa",
      "Tony Stark",
      "Bruce Wayne",
    ];
    const phones = [
      "+1 (555) 992-8812",
      "+1 (555) 432-9012",
      "+1 (555) 887-2231",
      "+1 (555) 991-8849",
    ];
    const randomIndex = Math.floor(Math.random() * names.length);
    const newRow = {
      name: names[randomIndex],
      phone: phones[randomIndex],
      status: "Pending Sync...",
    };

    setSheetsRows((prev) => [...prev, newRow]);

    setTimeout(() => {
      setSheetsRows((prev) =>
        prev.map((row, idx) =>
          idx === prev.length - 1 ? { ...row, status: "WhatsApp Sent ✓" } : row,
        ),
      );
    }, 1200);
  };

  // API Call Simulator
  const simulateApiCall = () => {
    setApiResponse("Fetching response from Heirview Cloud API...");
    setTimeout(() => {
      const responseObj = {
        status: "success",
        message_id: "msg_984511209384",
        to: "+15550248849",
        timestamp: new Date().toISOString(),
        payload: {
          template: "lead_welcome_v2",
          variables: {
            name: "Sarah Connor",
            property: "Grandview Palms 3 BHK",
          },
        },
        delivery_logs: {
          gateway: "meta_cloud_api",
          latency_ms: 98,
        },
      };
      setApiResponse(JSON.stringify(responseObj, null, 2));
    }, 700);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-sky-100 selection:text-sky-900 flex flex-col relative overflow-x-hidden">
      {/* Global Navbar */}
      <Navbar />

      {/* SECTION 1: Feature Hero */}
      <section className="relative pt-16 pb-16 md:pt-24 md:pb-20 overflow-hidden border-b border-slate-200 bg-white">
        {/* Subtle Ambient Light Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-b from-sky-100/60 via-blue-50/30 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="mx-auto max-w-5xl px-4 sm:px-6 relative z-10 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-full text-xs font-semibold text-slate-700 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-sky-600" />
            {data.badge}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {data.title}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {data.subtitle}
          </p>

          <div className="flex flex-row justify-center gap-3 pt-2">
            <a
              href="mailto:deepakmardi22@gmail.com"
              className="px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md flex items-center gap-1.5"
            >
              Contact Sales
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="#interactive-demo"
              className="px-6 py-3 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center"
            >
              View Simulator
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 2: Technical KPI Cards */}
      <section className="py-12 border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.kpis.map((kpi, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 hover:border-slate-300 p-6 rounded-2xl transition-all shadow-xs hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <span className="text-2xl font-bold text-slate-900 font-mono">
                    {kpi.value}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 mt-1.5">
                    {kpi.label}
                  </h4>
                </div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  {kpi.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: Custom Interactive Sandbox */}
      <section
        id="interactive-demo"
        className="py-20 border-b border-slate-200 bg-white"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Visual description */}
            <div className="lg:col-span-5 space-y-5 text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
                Live Simulator
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Interact with the Engine in Real-Time
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Test how this integration works under the hood. Input test
                values or trigger mock actions to preview execution latency and
                message flows.
              </p>
              <div className="space-y-2.5 pt-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Fully isolated sandbox instance.</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Interactive state dashboard updates instantly.</span>
                </div>
              </div>
            </div>

            {/* Live Interactive Sandbox Wrapper in Light Theme */}
            <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-3xl p-6 shadow-lg relative">
              <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-full text-[10px] font-bold text-slate-600 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Demo Sandbox
              </div>

              {/* RENDER CUSTOM SANDBOX INTERFACE BASED ON SLUG */}

              {/* 1. AI AGENT SIMULATOR */}
              {data.slug === "ai-agent" && (
                <div className="space-y-4">
                  <div className="h-60 bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between overflow-hidden shadow-xs">
                    <div className="space-y-3 overflow-y-auto flex-1 pr-1 text-xs">
                      <div className="text-center text-[10px] text-slate-500 bg-slate-50 border border-slate-200 py-1 rounded-lg max-w-xs mx-auto">
                        🤖 AI Session initialized with Property Inventory
                      </div>
                      {chatMessages.length === 0 && (
                        <p className="text-slate-400 text-center py-8">
                          No messages. Type a question below (e.g.
                          &apos;Grandview Palms price&apos; or &apos;schedule a
                          visit&apos;).
                        </p>
                      )}
                      {chatMessages.map((msg, i) => (
                        <div
                          key={i}
                          className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`rounded-2xl px-3.5 py-2 max-w-[85%] leading-relaxed ${
                              msg.sender === "user"
                                ? "bg-slate-900 text-white rounded-tr-sm"
                                : "bg-[#d9fdd3] border border-[#c3f0bb] text-slate-900 rounded-tl-sm"
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      ))}
                      {isTyping && (
                        <div className="flex justify-start">
                          <div className="bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-500 italic">
                            AI is querying inventory...
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <form
                    onSubmit={handleAISimulatorSubmit}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder="Type 'What is the price of 3 BHK?'"
                      className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 shadow-2xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center shadow-xs"
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}

              {/* 2. RAG KNOWLEDGE BASE SIMULATOR */}
              {data.slug === "knowledge-base" && (
                <div className="space-y-4">
                  <form onSubmit={handleVectorSearch} className="flex gap-2">
                    <input
                      type="text"
                      value={vectorQuery}
                      onChange={(e) => setVectorQuery(e.target.value)}
                      placeholder="Search vector database (e.g. 'pricing details')"
                      className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 shadow-2xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl flex items-center shadow-xs"
                    >
                      Query
                    </button>
                  </form>

                  <div className="bg-white border border-slate-200 rounded-2xl p-4 min-h-48 text-xs space-y-3 font-mono shadow-xs">
                    <p className="text-slate-500 border-b border-slate-200 pb-2 flex justify-between uppercase text-[10px] font-bold">
                      <span>Vector Matches</span>
                      <span>Cosine Distance</span>
                    </p>
                    {vectorMatches.length === 0 ? (
                      <p className="text-slate-400 italic text-center py-10">
                        Submit a query above to calculate cosine distances
                        inside vector dimensions.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {vectorMatches.map((match, i) => (
                          <div
                            key={i}
                            className="flex justify-between items-start gap-4 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-left"
                          >
                            <span className="text-slate-800 leading-relaxed flex-1 font-sans text-xs">
                              {match.text}
                            </span>
                            <span className="text-sky-700 font-bold shrink-0">
                              {match.score.toFixed(3)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 3. SMART LEAD ROUTING SIMULATOR */}
              {data.slug === "lead-routing" && (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 text-xs space-y-4 shadow-xs">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                      <span className="font-bold text-slate-500 uppercase text-[10px]">
                        Routing Orchestrator
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          routingState === "ai"
                            ? "bg-sky-100 text-sky-800 border border-sky-200"
                            : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        }`}
                      >
                        {routingState === "ai"
                          ? "🤖 Active AI Autoresponder"
                          : "👤 Human Takeover Override"}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div className="h-7 w-7 rounded-full bg-slate-200 flex items-center justify-center font-bold text-xs shrink-0 text-slate-700">
                          L
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-xs">
                            Incoming Lead: Rajesh Gupta (+91 98765-XXXXX)
                          </p>
                          <p className="text-slate-500 text-xs mt-0.5">
                            Looking at: Grandview Palms • Budget: $380k •
                            Location: Bangalore
                          </p>
                        </div>
                      </div>

                      {routingState === "ai" ? (
                        <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-slate-800 space-y-1">
                          <p className="font-bold text-sky-700 uppercase text-[10px]">
                            AI Pipeline Log
                          </p>
                          <p className="italic text-xs">
                            &quot;Hi Rajesh! Yes, Grandview Palms has 3 BHK
                            available starting from $380,000...&quot;
                          </p>
                        </div>
                      ) : (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-slate-800 space-y-2">
                          <p className="font-bold text-emerald-700 uppercase text-[10px]">
                            Manual Broker Console Log
                          </p>
                          <p className="italic text-xs text-slate-600">
                            &quot;Broker Arjun has joined the chat. AI response
                            deactivated.&quot;
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-center gap-3">
                    <button
                      onClick={() => setRoutingState("ai")}
                      className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
                        routingState === "ai"
                          ? "bg-white border-slate-300 text-slate-900 shadow-xs"
                          : "border-slate-200 text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Reset to AI Auto
                    </button>
                    <button
                      onClick={() => setRoutingState("takeover")}
                      className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
                        routingState === "takeover"
                          ? "bg-emerald-600 border-emerald-600 text-white shadow-xs"
                          : "bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      Trigger Human Takeover
                    </button>
                  </div>
                </div>
              )}

              {/* 4. GOOGLE SHEETS SYNC SIMULATOR */}
              {data.slug === "sheets-sync" && (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden text-xs shadow-xs">
                    <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-600 text-[10px] uppercase">
                        leads_google_sheet.csv
                      </span>
                      <button
                        onClick={simulateRowAddition}
                        className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 text-slate-700 shadow-2xs"
                      >
                        <Table className="h-3 w-3 text-sky-600" />
                        Simulate Append Row
                      </button>
                    </div>
                    <div className="p-2 overflow-x-auto">
                      <table className="w-full text-left font-mono text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 text-[10px]">
                            <th className="pb-2 pl-2">Name</th>
                            <th className="pb-2">Phone</th>
                            <th className="pb-2 pr-2">Sync Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sheetsRows.map((row, idx) => (
                            <tr
                              key={idx}
                              className="border-b border-slate-100 hover:bg-slate-50"
                            >
                              <td className="py-2 pl-2 text-slate-900 font-semibold font-sans">
                                {row.name}
                              </td>
                              <td className="py-2 text-slate-600">
                                {row.phone}
                              </td>
                              <td className="py-2 pr-2">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    row.status.includes("✓") ||
                                    row.status === "Synced"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : "bg-amber-50 text-amber-700 border border-amber-200 animate-pulse"
                                  }`}
                                >
                                  {row.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. CRM SYNC SIMULATOR */}
              {data.slug === "crm-sync" && (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 text-xs space-y-4 shadow-xs">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                      <span className="font-bold text-slate-600 text-[10px] uppercase">
                        Sync Live Event Streams
                      </span>
                      <button
                        onClick={() => {
                          const newEvent = {
                            time: new Date().toTimeString().split(" ")[0],
                            event:
                              "WhatsApp message mapped to Lead Record in Salesforce",
                            status: "Success",
                          };
                          setCrmLogs((prev) => [newEvent, ...prev]);
                        }}
                        className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 rounded-lg shadow-2xs"
                      >
                        Simulate Lead Event
                      </button>
                    </div>

                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {crmLogs.map((log, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center gap-4 bg-slate-50 p-2.5 border border-slate-200 rounded-xl"
                        >
                          <div className="flex gap-2 items-center">
                            <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="font-mono text-slate-500 text-[10px]">
                              {log.time}
                            </span>
                            <span className="text-slate-800 text-xs font-medium">
                              {log.event}
                            </span>
                          </div>
                          <span className="text-emerald-700 font-bold font-mono text-[10px] bg-emerald-50 px-2 py-0.5 border border-emerald-200 rounded-md">
                            {log.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 6. DEVELOPER API & WEBHOOKS SIMULATOR */}
              {data.slug === "developer-api" && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setApiLang("curl")}
                        className={`px-3 py-1 text-xs font-mono rounded-lg ${
                          apiLang === "curl"
                            ? "bg-slate-900 text-white"
                            : "bg-white border border-slate-200 text-slate-600"
                        }`}
                      >
                        cURL
                      </button>
                      <button
                        onClick={() => setApiLang("js")}
                        className={`px-3 py-1 text-xs font-mono rounded-lg ${
                          apiLang === "js"
                            ? "bg-slate-900 text-white"
                            : "bg-white border border-slate-200 text-slate-600"
                        }`}
                      >
                        Node.js
                      </button>
                      <button
                        onClick={() => setApiLang("python")}
                        className={`px-3 py-1 text-xs font-mono rounded-lg ${
                          apiLang === "python"
                            ? "bg-slate-900 text-white"
                            : "bg-white border border-slate-200 text-slate-600"
                        }`}
                      >
                        Python
                      </button>
                    </div>

                    <button
                      onClick={simulateApiCall}
                      className="px-3 py-1 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs"
                    >
                      <Play className="h-3 w-3" />
                      Send Request
                    </button>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 font-mono text-xs space-y-4 shadow-sm">
                    <div className="text-slate-300 whitespace-pre overflow-x-auto text-left leading-relaxed">
                      {apiLang === "curl" &&
                        `curl -X POST "https://api.Heirview.com/v1/messages" \\
  -H "Authorization: Bearer aw_live_key_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "+15550248849",
    "template": "lead_welcome_v2",
    "params": { "name": "Sarah Connor" }
  }'`}
                      {apiLang === "js" &&
                        `fetch("https://api.Heirview.com/v1/messages", {
  method: "POST",
  headers: {
    "Authorization": "Bearer aw_live_key_...",
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    to: "+15550248849",
    template: "lead_welcome_v2",
    params: { name: "Sarah Connor" }
  })
})
.then(res => res.json())
.then(data => console.log(data));`}
                      {apiLang === "python" &&
                        `import requests

url = "https://api.Heirview.com/v1/messages"
headers = {
    "Authorization": "Bearer aw_live_key_...",
    "Content-Type": "application/json"
}
payload = {
    "to": "+15550248849",
    "template": "lead_welcome_v2",
    "params": { "name": "Sarah Connor" }
}

response = requests.post(url, json=payload, headers=headers)
print(response.json())`}
                    </div>

                    <div className="border-t border-slate-800 pt-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                        <Terminal className="h-3 w-3 text-sky-400" />
                        API Response Payload Console
                      </p>
                      <pre className="text-emerald-400 whitespace-pre overflow-x-auto text-xs leading-relaxed text-left min-h-20 bg-slate-950 p-3 rounded-xl border border-slate-800">
                        {apiResponse ||
                          "Click 'Send Request' to trigger a mock API post request."}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Deep-Dive Capabilities Grid */}
      <section className="py-20 border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-left space-y-3 max-w-2xl mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
              Core Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Engineered for High-Converting Lead Operations
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every detail is optimized to ensure maximum reply accuracy, high
              deliverability rates, and seamless broker oversight.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.detailedFeatures.map((feat, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 hover:border-slate-300 p-6 rounded-2xl transition-all shadow-xs hover:shadow-md space-y-2.5"
              >
                <div className="h-8 w-8 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-700 font-bold text-xs">
                  {idx + 1}
                </div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  {feat.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {feat.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: Core Engine Workflow / Setup Guide */}
      <section className="py-20 border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center space-y-3 max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
              Setup Pipeline
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Get Up and Running in 3 Steps
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Deploy this {data.title.toLowerCase()} flow without complex script
              writing or engineering overhead.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {data.steps.map((step, idx) => (
              <div
                key={idx}
                className="relative space-y-3 text-center md:text-left bg-slate-50 border border-slate-200 p-6 rounded-2xl shadow-xs"
              >
                <div className="flex flex-col md:flex-row items-center gap-3">
                  <div className="h-8 w-8 rounded-xl bg-sky-600 text-white font-mono font-bold text-xs flex items-center justify-center">
                    0{idx + 1}
                  </div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    {step.title}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: Detailed Use Case / Case Study */}
      <section className="py-20 border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-12 shadow-md">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Stat block */}
              <div className="lg:col-span-4 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-100">
                  Featured Case Study
                </span>
                <p className="text-3xl font-bold text-slate-900 font-mono leading-none tracking-tight pt-2">
                  {data.caseStudy.metric}
                </p>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1.5">
                  Client: {data.caseStudy.client}
                </p>
              </div>

              {/* Detail block */}
              <div className="lg:col-span-8 space-y-4 border-l border-slate-200 pl-0 lg:pl-8">
                <p className="text-sm text-slate-700 leading-relaxed italic">
                  &quot;{data.caseStudy.description}&quot;
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-900 uppercase text-[10px] tracking-wide block mb-1 font-bold">
                    Business Outcome:
                  </strong>
                  {data.caseStudy.outcome}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: FAQ Accordion */}
      <section className="py-20 border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center space-y-3 max-w-2xl mx-auto mb-16">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 border border-sky-200 text-sky-600">
              <HelpCircle className="h-5 w-5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Find technical details regarding the {data.title.toLowerCase()}{" "}
              setup.
            </p>
          </div>

          <div className="space-y-3.5">
            {data.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-2xs"
              >
                <h4 className="text-sm font-bold text-slate-900 leading-relaxed">
                  {faq.q}
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: Feature CTA Panel */}
      <section className="py-24 bg-gradient-to-b from-sky-50 via-white to-slate-50 relative overflow-hidden">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 relative z-10">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 md:p-12 text-center space-y-6 shadow-lg">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Start Automating with {data.title} Today
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              Experience the power of real estate RAG databases synced
              dynamically to WhatsApp channels. Contact sales for direct setup.
            </p>
            <div className="flex flex-row justify-center gap-3 pt-2">
              <a
                href="mailto:deepakmardi22@gmail.com"
                className="px-6 py-3.5 bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md flex items-center gap-1.5"
              >
                Contact Sales
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}
