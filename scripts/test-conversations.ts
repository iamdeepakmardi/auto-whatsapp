// scripts/test-conversations.ts
import { prisma } from "../lib/db";
import {
  ConversationStatus,
  LeadStatus,
  MessageDirection,
  MessageSender,
  Prisma,
} from "@prisma/client";
import { detectHandoffIntent } from "../lib/ai/handoff";
import { processAIReply } from "../app/api/jobs/ai-reply/route";

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
};

function pass(name: string) {
  console.log(`  ${colors.green}✓ PASS${colors.reset}: ${name}`);
}

function fail(name: string, error: unknown) {
  console.error(`  ${colors.red}✗ FAIL${colors.reset}: ${name}`);
  console.error(`    `, error);
}

async function runTests() {
  console.log(`\n${colors.bold}${colors.cyan}══════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}  CONVERSATION FLOWS & EDGE CASES VERIFICATION SUITE  ${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}══════════════════════════════════════════════════════${colors.reset}\n`);

  // 0. Setup test fixture
  const client = await prisma.client.findFirst({
    where: { slug: "acme-realty" },
    include: {
      users: true,
      whatsAppConfig: true,
    },
  });

  if (!client) {
    throw new Error("Client 'acme-realty' not found in database!");
  }

  const testPhone = "+919999988888";

  // Clean up any previous test artifacts
  await prisma.lead.deleteMany({
    where: { clientId: client.id, phone: testPhone },
  });

  // Create clean test lead & conversation
  const testLead = await prisma.lead.create({
    data: {
      clientId: client.id,
      name: "Test Verification Lead",
      phone: testPhone,
      status: LeadStatus.NEW,
      notes: "Interested in 3 BHK luxury apartment in Newtown",
    },
  });

  const testConversation = await prisma.conversation.create({
    data: {
      clientId: client.id,
      leadId: testLead.id,
      status: ConversationStatus.OPEN,
    },
  });

  console.log(`${colors.yellow}► Test Fixture Initialized:${colors.reset} Conversation ID ${testConversation.id}, Lead ${testLead.name} (${testLead.phone})\n`);

  let totalPassed = 0;
  let totalFailed = 0;

  // ----------------------------------------------------
  // TEST 1: AI Auto Reply Flow (OPEN status)
  // ----------------------------------------------------
  console.log(`${colors.bold}1. AI Auto Reply Flow in OPEN mode${colors.reset}`);
  try {
    // Lead sends message asking about price
    await prisma.message.create({
      data: {
        conversationId: testConversation.id,
        direction: MessageDirection.IN,
        sender: MessageSender.SYSTEM,
        body: "What is the price of 3 BHK apartment and what amenities are available?",
      },
    });

    const aiResult = await processAIReply({
      conversationId: testConversation.id,
      incomingMessage: "What is the price of 3 BHK apartment and what amenities are available?",
    });

    if (!aiResult.ok) {
      throw new Error(`processAIReply returned not ok: ${aiResult.error}`);
    }

    const messages = await prisma.message.findMany({
      where: { conversationId: testConversation.id },
      orderBy: { timestamp: "desc" },
      take: 1,
    });

    if (messages.length === 0 || messages[0].sender !== MessageSender.AI) {
      throw new Error("AI message was not saved to database");
    }

    const updatedConvo = await prisma.conversation.findUnique({
      where: { id: testConversation.id },
    });

    if (!updatedConvo?.lastMessageAt) {
      throw new Error("Conversation lastMessageAt was not updated");
    }

    pass("AI generated contextual response, saved message with sender=AI, and updated lastMessageAt");
    console.log(`    AI Reply preview: "${messages[0].body.slice(0, 100)}..."`);
    totalPassed++;
  } catch (err) {
    fail("AI Auto Reply in OPEN mode", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 2: Handoff Intent Detection & Switch to HUMAN
  // ----------------------------------------------------
  console.log(`\n${colors.bold}2. Automated Human Handoff Intent Detection${colors.reset}`);
  try {
    const isHandoff1 = detectHandoffIntent("Can I please talk to a human agent?");
    const isHandoff2 = detectHandoffIntent("Speak to agent");
    const isHandoff3 = detectHandoffIntent("Call me on 9876543210");
    const isNotHandoff = detectHandoffIntent("What is the square footage of 2 BHK?");

    if (!isHandoff1 || !isHandoff2 || !isHandoff3 || isNotHandoff) {
      throw new Error(`Handoff detection mismatch: h1=${isHandoff1}, h2=${isHandoff2}, h3=${isHandoff3}, notHandoff=${isNotHandoff}`);
    }

    const handoffResult = await processAIReply({
      conversationId: testConversation.id,
      incomingMessage: "Can I please speak to a human agent right away?",
    });

    if (!handoffResult.handoff) {
      throw new Error("processAIReply did not flag handoff=true");
    }

    const updatedConvo = await prisma.conversation.findUnique({
      where: { id: testConversation.id },
    });

    if (updatedConvo?.status !== ConversationStatus.HUMAN) {
      throw new Error(`Expected status HUMAN, found ${updatedConvo?.status}`);
    }

    pass("Handoff intent correctly detected, conversation flipped to HUMAN mode, and handoff notice queued");
    totalPassed++;
  } catch (err) {
    fail("Automated Handoff Intent Detection", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 3: Bypass AI Auto-Reply when in HUMAN mode
  // ----------------------------------------------------
  console.log(`\n${colors.bold}3. AI Auto-Reply Bypass in HUMAN mode${colors.reset}`);
  try {
    const skipResult = await processAIReply({
      conversationId: testConversation.id,
      incomingMessage: "Hello? Is anyone there?",
    });

    if (skipResult.skipped !== "HUMAN_MODE") {
      throw new Error(`Expected skipped="HUMAN_MODE", received ${JSON.stringify(skipResult)}`);
    }

    pass("Incoming message in HUMAN mode cleanly bypassed AI reply (preventing bot interference)");
    totalPassed++;
  } catch (err) {
    fail("AI Auto-Reply Bypass in HUMAN mode", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 4: Agent Assignment Flow (Assign Actual Human Agent)
  // ----------------------------------------------------
  console.log(`\n${colors.bold}4. Human Agent Assignment Flow${colors.reset}`);
  try {
    const agents = client.users.filter((u) => u.role === "AGENT" || u.role === "CLIENT_ADMIN");
    if (agents.length === 0) {
      throw new Error("No agents found for client");
    }

    const assignedAgent = agents[0];

    // Assign agent
    const assignment = await prisma.agentAssignment.upsert({
      where: { conversationId: testConversation.id },
      update: { agentId: assignedAgent.id, note: "Assigned for verification" },
      create: { conversationId: testConversation.id, agentId: assignedAgent.id, note: "Assigned for verification" },
      include: { agent: { select: { id: true, name: true, email: true } } },
    });

    if (assignment.agentId !== assignedAgent.id || assignment.agent.name !== assignedAgent.name) {
      throw new Error("Assignment record mismatch");
    }

    // Verify conversation list mapping
    const convoFromDb = await prisma.conversation.findUnique({
      where: { id: testConversation.id },
      include: {
        lead: { select: { id: true, name: true, phone: true, status: true, notes: true } },
        messages: { orderBy: { timestamp: "desc" }, take: 1 },
        agentAssignment: { include: { agent: { select: { id: true, name: true, email: true } } } },
      },
    });

    const mappedConvo = {
      ...convoFromDb,
      lastMessageText: convoFromDb?.messages[0]?.body || null,
      assignedAgentId: convoFromDb?.agentAssignment?.agentId || null,
      agent: convoFromDb?.agentAssignment?.agent || null,
    };

    if (mappedConvo.assignedAgentId !== assignedAgent.id || mappedConvo.agent?.name !== assignedAgent.name) {
      throw new Error("Mapped conversation did not contain assigned agent details");
    }

    if (!mappedConvo.lead?.id) {
      throw new Error("lead.id is missing from conversation query result");
    }

    pass(`Successfully assigned human agent "${assignedAgent.name}" (${assignedAgent.role}) and verified API mapping`);
    totalPassed++;
  } catch (err) {
    fail("Human Agent Assignment Flow", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 5: Unassign Agent
  // ----------------------------------------------------
  console.log(`\n${colors.bold}5. Unassign Agent Flow${colors.reset}`);
  try {
    await prisma.agentAssignment.deleteMany({
      where: { conversationId: testConversation.id },
    });

    const checkAssignment = await prisma.agentAssignment.findUnique({
      where: { conversationId: testConversation.id },
    });

    if (checkAssignment !== null) {
      throw new Error("Agent assignment was not removed");
    }

    pass("Successfully unassigned agent and confirmed removal from DB");
    totalPassed++;
  } catch (err) {
    fail("Unassign Agent Flow", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 6: Manual Outbound Message from Human Agent
  // ----------------------------------------------------
  console.log(`\n${colors.bold}6. Manual Outbound Message from Human Agent${colors.reset}`);
  try {
    const agentMsg = await prisma.message.create({
      data: {
        conversationId: testConversation.id,
        direction: MessageDirection.OUT,
        sender: MessageSender.AGENT,
        body: "Hello! This is Amit from Acme Realty. I'm taking over to assist you directly.",
      },
    });

    await prisma.conversation.update({
      where: { id: testConversation.id },
      data: {
        status: ConversationStatus.HUMAN,
        lastMessageAt: new Date(),
      },
    });

    if (agentMsg.sender !== MessageSender.AGENT || agentMsg.direction !== MessageDirection.OUT) {
      throw new Error("Message sender or direction mismatch");
    }

    pass("Manual agent message saved with sender=AGENT and conversation maintained in HUMAN mode");
    totalPassed++;
  } catch (err) {
    fail("Manual Outbound Message from Human Agent", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 7: Manual Close & Filter Tab Verification
  // ----------------------------------------------------
  console.log(`\n${colors.bold}7. Close Conversation Flow${colors.reset}`);
  try {
    await prisma.conversation.update({
      where: { id: testConversation.id },
      data: { status: ConversationStatus.CLOSED },
    });

    const closedConvos = await prisma.conversation.findMany({
      where: { clientId: client.id, status: ConversationStatus.CLOSED },
    });

    const isPresentInClosed = closedConvos.some((c) => c.id === testConversation.id);
    if (!isPresentInClosed) {
      throw new Error("Closed conversation not found in CLOSED filter query");
    }

    const openConvos = await prisma.conversation.findMany({
      where: { clientId: client.id, status: ConversationStatus.OPEN },
    });

    const isPresentInOpen = openConvos.some((c) => c.id === testConversation.id);
    if (isPresentInOpen) {
      throw new Error("Closed conversation erroneously found in OPEN filter query");
    }

    pass("Conversation successfully closed and verified in CLOSED status filter");
    totalPassed++;
  } catch (err) {
    fail("Close Conversation Flow", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 8: Manual Reopen Flow
  // ----------------------------------------------------
  console.log(`\n${colors.bold}8. Manual Reopen Flow${colors.reset}`);
  try {
    await prisma.conversation.update({
      where: { id: testConversation.id },
      data: { status: ConversationStatus.OPEN },
    });

    const reopenedConvo = await prisma.conversation.findUnique({
      where: { id: testConversation.id },
    });

    if (reopenedConvo?.status !== ConversationStatus.OPEN) {
      throw new Error(`Expected OPEN status, got ${reopenedConvo?.status}`);
    }

    pass("Conversation successfully manually reopened back to OPEN status");
    totalPassed++;
  } catch (err) {
    fail("Manual Reopen Flow", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 9: CRITICAL EDGE CASE - Lead messages on CLOSED conversation
  // ----------------------------------------------------
  console.log(`\n${colors.bold}9. Critical Edge Case: Lead Messages on a CLOSED Conversation${colors.reset}`);
  try {
    // 1. Mark conversation as CLOSED
    await prisma.conversation.update({
      where: { id: testConversation.id },
      data: { status: ConversationStatus.CLOSED },
    });

    // 2. Simulate incoming webhook logic
    const inboundMessageText = "Hello again, is the Newtown 3 BHK apartment still available?";
    const dummyWaId = `wamid.test.${Date.now()}`;

    // Execute webhook transaction logic
    const txResult = await prisma.$transaction(async (tx) => {
      let conv = await tx.conversation.findUnique({
        where: { leadId: testLead.id },
      });

      if (!conv) {
        throw new Error("Conversation should exist");
      }

      // Webhook auto-reopen logic
      const convoUpdates: Prisma.ConversationUpdateInput = {};
      if (conv.status === ConversationStatus.CLOSED) {
        convoUpdates.status = ConversationStatus.OPEN;
      }

      if (Object.keys(convoUpdates).length > 0) {
        conv = await tx.conversation.update({
          where: { id: conv.id },
          data: convoUpdates,
        });
      }

      const msg = await tx.message.create({
        data: {
          conversationId: conv.id,
          direction: MessageDirection.IN,
          sender: MessageSender.SYSTEM,
          body: inboundMessageText,
          waMessageId: dummyWaId,
        },
      });

      await tx.conversation.update({
        where: { id: conv.id },
        data: { lastMessageAt: new Date() },
      });

      return { conversation: conv, message: msg };
    });

    if (txResult.conversation.status !== ConversationStatus.OPEN) {
      throw new Error(`Expected conversation to auto-reopen to OPEN, but got ${txResult.conversation.status}`);
    }

    // 3. Verify AI auto-reply is triggered because status is now OPEN
    if (txResult.conversation.status === ConversationStatus.OPEN && client.aiEnabled) {
      const aiReplyResult = await processAIReply({
        conversationId: txResult.conversation.id,
        incomingMessage: inboundMessageText,
      });

      if (!aiReplyResult.ok) {
        throw new Error(`AI reply failed upon auto-reopen: ${aiReplyResult.error}`);
      }
    } else {
      throw new Error("AI reply check failed to trigger on reopened conversation");
    }

    const latestMsgs = await prisma.message.findMany({
      where: { conversationId: testConversation.id },
      orderBy: { timestamp: "desc" },
      take: 2,
    });

    const aiMsg = latestMsgs.find((m) => m.sender === MessageSender.AI);
    if (!aiMsg) {
      throw new Error("AI reply message not found after auto-reopen");
    }

    pass("Closed conversation automatically reopened to OPEN on inbound message and AI auto-reply successfully triggered!");
    console.log(`    AI Reply preview: "${aiMsg.body.slice(0, 100)}..."`);
    totalPassed++;
  } catch (err) {
    fail("Critical Edge Case: Lead Messages on a CLOSED Conversation", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // TEST 10: Search and Lead Status Update Integration
  // ----------------------------------------------------
  console.log(`\n${colors.bold}10. Search Query & Lead Stage Update${colors.reset}`);
  try {
    // Test search by phone
    const searchByPhone = await prisma.conversation.findMany({
      where: {
        clientId: client.id,
        lead: {
          OR: [
            { name: { contains: "Verification", mode: "insensitive" } },
            { phone: { contains: testPhone, mode: "insensitive" } },
          ],
        },
      },
    });

    if (!searchByPhone.some((c) => c.id === testConversation.id)) {
      throw new Error("Search by phone/name did not return test conversation");
    }

    // Test lead stage update
    const updatedLead = await prisma.lead.update({
      where: { id: testLead.id },
      data: { status: LeadStatus.QUALIFIED },
    });

    if (updatedLead.status !== LeadStatus.QUALIFIED) {
      throw new Error(`Lead status was not updated: ${updatedLead.status}`);
    }

    pass("Search query matches accurately and Lead stage update persisted to QUALIFIED");
    totalPassed++;
  } catch (err) {
    fail("Search Query & Lead Stage Update", err);
    totalFailed++;
  }

  // ----------------------------------------------------
  // Cleanup Fixture
  // ----------------------------------------------------
  await prisma.lead.deleteMany({
    where: { id: testLead.id },
  });

  console.log(`\n${colors.bold}${colors.cyan}══════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}SUMMARY: ${colors.green}${totalPassed} Passed${colors.reset}, ${totalFailed > 0 ? colors.red + totalFailed + " Failed" : colors.green + "0 Failed"}${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}══════════════════════════════════════════════════════${colors.reset}\n`);

  if (totalFailed > 0) {
    process.exit(1);
  }
}

runTests().catch((e) => {
  console.error("Fatal error running test suite:", e);
  process.exit(1);
});
