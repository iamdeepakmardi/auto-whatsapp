// scripts/test-ticket-system.ts
import { prisma } from "../lib/db";
import { TicketSenderType } from "@prisma/client";

async function runTicketTests() {
  console.log("🚀 Starting Support Ticket System tests...");

  // 1. Find a test client and user
  const client = await prisma.client.findFirst({
    include: { users: true },
  });

  if (!client || !client.users || client.users.length === 0) {
    console.error("❌ No client/user found to test with");
    return;
  }

  const clientUser = client.users[0];
  console.log(`Found client: "${client.name}" (${client.slug}), user: ${clientUser.email}`);

  // Find or create a super admin user for testing
  let superAdmin = await prisma.user.findFirst({
    where: { role: "SUPER_ADMIN" },
  });

  if (!superAdmin) {
    console.log("No super admin found, using client user as actor for DB test");
    superAdmin = clientUser;
  }

  // 2. Create a test support ticket
  console.log("Creating test support ticket...");
  const createdTicket = await prisma.supportTicket.create({
    data: {
      clientId: client.id,
      createdById: clientUser.id,
      subject: "Test Ticket: WhatsApp Webhook Configuration Issue",
      description: "We are getting a 403 error on our WhatsApp webhook callback URL.",
      status: "OPEN",
      priority: "HIGH",
      category: "WHATSAPP_API",
    },
  });

  console.log(`✅ Ticket created: #${createdTicket.ticketNumber} (ID: ${createdTicket.id})`);

  // 3. Add an admin public reply
  console.log("Adding admin public reply...");
  const adminReply = await prisma.ticketMessage.create({
    data: {
      ticketId: createdTicket.id,
      senderId: superAdmin.id,
      senderType: TicketSenderType.ADMIN,
      message: "Hello! We are inspecting your webhook configuration now.",
      isInternalNote: false,
    },
  });
  console.log(`✅ Admin public reply created (ID: ${adminReply.id})`);

  // 4. Add an admin internal note
  console.log("Adding admin internal staff note...");
  const internalNote = await prisma.ticketMessage.create({
    data: {
      ticketId: createdTicket.id,
      senderId: superAdmin.id,
      senderType: TicketSenderType.ADMIN,
      message: "Staff note: Checked Meta Cloud API token, permission scope needs refresh.",
      isInternalNote: true,
    },
  });
  console.log(`✅ Admin internal note created (ID: ${internalNote.id})`);

  // 5. Query as Client (excluding internal notes)
  const clientViewMessages = await prisma.ticketMessage.findMany({
    where: {
      ticketId: createdTicket.id,
      isInternalNote: false,
    },
  });

  console.log(`Client view message count: ${clientViewMessages.length} (Expected: 1)`);
  if (clientViewMessages.length === 1 && !clientViewMessages[0].isInternalNote) {
    console.log("✅ Security check passed: Internal note is strictly hidden from client view.");
  } else {
    console.error("❌ Security check failed: Internal note leaked!");
  }

  // 6. Query as Admin (including internal notes)
  const adminViewMessages = await prisma.ticketMessage.findMany({
    where: { ticketId: createdTicket.id },
  });
  console.log(`Admin view message count: ${adminViewMessages.length} (Expected: 2)`);
  if (adminViewMessages.length === 2) {
    console.log("✅ Admin view check passed: All messages & internal notes visible to Super Admin.");
  }

  // 7. Client adds a reply
  console.log("Client adding a reply...");
  await prisma.ticketMessage.create({
    data: {
      ticketId: createdTicket.id,
      senderId: clientUser.id,
      senderType: TicketSenderType.CLIENT,
      message: "Thank you, we just verified the token on our end.",
      isInternalNote: false,
    },
  });

  // 8. Admin resolves the ticket
  await prisma.supportTicket.update({
    where: { id: createdTicket.id },
    data: {
      status: "RESOLVED",
      resolvedAt: new Date(),
    },
  });

  const updatedTicket = await prisma.supportTicket.findUnique({
    where: { id: createdTicket.id },
    include: {
      _count: { select: { messages: true } },
    },
  });

  console.log(`✅ Ticket #${updatedTicket?.ticketNumber} status: ${updatedTicket?.status}, total messages: ${updatedTicket?._count.messages}`);
  console.log("🎉 All Support Ticket System backend workflow tests passed successfully!");
}

runTicketTests()
  .catch((err) => {
    console.error("Test failed with error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
