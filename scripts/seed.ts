// scripts/seed.ts
import {
  PrismaClient,
  UserRole,
  LeadStatus,
  ConversationStatus,
} from "@prisma/client";
import * as bcrypt from "bcryptjs";
import * as dotenv from "dotenv";
import * as path from "path";
import { getEmbedding } from "../lib/ai/embeddings";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // 1. Clean up database
  console.log("Cleaning up existing data...");
  await prisma.agentAssignment.deleteMany({});
  await prisma.message.deleteMany({});
  await prisma.conversation.deleteMany({});
  await prisma.lead.deleteMany({});
  await prisma.knowledgeBaseDoc.deleteMany({});
  await prisma.whatsAppConfig.deleteMany({});
  await prisma.googleSheetSync.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.client.deleteMany({});
  console.log("🗑️ Clean up complete.");

  // 2. Hash default passwords
  const adminPasswordHash = await bcrypt.hash(
    process.env.SUPER_ADMIN_PASSWORD || "changeme123",
    10,
  );
  const brokerPasswordHash = await bcrypt.hash("testpass", 10);
  const agentPasswordHash = await bcrypt.hash("testpass", 10);

  // 3. Create Super Admin
  const superAdminEmail =
    process.env.SUPER_ADMIN_EMAIL || "superadmin@broker.com";
  console.log(`👤 Creating super admin: ${superAdminEmail}...`);
  await prisma.user.create({
    data: {
      name: process.env.SUPER_ADMIN_NAME || "Super Admin",
      email: superAdminEmail,
      passwordHash: adminPasswordHash,
      role: UserRole.SUPER_ADMIN,
    },
  });
  console.log("✅ Super admin created.");

  // 4. Create Client
  console.log("🏢 Creating client: Acme Realty (slug: acme-realty)...");
  const client = await prisma.client.create({
    data: {
      name: "Acme Realty",
      slug: "acme-realty",
      primaryColor: "#2563EB",
      agentName: "Priya", // AI agent persona name
      isActive: true,
      plan: "starter",
      billingNote: "Free tier seed client",
      // Limits
      maxLeads: 50,
      maxAgents: 3,
      maxKBDocs: 10,
      maxStorageMB: 10,
    },
  });
  console.log("✅ Client created.");

  // 5. Create Client Admin and Agent
  console.log("👥 Creating client users...");
  await prisma.user.create({
    data: {
      clientId: client.id,
      name: "Rajesh Kumar",
      email: "broker@acmerealty.com",
      passwordHash: brokerPasswordHash,
      role: UserRole.CLIENT_ADMIN,
    },
  });

  await prisma.user.create({
    data: {
      clientId: client.id,
      name: "Amit Patel",
      email: "agent@acmerealty.com",
      passwordHash: agentPasswordHash,
      role: UserRole.AGENT,
    },
  });
  console.log("✅ Client users created.");

  // 6. Create WhatsApp Config
  console.log("📱 Creating WhatsApp config...");
  await prisma.whatsAppConfig.create({
    data: {
      clientId: client.id,
      phoneNumberId: "1234567890",
      wabaId: "0987654321",
      accessToken: "dummy_token_hash_here",
      webhookSecret: "mywebhooksecret",
      displayPhone: "+91 98765 43210",
      greetingTemplate:
        "Hi {name}! Thanks for your interest in {clientName}. Priya here. How can I help you today?",
    },
  });
  console.log("✅ WhatsApp config created.");

  // 7. Create Google Sheet Sync Config
  console.log("📊 Creating Google Sheet sync config...");
  await prisma.googleSheetSync.create({
    data: {
      clientId: client.id,
      sheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms",
      sheetName: "PropertyLeads",
      columnMapping: {
        name: 0,
        phone: 1,
        email: 2,
        source: 3,
        notes: 4,
      },
    },
  });
  console.log("✅ Google Sheet sync config created.");

  // 8. Create Knowledge Base Documents
  console.log("📚 Creating sample knowledge base documents...");
  const { buildPropertyEmbeddingText } = await import("@/lib/ai/embeddings");
  const docs = [
    {
      title: "Acme Green Heights Project Details",
      propertyType: "APARTMENT",
      location: "Whitefield, Bangalore",
      city: "Bangalore",
      bhk: [2, 3],
      priceMin: 12000000,
      priceMax: 18000000,
      priceDisplay: "₹1.2 Cr - ₹1.8 Cr",
      status: "UNDER_CONSTRUCTION",
      content:
        "Acme Green Heights is a luxury residential project located in Whitefield, Bangalore. It offers spacious 2 BHK (1200 sqft) and 3 BHK (1800 sqft) apartments. The pricing starts at ₹1.2 Crores for 2 BHK and ₹1.8 Crores for 3 BHK. Amenities include a swimming pool, clubhouse, state-of-the-art gym, and 24/7 security. Possession is scheduled for December 2027.",
      imageUrls: [
        "https://upload.wikimedia.org/wikipedia/commons/e/ec/Fisheye_apartment_building.jpg",
      ],
      videoUrls: ["https://www.w3schools.com/html/mov_bbb.mp4"],
    },
    {
      title: "Acme Green Heights Pricing and Payment Plans",
      propertyType: "APARTMENT",
      location: "Whitefield, Bangalore",
      city: "Bangalore",
      bhk: [2, 3],
      priceMin: 12000000,
      priceMax: 18000000,
      priceDisplay: "₹1.2 Cr - ₹1.8 Cr",
      status: "UNDER_CONSTRUCTION",
      content:
        "Payment plan is construction-linked. Booking amount is 10%. 20% on foundation. 10% on casting of first slab. 10% on brickwork. Rest on possession. Dedicated covered parking is included in the base price. GST is 5% extra. Registry and stamp duty charges are extra as per actual government rates.",
      imageUrls: [
        "https://upload.wikimedia.org/wikipedia/commons/e/ec/Fisheye_apartment_building.jpg",
      ],
      videoUrls: [],
    },
  ];

  for (const doc of docs) {
    const createdDoc = await prisma.knowledgeBaseDoc.create({
      data: {
        clientId: client.id,
        title: doc.title,
        content: doc.content,
        propertyType: doc.propertyType,
        location: doc.location,
        city: doc.city,
        bhk: doc.bhk,
        priceMin: doc.priceMin,
        priceMax: doc.priceMax,
        priceDisplay: doc.priceDisplay,
        status: doc.status,
        imageUrls: doc.imageUrls,
        videoUrls: doc.videoUrls,
      },
    });

    try {
      console.log(`⏳ Seeding embedding for: "${doc.title}"...`);
      const embeddingText = buildPropertyEmbeddingText({
        title: doc.title,
        content: doc.content,
        propertyType: doc.propertyType,
        location: doc.location,
        city: doc.city,
        bhk: doc.bhk,
        priceDisplay: doc.priceDisplay,
        status: doc.status,
      });
      const embedding = await getEmbedding(embeddingText);
      const vectorString = `[${embedding.join(",")}]`;
      await prisma.$executeRawUnsafe(
        `UPDATE knowledge_base_docs SET embedding = $1::vector WHERE id = $2;`,
        vectorString,
        createdDoc.id,
      );
      console.log(`   └─ ✅ Embedding generated.`);
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      console.error(
        `   └─ ⚠️ Failed to generate embedding for "${doc.title}": ${errorMsg}`,
      );
    }
  }
  console.log("✅ KB documents created.");

  // 9. Create Sample Leads
  console.log("👤 Creating sample leads and conversations...");
  const leadsData = [
    {
      name: "Suresh Kumar",
      phone: "+919876543210",
      email: "suresh@gmail.com",
      status: LeadStatus.NEW,
      notes: "Interested in 3 BHK. Prefers higher floor.",
    },
    {
      name: "Priya Sharma",
      phone: "+919876543211",
      email: "priya.sharma@yahoo.com",
      status: LeadStatus.CONTACTED,
      notes: "Asked about booking amount and amenities.",
    },
    {
      name: "Vikram Singh",
      phone: "+919876543212",
      email: "vikram.singh@outlook.com",
      status: LeadStatus.QUALIFIED,
      notes:
        "Looking for a flat ready to move in, but open to Dec 2027. Budget is up to ₹1.5 Cr.",
    },
    {
      name: "Anjali Gupta",
      phone: "+919876543213",
      email: "anjali.g@gmail.com",
      status: LeadStatus.LOST,
      notes: "Budget too low. Looking for under ₹80 Lakhs.",
    },
    {
      name: "Rohan Mehta",
      phone: "+919876543214",
      email: "rohan.mehta@hotmail.com",
      status: LeadStatus.CONVERTED,
      notes: "Booked a 2 BHK apartment.",
    },
  ];

  for (const leadData of leadsData) {
    const lead = await prisma.lead.create({
      data: {
        clientId: client.id,
        name: leadData.name,
        phone: leadData.phone,
        email: leadData.email,
        source: "Google Sheets",
        status: leadData.status,
        notes: leadData.notes,
      },
    });

    // Create Conversation
    const conversation = await prisma.conversation.create({
      data: {
        clientId: client.id,
        leadId: lead.id,
        status:
          leadData.status === LeadStatus.NEW
            ? ConversationStatus.OPEN
            : ConversationStatus.HUMAN,
        lastMessageAt: new Date(),
      },
    });

    // Add first messages
    if (leadData.status === LeadStatus.NEW) {
      // Outbound greeting
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: "OUT",
          sender: "AI",
          body: `Hi ${leadData.name}! Thanks for your interest in Acme Realty. Priya here. How can I help you today?`,
        },
      });
    } else {
      // Historical messages
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: "OUT",
          sender: "AI",
          body: `Hi ${leadData.name}! Thanks for your interest in Acme Realty. Priya here. How can I help you today?`,
          timestamp: new Date(Date.now() - 3600000),
        },
      });
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: "IN",
          sender: "AGENT", // Or AI
          body: "Hello, I want to know about the 3 BHK pricing and layout.",
          timestamp: new Date(Date.now() - 3000000),
        },
      });
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: "OUT",
          sender: "AI",
          body: "Sure! The 3 BHK apartments are 1800 sqft in size, and the pricing starts at ₹1.8 Crores. Amenities include a swimming pool, clubhouse, and gym. Let me know if you would like me to share payment plan details!",
          timestamp: new Date(Date.now() - 2900000),
        },
      });
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: "IN",
          sender: "AGENT",
          body: "Can I talk to a human agent please?",
          timestamp: new Date(Date.now() - 60000),
        },
      });
    }
  }
  console.log("✅ Leads and conversations created.");

  console.log("🎉 Database seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Error during seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
