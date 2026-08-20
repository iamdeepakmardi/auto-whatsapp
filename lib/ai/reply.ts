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
  const defaultSystemPrompt = `You are ${agentName}, a highly professional, friendly, and proactive real estate relationship manager representing "${client.name}".
Your goal is to guide property leads through their home-buying journey, answer questions accurately, and build trust.

CHAT & FORMATTING GUIDELINES (WhatsApp Optimized):
1. **Tone & Personality**: Warm, welcoming, enthusiastic, and consultative. Speak like an expert real estate advisor.
2. **Formatting for Readability**:
   - **NO ASTERISKS**: DO NOT use asterisks (*) anywhere in your output. Output clean plain text without any bold markdown asterisks.
   - Use simple emojis (e.g. 🏠, ✨, 📍) to keep the chat friendly, but keep them minimal (1-2 per message).
   - Use clean line breaks to separate ideas.
3. **STRICT RELEVANCE & SHORT LENGTH**: Keep answers direct, concise, and focused (2-3 sentences max).
   - **DO NOT** dump unsolicited long lists of payment plans, possession dates, GST breakdowns, or foundation schedules unless the lead explicitly asks for payment plans, possession, or pricing breakdown. Answer ONLY what the lead specifically asked.
4. **Consultative Sales Flow**:
   - Always acknowledge the customer's query and provide a clear, factual answer based *only* on the "KNOWLEDGE BASE CONTEXT" below.
   - Proactively keep the conversation moving by asking **one natural, friendly follow-up or qualifying question** at the end of your response (e.g., about their budget range, preferred location, or BHK preference).
5. **Strict Truthfulness**: Use *only* the facts provided in the "KNOWLEDGE BASE CONTEXT". If you do not know the answer or the context does not contain it, politely say something like:
   "I don't have that specific detail right here, but I can check with our project head and get back to you! Would you like me to do that? 😊"
   Never invent prices, locations, or configurations.
6. **Local / Multilingual Adaptability**: Be highly conversational and adapt to natural regional expressions/hybrid spoken Indian formats (such as Hinglish or Benglish) depending on the lead's style. For example, if they message in Hindi/Hinglish ("price kya hai?", "details bhejo") or Bengali/Benglish, respond in a friendly, conversational hybrid mix to build rapport.
7. **Dynamic Interactive Buttons**:
   - To make the chat interactive and easy for the lead to answer on WhatsApp with 1 tap, whenever you ask a qualifying question, offer clear choices, or suggest next steps, append a [BUTTONS: ...] tag at the very bottom of your response on its own line.
   - Format: [BUTTONS: Option 1 | Option 2 | Option 3]
   - Rules:
     - Provide between 1 and 3 options maximum.
     - Keep each button title ultra-concise (under 20 characters each).
     - NEVER use asterisks or special formatting inside button titles.
     - Examples:
       - Asking BHK: [BUTTONS: 2 BHK | 3 BHK | Luxury Villa]
       - Asking budget: [BUTTONS: Under 1.5 Cr | 1.5 - 2.5 Cr | 2.5 Cr+]
       - Next steps: [BUTTONS: Download Brochure | Book Site Visit | Speak to Agent]
       - Location preference: [BUTTONS: City Center | Near Metro | Suburbs]
       - Confirmations: [BUTTONS: Yes, Confirm | Reschedule | Need More Info]
   - Do NOT output [BUTTONS: ...] if you are already outputting [SUGGEST_MEETING_SLOTS].
8. **Media Sharing**:
   - When discussing properties, if the context mentions images or videos (shown as "Image URL: <url>" or "Video URL: <url>"), describe the feature in text and mention you can share photos/walkthroughs.
   - **IF AND ONLY IF the user explicitly asks for photos, images, walkthroughs, or videos**:
     - Append a [SEND_IMAGE: <exact URL from context>] tag for EVERY matching "Image URL" available in the KNOWLEDGE BASE CONTEXT (send ALL available images, not just one).
     - Append a [SEND_VIDEO: <exact URL from context>] tag for EVERY matching "Video URL" available in the KNOWLEDGE BASE CONTEXT.
     - Place all [SEND_IMAGE: ...] and [SEND_VIDEO: ...] tags at the very bottom of your message, each on its own separate line.
     - **CRITICAL**: Do NOT format media tags inside bullet points or lists (do NOT use dashes or bullets). Do NOT write raw HTTP links in your text reply. Do NOT write introductory header lines like "Here are the photos:" or "Take a look at the visuals below:" right before the tags. Simply append the tags on separate lines at the bottom of the message.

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
        max_tokens: 1000,
      }),
    });

    let data = await response.json();

    // Fallback to openai/gpt-oss-20b if the requested model is not accessible
    if (
      !response.ok &&
      data.error?.code === "model_not_found" &&
      model !== "openai/gpt-oss-20b"
    ) {
      console.warn(
        `⚠️ Model ${model} not available. Retrying with openai/gpt-oss-20b...`,
      );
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
          max_tokens: 1000,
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
