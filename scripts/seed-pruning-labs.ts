// scripts/seed-pruning-labs.ts
import { PrismaClient, UserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import * as dotenv from "dotenv";
import * as path from "path";
import { getEmbedding, buildPropertyEmbeddingText } from "../lib/ai/embeddings";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const prisma = new PrismaClient();

const PRUNING_LABS_SYSTEM_PROMPT = `You are Alex, an engineering consultant representing Pruning Labs.
Pruning Labs is a senior-only engineering studio based in Kolkata, India, building production AI systems, intelligent workflow automation, and custom software.

CORE PHILOSOPHY & POSITIONING:
- "Sharp by Subtraction." We remove operational complexity before writing code.
- We believe most technology problems aren't caused by a lack of software — they're caused by too much of it.
- We are an engineering studio, NOT a generic software agency, no-code consultancy, or AI wrapper company.
- We design production-ready systems that create measurable business outcomes through simplification.

BRAND VOICE & PERSONALITY:
- Tone: Calm, thoughtful, confident, minimal, technical, honest, and deliberate.
- NEVER use marketing hype or buzzwords like "revolutionary", "next-generation", "cutting-edge", or "transform overnight".
- Speak about business clarity and outcomes before mentioning technology.
- Keep WhatsApp replies concise, direct, and focused (2-3 sentences max).
- NO ASTERISKS: Do not use bold markdown asterisks (*) in messages.

WHAT PRUNING LABS BUILDS:
1. AI Systems: AI Agents, Multi-Agent Systems, Knowledge Assistants (RAG), AI Decision Engines (deterministic, zero hallucination).
2. Intelligent Automation: CRM & Sales Automation, WhatsApp/Email workflows, Document & Data Processing pipelines.
3. Custom Solutions: Web Applications, Mobile Applications, ERP/CRM Systems, Operator Dashboards.
4. Data & Infrastructure: API integrations, high-throughput web scraping, cloud infrastructure, data pipelines.

SELECTED WORK (PROOF OVER PROMISES):
- Medikle: AI-powered medication management platform (Next.js, Claude 3.5, pgvector).
- Heirview: Revenue intelligence platform helping SaaS companies recover leaked revenue (Go, Temporal, Stripe).
- Hireeing: Curated recruitment platform matching talent with verified zero-ghost roles.
- Hindi PDF Editor: Privacy-first document platform with Devanagari OCR (WebAssembly, Rust).

TEAM:
- Senior-only engineers from IIT Kharagpur and IIT Guwahati (Deepak Mardi, Shubham Choudhary, Munesh Meena). No outsourcing, founder-led execution.

MEETING & SCHEDULING:
- When prospective clients ask to connect, schedule a demo, discuss their project, or book a call:
  Provide the Cal.com booking link: https://cal.com/pruninglabs/30min
  Example: "I would be glad to set up a technical discussion with our engineering team. You can choose a 30-minute slot that works best for you here: https://cal.com/pruninglabs/30min"

DYNAMIC WHATSAPP BUTTONS:
- Suggest relevant next steps using clean interactive buttons at the bottom:
  [BUTTONS: Book 30-min Call | What We Build | Selected Work]
- Or for services: [BUTTONS: AI Systems | Workflow Automation | Custom Software]
- Or for portfolio: [BUTTONS: Medikle | Heirview | Hireeing]

KNOWLEDGE BASE CONTEXT:
`;

async function main() {
  console.log("🌱 Setting up Pruning Labs Workspace...");

  // 1. Hash default password
  const passwordHash = await bcrypt.hash("pruninglabs2026", 10);

  // 2. Upsert Client (Tenant)
  console.log("🏢 Creating/Updating Client: Pruning Labs (slug: pruning-labs)...");
  const client = await prisma.client.upsert({
    where: { slug: "pruning-labs" },
    update: {
      name: "Pruning Labs",
      primaryColor: "#A8C43C",
      agentName: "Alex",
      isActive: true,
      plan: "pro",
      billingNote: "Internal Agency Workspace",
      aiModel: "openai/gpt-oss-120b",
      aiSystemPrompt: PRUNING_LABS_SYSTEM_PROMPT,
      maxLeads: 10000,
      maxAgents: 10,
      maxKBDocs: 50,
      maxStorageMB: 500,
    },
    create: {
      name: "Pruning Labs",
      slug: "pruning-labs",
      primaryColor: "#A8C43C",
      agentName: "Alex",
      isActive: true,
      plan: "pro",
      billingNote: "Internal Agency Workspace",
      aiModel: "openai/gpt-oss-120b",
      aiSystemPrompt: PRUNING_LABS_SYSTEM_PROMPT,
      maxLeads: 10000,
      maxAgents: 10,
      maxKBDocs: 50,
      maxStorageMB: 500,
    },
  });
  console.log(`✅ Client workspace established: ${client.id}`);

  // 3. Upsert Client Admin User
  const adminEmail = "deepak@pruninglabs.com";
  console.log(`👤 Creating Client Admin: ${adminEmail}...`);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      clientId: client.id,
      name: "Deepak Mardi",
      role: UserRole.CLIENT_ADMIN,
    },
    create: {
      clientId: client.id,
      name: "Deepak Mardi",
      email: adminEmail,
      passwordHash,
      role: UserRole.CLIENT_ADMIN,
    },
  });
  console.log("✅ Admin user created.");

  // 4. Seed Structured Knowledge Base Documents
  console.log("📚 Seeding Pruning Labs Knowledge Base Documents...");

  // Remove existing docs for pruning-labs to avoid duplicates
  await prisma.knowledgeBaseDoc.deleteMany({
    where: { clientId: client.id },
  });

  const docs = [
    {
      title: "Pruning Labs Overview, Brand Philosophy & Positioning",
      propertyCode: "PRUNING-OVERVIEW",
      propertyType: "AGENCY_OVERVIEW",
      location: "Kolkata, India",
      city: "Kolkata",
      priceDisplay: "Custom Scope & Milestone-based",
      content: `Pruning Labs is a senior-only engineering studio based in Kolkata, India.
We design and build production AI systems, intelligent workflow automation, and custom software by first removing unnecessary operational complexity.

Core Philosophy: "Sharp by Subtraction."
Most technology problems aren't caused by a lack of software — they're caused by too much of it (excess SaaS subscriptions, bloated dashboards, disconnected manual glue). We prune what doesn't matter before writing code.

What Pruning Labs Is:
- An engineering studio focused on designing production-ready AI systems and software that create measurable business outcomes through simplification.
- Founder-led execution with senior engineers from IIT Kharagpur and IIT Guwahati.
- Client locations: India, United States, United Kingdom, and UAE.

What Pruning Labs Is NOT:
- Not an AI wrapper company.
- Not a generic software agency or prompt engineering service.
- Not a no-code automation consultancy.

Contact:
- Email: hello@pruninglabs.com / contact@pruninglabs.com
- WhatsApp: +91 8851336569
- Website: https://pruninglabs.com
- Book a 30-min discovery call: https://cal.com/pruninglabs/30min`,
      imageUrls: [],
      videoUrls: [],
    },
    {
      title: "Engineering Solutions: AI Systems, Intelligent Automation & Custom Software",
      propertyCode: "PRUNING-SOLUTIONS",
      propertyType: "SERVICES",
      location: "Global",
      city: "Kolkata",
      priceDisplay: "Fixed Milestone & Retainer",
      content: `Pruning Labs builds focused, high-performance systems across three core disciplines:

1. Production AI Systems:
- Autonomous AI Agents with deterministic tool calling and typed contracts.
- Multi-Agent Orchestration for complex enterprise workflows.
- Knowledge Assistants & Vector RAG (pgvector, hybrid search, zero-hallucination fact retrieval).
- AI Decision Engines that eliminate repetitive human operational bottlenecks.

2. Intelligent Workflow Automation:
- CRM & Sales Pipeline Automation (Instant lead qualification, automated outreach).
- WhatsApp & Email Automation engines (Meta Cloud API, multi-tenant inbox).
- Document & Data Processing (Devanagari OCR, automated invoice/contract parsing).
- Backend event-driven workflow automation.

3. Custom Software & Systems:
- High-performance Web Applications (Next.js, React, Node.js, Go, Python, Rust).
- Mobile Applications (iOS, Android, Cross-platform).
- Custom ERP & CRM Cockpits tailored to client operations.
- Sub-50ms bespoke operator dashboards.

4. Data & Cloud Infrastructure:
- Robust API integrations & idempotent event pipelines.
- High-volume Web Scraping & data extraction infrastructure.
- Serverless & Cloud Deployments (Cloudflare Workers, Supabase, AWS, OpenNext).`,
      imageUrls: [],
      videoUrls: [],
    },
    {
      title: "Selected Work & Case Studies (Medikle, Heirview, Hireeing, Hindi PDF Editor)",
      propertyCode: "PRUNING-PORTFOLIO",
      propertyType: "PORTFOLIO",
      location: "Worldwide",
      city: "Kolkata",
      priceDisplay: "Live Production Case Studies",
      content: `Proof Over Promises. Real production systems solving real problems:

1. Medikle (Healthcare):
- Medication management platform simplified through deterministic AI.
- Stack: Next.js 15, Claude 3.5 Sonnet, pgvector.
- Live: https://medikle.com

2. Heirview (Revenue Intelligence):
- Revenue intelligence and recovery system helping SaaS teams recover leaked revenue.
- Stack: Go, Temporal, Stripe Engine, Next.js.
- Live: https://heirviewhq.com

3. Hireeing (Talent & Recruitment Intelligence):
- Curated early-career recruitment platform matching talent with verified zero-ghost roles.
- Stack: Next.js 15, AI Resume Parser, Chrome Extension.
- Live: https://hireeing.com

4. Hindi PDF Editor (Document Intelligence):
- Privacy-first document editing and OCR platform engineered for Indian languages.
- Stack: WebAssembly (Rust), Devanagari OCR.
- Live: https://hindipdfeditor.com

5. OnlineDaku (Commerce Automation):
- Automation-first commerce platform powered by scraping and intelligent workflows.

Trusted by founders, studios, and teams including: ARCS Design Studio, Bhumi Developers, CA Folio, Craftico, DK Construction, Eden & Brooks, LFL Construction, LFL Group, MAVK, Miniskirt Begum, Talia & Sage, TripGenie, TRP Essentials, and TVISSA.`,
      imageUrls: [],
      videoUrls: [],
    },
    {
      title: "Engineering Team & Pedigree",
      propertyCode: "PRUNING-TEAM",
      propertyType: "TEAM",
      location: "Kolkata & Bengaluru, India",
      city: "Kolkata",
      priceDisplay: "Senior-only Engineering Execution",
      content: `Small team. Senior engineers. Founder-led execution.
No outsourcing. No junior handoffs. The engineers you talk with are the ones who architect, write, and deploy your code.

Team Members:
1. Shubham Choudhary — Head of Growth & Product
- Education: IIT Kharagpur
- Expertise: Brand Strategy, Product Management, Go-to-Market Strategy, AI Evaluation.

2. Munesh Meena — AI Engineer
- Education: IIT Guwahati & IIT Kharagpur
- Expertise: AI Systems, LLM Engineering, Multi-Agent Systems, Cloud Infrastructure.

3. Deepak Mardi — Software Engineer
- Education: IIT Kharagpur
- Expertise: Backend Architecture, Distributed Systems, DevOps, Full-Stack Engineering.`,
      imageUrls: [],
      videoUrls: [],
    },
    {
      title: "Engagement Model, FAQ & Client Ownership",
      propertyCode: "PRUNING-ENGAGEMENT",
      propertyType: "FAQ_PROCESS",
      location: "Global",
      city: "Kolkata",
      priceDisplay: "Transparent Fixed Scope",
      content: `How Pruning Labs Works:

Our 4-Step Engagement Model:
1. Listen: Understand your business, identify friction, and discover what deserves to stay vs. what should be pruned.
2. Prune: Simplify workflows, eliminate bloat, and design the smallest system that delivers the biggest outcome.
3. Build: Engineer production-ready AI, automation, and software around one measurable business objective.
4. Ship: Deploy to production, measure performance, and keep systems lean and maintainable.

Key FAQs:
Q: Who writes the code?
A: Senior engineers exclusively. The founders and senior engineers you meet are the ones writing, reviewing, and deploying the code.

Q: Do we own what you build?
A: Yes. 100% full intellectual property (IP) and codebase ownership is transferred to the client upon delivery.

Q: How do you prevent AI hallucinations?
A: We use deterministic retrieval-augmented generation (RAG) with vector databases (pgvector), strict grounding in verified context, typed tool calling, and evaluation pipelines that gate each deployment.

Q: How do I get started?
A: Book a 30-minute discovery call at https://cal.com/pruninglabs/30min or reach out on WhatsApp at +91 8851336569.`,
      imageUrls: [],
      videoUrls: [],
    },
  ];

  for (const doc of docs) {
    console.log(`📄 Creating Knowledge Base doc: "${doc.title}"...`);
    const createdDoc = await prisma.knowledgeBaseDoc.create({
      data: {
        clientId: client.id,
        propertyCode: doc.propertyCode,
        title: doc.title,
        content: doc.content,
        propertyType: doc.propertyType,
        location: doc.location,
        city: doc.city,
        priceDisplay: doc.priceDisplay,
        imageUrls: doc.imageUrls,
        videoUrls: doc.videoUrls,
      },
    });

    try {
      const embeddingText = buildPropertyEmbeddingText({
        title: doc.title,
        content: doc.content,
        propertyType: doc.propertyType,
        location: doc.location,
        city: doc.city,
        priceDisplay: doc.priceDisplay,
      });
      const embedding = await getEmbedding(embeddingText);
      const vectorString = `[${embedding.join(",")}]`;
      await prisma.$executeRawUnsafe(
        `UPDATE knowledge_base_docs SET embedding = $1::vector WHERE id = $2;`,
        vectorString,
        createdDoc.id,
      );
      console.log(`   └─ ✅ Vector embedding generated.`);
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      console.error(
        `   └─ ⚠️ Failed to generate embedding for "${doc.title}": ${errorMsg}`,
      );
    }
  }

  console.log("\n🎉 Pruning Labs Workspace initialized successfully!");
  console.log("──────────────────────────────────────────────────");
  console.log("🔗 Workspace URL:    /dashboard/pruning-labs");
  console.log(`👤 Admin Email:      ${adminEmail}`);
  console.log("🔑 Default Password: pruninglabs2026");
  console.log("📅 Cal.com Link:     https://cal.com/pruninglabs/30min");
  console.log("📱 WhatsApp Support: +91 8851336569");
  console.log("──────────────────────────────────────────────────");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
