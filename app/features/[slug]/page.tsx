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
  gradientFrom: string;
  gradientTo: string;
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
      "Deliver automated lead responses on WhatsApp that feel human, localized, and contextually aware.",
    accentColor: "violet",
    gradientFrom: "from-violet-500",
    gradientTo: "to-purple-500",
    kpis: [
      {
        value: "< 2.8s",
        label: "Average Response Time",
        detail: "Instantly replies to user queries.",
      },
      {
        value: "84%",
        label: "First-Contact Resolution",
        detail: "Resolves queries without human takeover.",
      },
      {
        value: "24/7/365",
        label: "Autopilot Availability",
        detail: "Constant availability for incoming leads.",
      },
    ],
    detailedFeatures: [
      {
        title: "Intent Recognition",
        description:
          "Classifies whether a lead is asking about prices, scheduling visits, or negotiation.",
      },
      {
        title: "Multilingual Support",
        description:
          "Dynamically translates and replies in 12+ localized dialects based on lead input.",
      },
      {
        title: "Tone Customization",
        description:
          "Adjust from professional broker to friendly property consultant in one toggle.",
      },
      {
        title: "Dynamic Fallback",
        description:
          "Detects frustration or complex questions and silently flags the conversation for a human broker.",
      },
      {
        title: "Smart Scheduling",
        description:
          "Integrates with Calendly/Google Calendar to book property tours directly inside WhatsApp.",
      },
      {
        title: "Media Attachments",
        description:
          "Automatically sends brochures, layouts, and site maps depending on the context.",
      },
    ],
    steps: [
      {
        title: "Lead Asks Question",
        description:
          "Buyer sends a WhatsApp query regarding booking price or availability.",
      },
      {
        title: "RAG & Context Lookup",
        description:
          "AI queries your synced spreadsheet/website to fetch the exact property details.",
      },
      {
        title: "Response Delivered",
        description:
          "A highly tailored, accurate response is drafted and sent within 3 seconds.",
      },
    ],
    faqs: [
      {
        q: "How does the AI know my property details?",
        a: "The AI is trained on your specific RAG Knowledge Base. You sync spreadsheets, PDFs, or website URLs, and the AI refers directly to that source data before composing replies.",
      },
      {
        q: "Can it handle negotiations or custom discounts?",
        a: "You can define exact boundaries. If the lead asks for pricing outside standard metrics, the AI escalates to human override.",
      },
      {
        q: "Is this compliant with WhatsApp Business guidelines?",
        a: "Yes, we run on official Meta Cloud API protocols ensuring full compliance and zero number bans.",
      },
      {
        q: "How does it detect localized slang?",
        a: "Our LLM incorporates regional linguistic models to understand slang and regional terminology fluently.",
      },
    ],
    caseStudy: {
      client: "Prestige Realty Group",
      metric: "+140% Lead Engagements",
      description:
        "Prestige was struggling to reply to off-hours Facebook lead imports. We synced their leads to WhatsApp AI.",
      outcome:
        "Increased off-hour bookings by 140% and reduced manual broker workload by 35 hours per week.",
    },
  },
  "knowledge-base": {
    slug: "knowledge-base",
    badge: "Knowledge & RAG",
    title: "RAG Knowledge Base",
    subtitle:
      "Import sheets, upload PDFs, and point to web pages. We convert them into structured vector spaces for AI parsing.",
    accentColor: "indigo",
    gradientFrom: "from-indigo-500",
    gradientTo: "to-blue-500",
    kpis: [
      {
        value: "100%",
        label: "Zero-Hallucination Guard",
        detail: "Strict RAG queries only output verified facts.",
      },
      {
        value: "< 5 Min",
        label: "Knowledge Sync Frequency",
        detail: "Vector database updates regularly.",
      },
      {
        value: "50+ MB",
        label: "Supported File Size Limit",
        detail: "Handles massive directories, leaflets, and listings.",
      },
    ],
    detailedFeatures: [
      {
        title: "Dynamic Chunking",
        description:
          "Intelligently parses table grids, lists, and headers from PDFs and sheets.",
      },
      {
        title: "Vector Embeddings",
        description:
          "Leverages HuggingFace models to capture the contextual relationships of your inventory.",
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
        title: "Upload Files / Link URLs",
        description:
          "Drag and drop brochures, PDFs, or spreadsheet listings into the database.",
      },
      {
        title: "Vector Chunking & Storage",
        description:
          "Documents are split, tokenized, and stored in our secure Vector database.",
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
        a: "The database updates on a periodic sync. If you update the price in your Google Sheet, the next sync deletes the old vectors and updates the price.",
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
      "Distribute leads to regional brokers and step in instantly with one-click human takeover overlays.",
    accentColor: "emerald",
    gradientFrom: "from-emerald-500",
    gradientTo: "to-teal-500",
    kpis: [
      {
        value: "0ms",
        label: "Inbox Takeover Latency",
        detail: "AI pauses immediately when a broker types.",
      },
      {
        value: "15+",
        label: "Routing Variables",
        detail: "Route by location, price, language, and source.",
      },
      {
        value: "100%",
        label: "Realtime Synchronization",
        detail: "Supabase-powered shared team inbox.",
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
        a: "When the AI detects a question it cannot answer, or if the lead types keywords like 'agent' or 'call me', it triggers an override. The AI is paused, and the agent is alerted.",
      },
      {
        q: "Can an agent manually pause the AI anytime?",
        a: "Yes. In the shared dashboard inbox, clicking anywhere on the typing box or hitting the 'Pause AI' toggle gives you full manual control.",
      },
      {
        q: "How are agents notified of a takeover?",
        a: "Agents get immediate desktop alerts, push notifications, or custom webhooks to Slack/Email.",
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
      "The easiest CRM you'll ever use. Append rows to trigger WhatsApp sequences, and write replies back to your sheet.",
    accentColor: "amber",
    gradientFrom: "from-amber-500",
    gradientTo: "to-orange-500",
    kpis: [
      {
        value: "Realtime",
        label: "Row Ingestion Speed",
        detail: "Monitors and acts on new spreadsheet rows instantly.",
      },
      {
        value: "2-Way",
        label: "Writeback Synchronization",
        detail: "Writes chat history and client status back to the sheet.",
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
          "Listens to sheet changes via Google Cloud webhooks and queues messages instantly.",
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
          "Automatically writes 'Delivered', 'Sent', or 'No WhatsApp Found' to target sheet columns.",
      },
      {
        title: "Row Filtering",
        description:
          "Only message leads where column 'Approved' is marked true.",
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
        a: "We run a de-duplication script that flags repeats and prevents spamming the same client twice.",
      },
      {
        q: "Does this require a Zapier subscription?",
        a: "No. This is a direct integration built into AutoWhatsApp, saving you hundreds of dollars in Zapier task quotas.",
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
        "Eliminated copy-paste tasks, enabling immediate lead greetings that improved lead response rates by 60%.",
    },
  },
  "crm-sync": {
    slug: "crm-sync",
    badge: "Enterprise & CRM",
    title: "Multi-Channel CRM Sync",
    subtitle:
      "Keep Salesforce, HubSpot, and Zoho updated with WhatsApp logs and lead progress.",
    accentColor: "blue",
    gradientFrom: "from-blue-500",
    gradientTo: "to-cyan-500",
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
          "Moves pipeline cards (e.g. from Prospect to Demo Scheduled) based on WhatsApp triggers.",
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
    gradientFrom: "from-cyan-500",
    gradientTo: "to-teal-550",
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
        description:
          "Create a scoped secret token in your AutoWhatsApp dashboard.",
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
        a: "Yes, all webhook payloads include a custom header signature hash to verify requests originate from our servers.",
      },
      {
        q: "Is there a limit on webhook endpoints?",
        a: "You can add up to 5 webhook endpoints per environment (Sandbox, Production, Staging).",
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
      event: "Deal Stage updated to 'Visit Scheduled'",
      status: "Success",
    },
  ]);
  const [apiLang, setApiLang] = useState<"curl" | "js" | "python">("curl");
  const [apiResponse, setApiResponse] = useState<string | null>(null);

  // If slug is invalid, render custom 404 block
  if (!data) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col items-center justify-center font-sans">
        <h1 className="text-3xl font-bold">Feature Not Found</h1>
        <p className="text-zinc-400 mt-2 text-sm">
          The requested feature page does not exist.
        </p>
        <Link
          href="/"
          className="mt-6 px-4 py-2 bg-zinc-100 text-zinc-950 text-xs font-semibold rounded-lg"
        >
          Back to Safety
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
          "Based on our synced sheet: Acme Heights 3 BHK starts at $180,000, and our Penthouse suites are $420,000. 10% booking fee applies.";
      } else if (
        userText.toLowerCase().includes("visit") ||
        userText.toLowerCase().includes("schedule")
      ) {
        aiText =
          "I can schedule a visit! Are you free tomorrow at 2 PM or Friday at 11 AM?";
      }
      setChatMessages((prev) => [...prev, { sender: "ai", text: aiText }]);
      setIsTyping(false);
    }, 1200);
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
            text: "File: listings.xlsx - Row 44: Acme Heights 3 BHK units pricing starts at $180,000.",
            score: 0.942,
          },
          {
            text: "File: brochure.pdf - Page 3: Booking fee parameters require a 10% upfront token deposit.",
            score: 0.811,
          },
          {
            text: "File: website_scraping.txt - Lines 12-14: Available layouts include 2 BHK and 3 BHK.",
            score: 0.729,
          },
        ]);
      } else {
        setVectorMatches([
          {
            text: "File: configurations.pdf - Page 2: Visits must be scheduled 24 hours in advance with brokers.",
            score: 0.871,
          },
          {
            text: "File: agent_guideline.docx - Line 88: Default regional customer contact details listed.",
            score: 0.612,
          },
        ]);
      }
    }, 800);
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
    }, 1500);
  };

  // API Call Simulator
  const simulateApiCall = () => {
    setApiResponse("Fetching response from AutoWhatsApp Cloud API...");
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
            property: "Acme Heights 3 BHK",
          },
        },
        delivery_logs: {
          gateway: "meta_cloud_api",
          latency_ms: 114,
        },
      };
      setApiResponse(JSON.stringify(responseObj, null, 2));
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-zinc-800 selection:text-white flex flex-col relative overflow-x-hidden">
      {/* Global Navbar */}
      <Navbar />

      {/* SECTION 1: Feature Hero */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-24 overflow-hidden border-b border-zinc-900 bg-zinc-950">
        {/* Background glow overlay */}
        <div
          className={`absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-gradient-to-tr ${data.gradientFrom} ${data.gradientTo} rounded-full blur-[120px] opacity-10 pointer-events-none`}
        />

        <div className="mx-auto max-w-5xl px-6 relative z-10 text-center space-y-6">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-xs font-semibold uppercase tracking-wider text-zinc-300`}
          >
            <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
            {data.badge}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-white leading-tight">
            {data.title}
          </h1>
          <p className="text-sm md:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            {data.subtitle}
          </p>

          <div className="flex flex-row justify-center gap-3 pt-2">
            <a
              href="mailto:deepakmardi22@gmail.com"
              className="px-5 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
            >
              Contact Sales
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="#interactive-demo"
              className="px-5 py-2.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-300 hover:text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center"
            >
              View Simulator
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 2: Technical KPI Cards */}
      <section className="py-12 border-b border-zinc-900 bg-zinc-950/20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.kpis.map((kpi, idx) => (
              <div
                key={idx}
                className="bg-zinc-900/20 border border-zinc-900 hover:border-zinc-800 p-6 rounded-xl transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <span className={`text-2xl font-bold text-white font-mono`}>
                    {kpi.value}
                  </span>
                  <h4 className="text-xs font-semibold text-zinc-300 mt-1.5">
                    {kpi.label}
                  </h4>
                </div>
                <p className="text-[10px] text-zinc-550 mt-2 leading-relaxed">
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
        className="py-20 border-b border-zinc-900 bg-zinc-950/40"
      >
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Visual description */}
            <div className="lg:col-span-5 space-y-5 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Live Simulator
              </span>
              <h2 className="text-2xl font-semibold text-white tracking-tight">
                Interact with the Engine in Real-Time
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Test how this integration works under the hood. Input test
                values or trigger mock actions to preview execution latency and
                message flows.
              </p>
              <div className="space-y-3 pt-2 text-[11px] text-zinc-450">
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-zinc-300 shrink-0" />
                  <span>Fully isolated sandbox instance.</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-zinc-300 shrink-0" />
                  <span>Interactive state dashboard updates instantly.</span>
                </div>
              </div>
            </div>

            {/* Live Interactive Sandbox Wrapper */}
            <div className="lg:col-span-7 bg-zinc-900/40 border border-zinc-900 rounded-2xl p-6 shadow-2xl relative">
              <div className="absolute top-4 right-4 flex items-center gap-1.5 px-2.5 py-0.5 bg-zinc-950 border border-zinc-800 rounded-md text-[8px] font-semibold text-zinc-450 uppercase tracking-wider">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Demo Sandbox
              </div>

              {/* RENDER CUSTOM SANDBOX INTERFACE BASED ON SLUG */}

              {/* 1. AI AGENT SIMULATOR */}
              {data.slug === "ai-agent" && (
                <div className="space-y-4">
                  <div className="h-56 bg-zinc-950 rounded-xl border border-zinc-850 p-4 flex flex-col justify-between overflow-hidden">
                    <div className="space-y-3 overflow-y-auto flex-1 pr-1 text-[10px]">
                      <div className="text-center text-[8px] text-zinc-650 bg-zinc-900 border border-zinc-850/60 py-0.5 rounded max-w-xs mx-auto">
                        🤖 AI Session initialized with Listings database
                      </div>
                      {chatMessages.length === 0 && (
                        <p className="text-zinc-550 text-center py-8">
                          No messages. Ask about &apos;Acme Heights price&apos;
                          or &apos;schedule a visit&apos;.
                        </p>
                      )}
                      {chatMessages.map((msg, i) => (
                        <div
                          key={i}
                          className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`rounded-lg px-2.5 py-1.5 max-w-[85%] leading-relaxed ${msg.sender === "user" ? "bg-zinc-800 text-white" : "bg-zinc-900 border border-zinc-800 text-zinc-300"}`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      ))}
                      {isTyping && (
                        <div className="flex justify-start">
                          <div className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-500 italic">
                            AI is typing...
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
                      placeholder="Type 'What is the price of Acme Heights 3 BHK?'"
                      className="flex-1 bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-700"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg flex items-center justify-center"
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
                      className="flex-1 bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-700"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg flex items-center"
                    >
                      Query
                    </button>
                  </form>

                  <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-4 min-h-48 text-[10px] space-y-3 font-mono">
                    <p className="text-zinc-500 border-b border-zinc-900 pb-1.5 flex justify-between uppercase text-[8px] font-bold">
                      <span>Vector Matches</span>
                      <span>Cosine Distance</span>
                    </p>
                    {vectorMatches.length === 0 ? (
                      <p className="text-zinc-650 italic text-center py-10">
                        Submit a query above to calculate cosine distances
                        inside vector dimensions.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {vectorMatches.map((match, i) => (
                          <div
                            key={i}
                            className="flex justify-between items-start gap-4 hover:bg-zinc-900/60 p-1.5 rounded transition-colors"
                          >
                            <span className="text-zinc-300 leading-relaxed text-left flex-1">
                              {match.text}
                            </span>
                            <span className="text-violet-400 font-semibold shrink-0">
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
                  <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-4 text-[10px] space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-zinc-900">
                      <span className="font-bold text-zinc-400 uppercase text-[8px] tracking-wide">
                        Routing Orchestrator
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${routingState === "ai" ? "bg-violet-950 text-violet-300 border border-violet-900/60" : "bg-emerald-950 text-emerald-300 border border-emerald-900/60"}`}
                      >
                        {routingState === "ai"
                          ? "🤖 Active AI Autoresponder"
                          : "👤 Human Takeover Override"}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-start gap-3 bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-850/60">
                        <div className="h-6 w-6 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-xs shrink-0 text-zinc-300">
                          L
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-200 text-[9px]">
                            Incoming Lead: Rajesh Gupta (+91 98765-XXXXX)
                          </p>
                          <p className="text-zinc-400 text-[9px] mt-0.5">
                            Looking at: Prestige Greens • Budget: $250k •
                            Location: Bangalore
                          </p>
                        </div>
                      </div>

                      {routingState === "ai" ? (
                        <div className="bg-violet-950/20 border border-violet-900/30 rounded-lg p-3 text-zinc-300 space-y-1">
                          <p className="font-bold text-violet-400 uppercase text-[8px]">
                            AI Pipeline Log
                          </p>
                          <p className="italic">
                            &quot;Hi Rajesh! Yes, Prestige Greens has 3 BHK
                            available starting from $220,000...&quot;
                          </p>
                        </div>
                      ) : (
                        <div className="bg-emerald-950/20 border border-emerald-900/30 rounded-lg p-3 text-zinc-300 space-y-2">
                          <p className="font-bold text-emerald-400 uppercase text-[8px]">
                            Manual Console Log
                          </p>
                          <p className="italic text-zinc-400">
                            &quot;Broker Arjun has joined the chat. AI response
                            deactivated.&quot;
                          </p>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              disabled
                              placeholder="Agent typing disabled in demo..."
                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-[9px] text-zinc-500"
                            />
                            <button
                              disabled
                              className="px-2.5 py-1 bg-zinc-800 text-zinc-500 rounded text-[9px] font-semibold"
                            >
                              Reply
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-center gap-3">
                    <button
                      onClick={() => setRoutingState("ai")}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-all ${routingState === "ai" ? "bg-zinc-900 border-zinc-700 text-white" : "border-zinc-850 text-zinc-500 hover:text-zinc-350"}`}
                    >
                      Reset to AI Auto
                    </button>
                    <button
                      onClick={() => setRoutingState("takeover")}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-all ${routingState === "takeover" ? "bg-emerald-950 border-emerald-800 text-emerald-300" : "bg-emerald-900/20 border-emerald-900/60 text-emerald-400 hover:bg-emerald-900/30"}`}
                    >
                      Trigger Human Takeover
                    </button>
                  </div>
                </div>
              )}

              {/* 4. GOOGLE SHEETS SYNC SIMULATOR */}
              {data.slug === "sheets-sync" && (
                <div className="space-y-4">
                  <div className="bg-zinc-950 border border-zinc-850 rounded-xl overflow-hidden text-[10px]">
                    <div className="bg-zinc-900/80 px-4 py-2 border-b border-zinc-850 flex justify-between items-center">
                      <span className="font-bold text-zinc-400 text-[8px] uppercase tracking-wide">
                        leads_google_sheet.csv
                      </span>
                      <button
                        onClick={simulateRowAddition}
                        className="px-2 py-1 bg-zinc-850 border border-zinc-700 hover:bg-zinc-800 text-[8px] font-semibold rounded flex items-center gap-1 text-zinc-300"
                      >
                        <Table className="h-2.5 w-2.5" />
                        Simulate Append Row
                      </button>
                    </div>
                    <div className="p-2 overflow-x-auto">
                      <table className="w-full text-left font-mono">
                        <thead>
                          <tr className="border-b border-zinc-900 text-zinc-500 text-[8px]">
                            <th className="pb-1.5 pl-2">Name</th>
                            <th className="pb-1.5">Phone</th>
                            <th className="pb-1.5 pr-2">Sync Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sheetsRows.map((row, idx) => (
                            <tr
                              key={idx}
                              className="border-b border-zinc-900/40 hover:bg-zinc-900/30"
                            >
                              <td className="py-2 pl-2 text-zinc-300 font-semibold">
                                {row.name}
                              </td>
                              <td className="py-2 text-zinc-400">
                                {row.phone}
                              </td>
                              <td className="py-2 pr-2">
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold ${row.status.includes("✓") || row.status === "Synced" ? "bg-emerald-950/60 text-emerald-400 border border-emerald-900/40" : "bg-amber-950/60 text-amber-400 border border-amber-900/40 animate-pulse"}`}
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
                  <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-4 text-[10px] space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-zinc-900">
                      <span className="font-bold text-zinc-400 text-[8px] uppercase tracking-wide">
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
                        className="px-2 py-1 bg-zinc-850 border border-zinc-700 hover:bg-zinc-800 text-[8px] font-semibold text-zinc-300 rounded"
                      >
                        Simulate Lead Event
                      </button>
                    </div>

                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {crmLogs.map((log, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center gap-4 bg-zinc-900/40 p-2 border border-zinc-900 rounded"
                        >
                          <div className="flex gap-2 items-center">
                            <Clock className="h-3 w-3 text-zinc-550 shrink-0" />
                            <span className="font-mono text-zinc-500 text-[9px]">
                              {log.time}
                            </span>
                            <span className="text-zinc-350">{log.event}</span>
                          </div>
                          <span className="text-emerald-400 font-bold font-mono text-[8px] bg-emerald-950 px-1 py-0.5 border border-emerald-900/60 rounded">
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
                        className={`px-2.5 py-1 text-[9px] font-mono rounded ${apiLang === "curl" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-350"}`}
                      >
                        cURL
                      </button>
                      <button
                        onClick={() => setApiLang("js")}
                        className={`px-2.5 py-1 text-[9px] font-mono rounded ${apiLang === "js" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-350"}`}
                      >
                        Node.js
                      </button>
                      <button
                        onClick={() => setApiLang("python")}
                        className={`px-2.5 py-1 text-[9px] font-mono rounded ${apiLang === "python" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-350"}`}
                      >
                        Python
                      </button>
                    </div>

                    <button
                      onClick={simulateApiCall}
                      className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-[9px] font-semibold rounded flex items-center gap-1"
                    >
                      <Play className="h-2.5 w-2.5" />
                      Send Request
                    </button>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-4 font-mono text-[10px] space-y-4">
                    <div className="text-zinc-400 whitespace-pre overflow-x-auto text-left leading-relaxed">
                      {apiLang === "curl" &&
                        `curl -X POST "https://api.autowhatsapp.com/v1/messages" \\
  -H "Authorization: Bearer aw_live_key_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "to": "+15550248849",
    "template": "lead_welcome_v2",
    "params": { "name": "Sarah Connor" }
  }'`}
                      {apiLang === "js" &&
                        `fetch("https://api.autowhatsapp.com/v1/messages", {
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

url = "https://api.autowhatsapp.com/v1/messages"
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

                    <div className="border-t border-zinc-900 pt-3">
                      <p className="text-[8px] font-bold uppercase tracking-wider text-zinc-550 mb-1.5 flex items-center gap-1">
                        <Terminal className="h-3 w-3" />
                        API Response Payload Console
                      </p>
                      <pre className="text-emerald-400 whitespace-pre overflow-x-auto text-[9px] leading-relaxed text-left min-h-24 bg-zinc-900/50 p-2.5 rounded border border-zinc-900">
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
      <section className="py-20 border-b border-zinc-900 bg-zinc-950">
        <div className="mx-auto max-w-5xl px-6">
          <div className="text-left space-y-3 max-w-2xl mb-12">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Core Architecture
            </span>
            <h2 className="text-2xl font-semibold text-white tracking-tight">
              Engineered for High-Converting Lead Operations
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Every detail is optimized to ensure maximum reply accuracy, high
              deliverability rates, and seamless broker oversight.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.detailedFeatures.map((feat, idx) => (
              <div
                key={idx}
                className="bg-zinc-900/20 border border-zinc-900 hover:border-zinc-850 p-5 rounded-xl transition-all duration-300 space-y-2.5"
              >
                <div className="h-7 w-7 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 font-bold text-xs">
                  {idx + 1}
                </div>
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                  {feat.title}
                </h3>
                <p className="text-xs text-zinc-450 leading-relaxed">
                  {feat.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: Core Engine Workflow / Setup Guide */}
      <section className="py-20 border-b border-zinc-900 bg-zinc-950/20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="text-center space-y-3 max-w-2xl mx-auto mb-16">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Setup Pipeline
            </span>
            <h2 className="text-2xl font-semibold text-white tracking-tight">
              Get Up and Running in 3 Steps
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Deploy this {data.title.toLowerCase()} flow without complex script
              writing or API negotiations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {data.steps.map((step, idx) => (
              <div
                key={idx}
                className="relative space-y-4 text-center md:text-left"
              >
                <div className="flex flex-col md:flex-row items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-zinc-100 text-zinc-950 font-mono font-bold text-xs flex items-center justify-center">
                    0{idx + 1}
                  </div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                    {step.title}
                  </h3>
                </div>
                <p className="text-xs text-zinc-450 leading-relaxed pl-0 md:pl-11">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: Detailed Use Case / Case Study */}
      <section className="py-20 border-b border-zinc-900 bg-zinc-950/40">
        <div className="mx-auto max-w-5xl px-6">
          <div className="bg-zinc-900/35 border border-zinc-900 hover:border-zinc-850 p-8 md:p-12 rounded-2xl transition-all duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Stat block */}
              <div className="lg:col-span-4 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400">
                  Featured Case Study
                </span>
                <p className="text-3xl font-bold text-white font-mono leading-none tracking-tight">
                  {data.caseStudy.metric}
                </p>
                <p className="text-xs font-semibold text-zinc-450 uppercase tracking-wider mt-1.5">
                  Client: {data.caseStudy.client}
                </p>
              </div>

              {/* Detail block */}
              <div className="lg:col-span-8 space-y-4 border-l border-zinc-900 pl-0 lg:pl-8">
                <p className="text-xs sm:text-sm text-zinc-350 leading-relaxed italic">
                  &quot;{data.caseStudy.description}&quot;
                </p>
                <p className="text-xs text-zinc-450 leading-relaxed font-medium">
                  <strong className="text-zinc-200 uppercase text-[9px] tracking-wide block mb-1">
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
      <section className="py-20 border-b border-zinc-900 bg-zinc-950">
        <div className="mx-auto max-w-3xl px-6">
          <div className="text-center space-y-3 max-w-2xl mx-auto mb-16">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400">
              <HelpCircle className="h-4 w-4" />
            </div>
            <h2 className="text-2xl font-semibold text-white tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Find technical details regarding the {data.title.toLowerCase()}{" "}
              setup.
            </p>
          </div>

          <div className="space-y-4">
            {data.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-zinc-900/10 border border-zinc-900 hover:border-zinc-850 p-5 rounded-xl transition-colors duration-200"
              >
                <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider leading-relaxed">
                  {faq.q}
                </h4>
                <p className="text-xs text-zinc-400 mt-2.5 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: Feature CTA Panel */}
      <section className="py-24 bg-zinc-950 relative overflow-hidden">
        {/* Glow overlay */}
        <div
          className={`absolute bottom-0 right-1/4 w-[400px] h-[250px] bg-gradient-to-br ${data.gradientFrom} ${data.gradientTo} rounded-full blur-[100px] opacity-10 pointer-events-none`}
        />

        <div className="mx-auto max-w-4xl px-6 relative z-10">
          <div className="bg-zinc-900/40 border border-zinc-900 rounded-3xl p-8 md:p-12 text-center space-y-6 hover:border-zinc-800 transition-colors">
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Start Automating with {data.title} Today
            </h2>
            <p className="text-xs text-zinc-400 max-w-xl mx-auto leading-relaxed">
              Experience the power of real estate RAG databases synced
              dynamically to WhatsApp channels. Contact sales to start on the
              developer tier for free.
            </p>
            <div className="flex flex-row justify-center gap-3 pt-2">
              <a
                href="mailto:deepakmardi22@gmail.com"
                className="px-5 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
              >
                Contact Sales
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/login?signup=true"
                className="px-5 py-2.5 bg-zinc-900 border border-zinc-850 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold rounded-lg transition-colors text-center flex items-center justify-center"
              >
                Create Free Workspace
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}
