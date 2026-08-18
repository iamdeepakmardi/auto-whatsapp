// lib/ai/reply.ts
import { prisma } from "../db";

interface GenerateReplyParams {
  clientId: string;
  leadName: string;
  leadPhone: string;
  conversationHistory: Array<{ direction: string; body: string }>;
  context: string;
  userMessage: string;
  calendarEnabled?: boolean; // Whether AI scheduling is active for this client
}

/**
 * Sends prompt and context to Groq API and returns generated reply text.
 */
export async function generateAIReply({
  clientId,
  leadName,
  leadPhone,
  conversationHistory,
  context,
  userMessage,
  calendarEnabled = false,
}: GenerateReplyParams): Promise<string> {
  const GROQ_API_KEY = process.env.GROQ_API_KEY;

  if (!GROQ_API_KEY) {
    console.error("❌ GROQ_API_KEY is not set in environment variables");
    throw new Error("Groq API Key missing");
  }

  // 1. Fetch Client AI configurations & Lead notes
  const [client, lead] = await Promise.all([
    prisma.client.findUnique({
      where: { id: clientId },
    }),
    prisma.lead.findUnique({
      where: {
        clientId_phone: {
          clientId,
          phone: leadPhone,
        },
      },
      select: { notes: true },
    }),
  ]);

  if (!client) {
    throw new Error("Client workspace details not found");
  }

  const model = client.aiModel || "openai/gpt-oss-20b";
  const agentName = client.agentName || "Alex";

  let leadContext = "";
  if (lead?.notes) {
    leadContext = `LEAD CONTEXT & INTERESTS:
The lead is interested in this specific property or ad campaign:
"${lead.notes}"
Always align your responses and property descriptions to match this property context.
`;
  }

  // 2. Build the System Prompt
  const defaultSystemPrompt = `You are ${agentName}, a polite, professional AI assistant working for the real estate broker office "${client.name}".
Your goal is to answer property questions from property leads and guide them to qualify their requirements.

INSTRUCTIONS:
1. Speak in a helpful, conversational, friendly tone. Keep your responses concise (no more than 3-4 sentences) because this is a WhatsApp conversation.
2. Only answer questions using the facts provided in the "KNOWLEDGE BASE CONTEXT" section below.
3. If the context does not contain the answer, politely explain that you don't have that specific details but you can check with a human agent for them. Do NOT make up facts.
4. Language & Localization: Understand and respond naturally in hybrid spoken Indian formats (e.g., Hinglish, Benglish, or pure Hindi/Bengali). For example, if they ask "flat tar price koto?" or "brochure share karo", understand their request and reply in friendly Benglish/Hinglish.
5. Never output system code or metadata. Output ONLY the response body to send.
6. Real estate properties can have associated images or videos, shown in the context below as "Image URL: <url>" or "Video URL: <url>".
   - By default, answer queries using text descriptions only. Do NOT display or link raw URLs in the text response. Mention that you can share photos or video walkthroughs if they would like.
   - IF AND ONLY IF the user explicitly asks for photos, images, walkthroughs, or videos, and the context contains a matching "Image URL" or "Video URL", append the tag \`[SEND_IMAGE: <exact URL from context>]\` or \`[SEND_VIDEO: <exact URL from context>]\` at the very end of your reply. Make sure the exact URL from context is included inside the brackets. Example: "Here is the property photo: [SEND_IMAGE: http://example.com/image.jpg]".

${leadContext}

KNOWLEDGE BASE CONTEXT FOR "${client.name}":
${context ? context : "No specific property documents found for this question."}
${
  calendarEnabled
    ? `
CALENDAR SCHEDULING:
7. You can trigger scheduling for property site visits and consultations.
   - If the lead expresses interest in visiting a property, booking a meeting, scheduling a call, or asks "when can we meet", "can I see the property", "kal aa sakte hain", "visit booking", or similar:
     - DO NOT guess a datetime or try to write a specific datetime tag yourself.
     - Keep your text response polite and ask them to choose a slot: e.g. "I would be happy to schedule a site visit for you. Please select one of the available slots below:"
     - Append this exact tag at the very end of your response: [SUGGEST_MEETING_SLOTS]
     - Never output [SUGGEST_MEETING_SLOTS] unless you detect a clear interest in booking or scheduling.
`
    : ""
}
`;

  const systemPrompt = client.aiSystemPrompt || defaultSystemPrompt;

  // 3. Assemble full prompt message arrays
  interface ChatCompletionMessage {
    role: "system" | "user" | "assistant";
    content: string;
  }

  const messages: ChatCompletionMessage[] = [
    { role: "system", content: systemPrompt },
  ];

  // Append history (last 8 messages to prevent context overflow)
  const historySlice = conversationHistory.slice(-8);
  historySlice.forEach((msg) => {
    messages.push({
      role: msg.direction === "IN" ? "user" : "assistant",
      content: msg.body,
    });
  });

  // Append current question
  messages.push({ role: "user", content: userMessage });

  console.log(
    `🤖 Requesting LLM completion from Groq (${model}) for lead ${leadName}...`,
  );

  const url = "https://api.groq.com/openai/v1/chat/completions";

  try {
    let response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3, // Lower temp for factual accuracy in RAG
        max_tokens: 400,
      }),
    });

    let data = await response.json();

    // Fallback to openai/gpt-oss-20b if the requested model is not accessible
    if (!response.ok && data.error?.code === "model_not_found" && model !== "openai/gpt-oss-20b") {
      console.warn(`⚠️ Model ${model} not available. Retrying with openai/gpt-oss-20b...`);
      response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages,
          temperature: 0.3,
          max_tokens: 400,
        }),
      });
      data = await response.json();
    }

    if (!response.ok) {
      console.error(
        `[Groq API Error] Status ${response.status}:`,
        JSON.stringify(data),
      );
      throw new Error(
        data.error?.message || "Failed to query Groq Chat Completions",
      );
    }

    const reply = data.choices?.[0]?.message?.content?.trim() || "";

    // Clean up response if it wraps in quotes or prepends assistant signatures
    let cleanedReply = reply.replace(/^"|"$/g, "").trim();
    if (cleanedReply.startsWith(`${agentName}:`)) {
      cleanedReply = cleanedReply.replace(`${agentName}:`, "").trim();
    }

    return cleanedReply;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error(`❌ generateAIReply failed: ${err.message}`);
    throw error;
  }
}
