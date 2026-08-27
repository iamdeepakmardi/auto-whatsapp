// lib/ai/handoff.ts

const HANDOFF_KEYWORDS = [
  "talk to human",
  "speak to human",
  "speak to agent",
  "connect to agent",
  "connect with agent",
  "human agent",
  "talk to person",
  "speak to person",
  "call me",
  "phone call",
  "urgent call",
  "no ai",
  "stop bot",
  "are you a bot",
  "are you ai",
  "want to call",
  "talk to owner",
  "real person",
  "human representative",
  "speak with someone",
  "talk to someone",
  "talk to manager",
  "speak to manager",
  "connect with manager",
  "talk to executive",
  "speak to executive",
  "connect with executive",
  "human support",
  "customer care executive",
];

/**
 * Checks if the incoming lead message contains phrases requesting a human handover.
 * Returns true if handoff intent is detected.
 */
export function detectHandoffIntent(messageText: string): boolean {
  const text = messageText.toLowerCase().trim();

  // 1. Natural phrasing regex (handles "speak to an agent", "talk with the manager", etc.)
  const handoffPattern = /(?:speak|talk|connect)\s+(?:to|with)\s+(?:an?\s+|the\s+)?(?:agent|human|representative|person|manager|executive)/i;
  if (handoffPattern.test(text)) {
    console.log(`⚠️ Handoff trigger detected by phrase pattern match`);
    return true;
  }

  // 2. Keyword check for direct expressions
  for (const keyword of HANDOFF_KEYWORDS) {
    if (text.includes(keyword)) {
      console.log(`⚠️ Handoff trigger detected by keyword match: "${keyword}"`);
      return true;
    }
  }

  // 2. Extra regex checks for phone numbers left by lead asking to call
  const phonePattern = /(?:phone|call|mobile|number|num|reach).*?\b\d{10}\b/gi;
  if (phonePattern.test(text)) {
    console.log(
      "⚠️ Handoff trigger detected: lead shared contact number for callback request.",
    );
    return true;
  }

  return false;
}
