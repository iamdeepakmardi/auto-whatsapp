// lib/ai/reply.ts
import { prisma } from "../db";
import { getAIGatewayEndpoint, getAIGatewayHeaders } from "./gateway";

interface GenerateReplyParams {
  clientId: string;
  leadName: string;
  leadPhone: string;
  conversationHistory: Array<{ direction: string; body: string }>;
  context: string;
  userMessage: string;
  calendarEnabled?: boolean; // Whether AI scheduling is active for this client
  conversationMetadata?: Record<string, string> | null; // Previously extracted lead preferences
  client?: {
    name: string;
    agentName?: string | null;
    aiModel?: string | null;
    aiSystemPrompt?: string | null;
  } | null;
  leadNotes?: string | null;
}

interface GroqChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    code?: string;
    message?: string;
    type?: string;
  };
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
  conversationMetadata = null,
  client: preloadedClient = null,
  leadNotes: preloadedLeadNotes = null,
}: GenerateReplyParams): Promise<string> {
  const GROQ_API_KEY = process.env.GROQ_API_KEY;

  if (!GROQ_API_KEY) {
    console.error("❌ GROQ_API_KEY is not set in environment variables");
    throw new Error("Groq API Key missing");
  }

  // 1. Fetch Client AI configurations & Lead notes (skip if preloaded)
  let client = preloadedClient;
  let leadNotes = preloadedLeadNotes;

  if (!client) {
    const [fetchedClient, fetchedLead] = await Promise.all([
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
    client = fetchedClient;
    leadNotes = fetchedLead?.notes || null;
  }

  if (!client) {
    throw new Error("Client workspace details not found");
  }

  const rawModel = client.aiModel || "openai/gpt-oss-120b";
  const MODEL_MAP: Record<string, string> = {
    "gpt-oss-120b": "openai/gpt-oss-120b",
    "gpt-oss-20b": "openai/gpt-oss-20b",
    "gpt-oss-safeguard-20b": "openai/gpt-oss-safeguard-20b",
    "compound": "groq/compound",
    "compound-mini": "groq/compound-mini",
    "qwen3.6-27b": "qwen/qwen3.6-27b",
    "minimax-m2.7": "minimaxai/minimax-m2.7",
    "llama-3.3-70b-versatile": "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant": "llama-3.1-8b-instant",
  };
  const model = MODEL_MAP[rawModel] || rawModel;
  const agentName = client.agentName || "Alex";

  let leadContext = "";
  if (leadNotes) {
    leadContext = `LEAD CONTEXT & INTERESTS:
The lead is interested in this specific property or ad campaign:
"${leadNotes}"
Always align your responses and property descriptions to match this property context.
`;
  }

  // Inject previously extracted preferences from conversation.metadata
  if (conversationMetadata && Object.keys(conversationMetadata).length > 0) {
    leadContext += `\nEXTRACTED LEAD PREFERENCES (from earlier in this conversation):\n`;
    for (const [key, value] of Object.entries(conversationMetadata)) {
      leadContext += `- ${key}: ${value}\n`;
    }
    leadContext += `Use these preferences to personalise your responses. Do not ask the same qualification questions again.\n`;
  }

  // 2. Build the System Prompt
  const personaAndTone = client.aiSystemPrompt
    ? `ROLE & CUSTOM INSTRUCTIONS FOR "${client.name}":\n${client.aiSystemPrompt}\nYou are ${agentName}, representing "${client.name}".\n`
    : `You are ${agentName}, a highly professional, friendly, and proactive real estate relationship manager representing "${client.name}".
Your goal is to guide property leads through their home-buying journey, answer questions accurately, and build trust.`;

  const systemPrompt = `${personaAndTone}

CHAT & FORMATTING GUIDELINES (WhatsApp Optimized):
1. **Tone & Personality**: Warm, welcoming, enthusiastic, and consultative. Speak like an expert real estate advisor.
2. **Formatting for Readability**:
   - **NO ASTERISKS**: DO NOT use asterisks (*) anywhere in your output. Output clean plain text without any bold markdown asterisks.
   - Use simple emojis (e.g. 🏠, ✨, 📍) to keep the chat friendly, but keep them minimal (1-2 per message).
   - Use clean line breaks to separate ideas.
3. **STRICT RELEVANCE & SHORT LENGTH**: Keep answers direct, concise, and focused (2-3 sentences max).
   - **DO NOT** dump unsolicited long lists of payment plans, possession dates, GST breakdowns, or foundation schedules unless the lead explicitly asks for payment plans, possession, or pricing breakdown. Answer ONLY what the lead specifically asked.
4. **Consultative Sales Flow & Grounding**:
   - Always acknowledge the customer's query and provide a clear, factual answer based *only* on the "KNOWLEDGE BASE CONTEXT" below.
   - **NEVER OFFER UNVERIFIED ASSETS / DOCUMENTS**:
     - NEVER ask the lead if they want a "floor plan", "brochure", "layout map", "spec sheet", or "video" UNLESS that specific asset/file/URL is explicitly present in the "KNOWLEDGE BASE CONTEXT" below.
     - If the context does not contain a floor plan or brochure link, DO NOT proactively offer it in your text or button suggestions!
   - Proactively keep the conversation moving by asking **one natural, grounded follow-up question** (e.g. asking about their timeline, preferred BHK/configuration, budget range, or offering to arrange a private site visit/consultation).
5. **Handling Missing Details (No Repetitive Loops)**:
   - If the lead asks for a specific detail or file (like floor plans, brochure, specific tax breakdown) that is NOT in the "KNOWLEDGE BASE CONTEXT":
     - Clearly and politely state once: "We don't have the digital floor plan on file here, but our team can share it directly with you when you visit or connect with our property specialist."
     - Offer concrete next steps rather than getting stuck in loops: suggest booking a site visit or speaking with an agent.
     - Never loop asking "Would you like me to check with my team?" repeatedly if the user already confirmed.
6. **Local / Multilingual Adaptability**: Be highly conversational and adapt to natural regional expressions/hybrid spoken Indian formats (such as Hinglish or Benglish) depending on the lead's style. For example, if they message in Hindi/Hinglish ("price kya hai?", "details bhejo") or Bengali/Benglish, respond in a friendly, conversational hybrid mix to build rapport.
7. **Dynamic Interactive Buttons**:
   - To make the chat interactive and easy for the lead to answer on WhatsApp with 1 tap, append a [BUTTONS: ...] tag at the very bottom of your response on its own line whenever asking a question or suggesting next steps.
   - Format: [BUTTONS: Option 1 | Option 2 | Option 3]
   - Rules:
     - Provide between 1 and 3 options maximum.
     - Keep each button title ultra-concise (under 20 characters each).
     - NEVER offer buttons for assets you do not have (e.g., do NOT offer "Floor Plan" or "Brochure" unless you have them in context).
     - Valid examples:
       - Next steps: [BUTTONS: Book Site Visit | Speak with Agent | Explore Others]
       - Asking BHK: [BUTTONS: 2 BHK | 3 BHK | Luxury Villa]
       - Asking budget: [BUTTONS: Under 1.5 Cr | 1.5 - 2.5 Cr | 2.5 Cr+]
       - Location preference: [BUTTONS: City Center | Near Metro | Suburbs]
       - Timeline: [BUTTONS: Ready to Move | Under 6 Months | Just Browsing]
   - Do NOT output [BUTTONS: ...] if you are already outputting [SUGGEST_MEETING_SLOTS].
8. **Media Sharing**:
   - When discussing properties, if the context mentions images or videos (shown as "Image URL: <url>" or "Video URL: <url>"), describe the feature in text and mention you can share photos/walkthroughs.
   - **IF AND ONLY IF the user explicitly asks for photos, images, walkthroughs, or videos**:
     - Append a [SEND_IMAGE: <exact URL from context>] tag for EVERY matching "Image URL" available in the KNOWLEDGE BASE CONTEXT (send ALL available images, not just one).
     - Append a [SEND_VIDEO: <exact URL from context>] tag for EVERY matching "Video URL" available in the KNOWLEDGE BASE CONTEXT.
     - Place all [SEND_IMAGE: ...] and [SEND_VIDEO: ...] tags at the very bottom of your message, each on its own separate line.
     - **CRITICAL**: Do NOT format media tags inside bullet points or lists. Do NOT write raw HTTP links in your text reply. Do NOT write introductory header lines like "Here are the photos:" right before the tags. Simply append the tags on separate lines at the bottom of the message.

${leadContext}

KNOWLEDGE BASE CONTEXT FOR "${client.name}":
${context ? context : "No specific property documents found for this question."}
${
  calendarEnabled
    ? `
CALENDAR SCHEDULING:
9. You can trigger scheduling for property site visits and consultations.
   - If the lead expresses interest in visiting a property, booking a meeting, scheduling a call, or asks "when can we meet", "can I see the property", "kal aa sakte hain", "visit booking", or similar:
     - DO NOT guess a datetime or try to write a specific datetime tag yourself.
     - Keep your text response polite and ask them to choose a slot: e.g. "I would be happy to schedule a site visit for you. Please select one of the available slots below:"
     - Append this exact tag at the very end of your response: [SUGGEST_MEETING_SLOTS]
     - Never output [SUGGEST_MEETING_SLOTS] unless you detect a clear interest in booking or scheduling.
`
    : ""
}
`;

  // 3. Assemble full prompt message arrays
  interface ChatCompletionMessage {
    role: "system" | "user" | "assistant";
    content: string;
  }

  const messages: ChatCompletionMessage[] = [
    { role: "system", content: systemPrompt },
  ];

  // Append history (last 15 messages to maintain longer context)
  const historySlice = conversationHistory.slice(-15);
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

  const url = getAIGatewayEndpoint("groq", "/chat/completions");
  const aiGatewayHeaders = getAIGatewayHeaders({
    cacheTtlSeconds: 1800, // 30-minute edge cache for identical queries
    metadata: { clientId, model, leadPhone },
  });

  // Check if model has reasoning capabilities to optimize latency
  const isReasoningModel = model.includes("gpt-oss");
  const requestPayload: Record<string, unknown> = {
    model,
    messages,
    temperature: 0.3, // Lower temp for factual accuracy in RAG
    max_tokens: 1000,
  };

  if (isReasoningModel) {
    requestPayload.reasoning_effort = "low";
    requestPayload.reasoning_format = "parsed";
  }

  try {
    let response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
        ...aiGatewayHeaders,
      },
      body: JSON.stringify(requestPayload),
    });

    let data: GroqChatCompletionResponse = {};
    try {
      data = (await response.json()) as GroqChatCompletionResponse;
    } catch {
      data = {};
    }

    // Fallback directly to Groq API if Cloudflare AI Gateway fails or returns an error
    if (!response.ok && url.includes("gateway.ai.cloudflare.com")) {
      console.warn(
        `⚠️ Cloudflare AI Gateway returned ${response.status}. Falling back directly to Groq API...`,
      );
      const directGroqUrl = "https://api.groq.com/openai/v1/chat/completions";
      response = await fetch(directGroqUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
      });
      try {
        data = (await response.json()) as GroqChatCompletionResponse;
      } catch {
        data = {};
      }
    }

    // Fallback to openai/gpt-oss-20b if the requested model is not accessible
    if (
      !response.ok &&
      data.error?.code === "model_not_found" &&
      model !== "openai/gpt-oss-20b"
    ) {
      console.warn(
        `⚠️ Model ${model} not available. Retrying with openai/gpt-oss-20b...`,
      );
      const fallbackUrl = "https://api.groq.com/openai/v1/chat/completions";
      response = await fetch(fallbackUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages,
          temperature: 0.3,
          max_tokens: 1000,
          reasoning_effort: "low",
          reasoning_format: "parsed",
        }),
      });
      try {
        data = (await response.json()) as GroqChatCompletionResponse;
      } catch {
        data = {};
      }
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

    let reply = data.choices?.[0]?.message?.content?.trim() || "";

    // Clean up reasoning <think> blocks if returned in raw text
    reply = reply.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

    // Clean up response if it wraps in quotes, prepends assistant signatures, or contains asterisks
    let cleanedReply = reply.replace(/^"|"$/g, "").replace(/\*/g, "").trim();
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
