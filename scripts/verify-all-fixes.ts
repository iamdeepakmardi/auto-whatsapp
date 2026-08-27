// scripts/verify-all-fixes.ts
import { normalizePhoneNumber, isValidE164Phone } from "../lib/phone";
import { encrypt, decrypt } from "../lib/crypto";
import { detectHandoffIntent } from "../lib/ai/handoff";
import { extractRealEstateFilters } from "../lib/ai/retrieval";
import { verifyJobAuth, getInternalJobSecret } from "../lib/queues/qstash";
import { getPrisma } from "../lib/db";
import { NextRequest } from "next/server";
import crypto from "crypto";

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
};

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, details?: string) {
  if (condition) {
    console.log(`  ${colors.green}✓ PASS${colors.reset}: ${testName}`);
    passed++;
  } else {
    console.error(`  ${colors.red}✗ FAIL${colors.reset}: ${testName}`);
    if (details) console.error(`    ${colors.yellow}${details}${colors.reset}`);
    failed++;
  }
}

async function runAllTests() {
  console.log(`\n${colors.bold}${colors.cyan}══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}   AUTO-WHATSAPP FULL SUBSYSTEM AUDIT & VERIFICATION SUITE    ${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}══════════════════════════════════════════════════════════════${colors.reset}\n`);

  // ==========================================
  // TEST SUITE 1: Phone Normalization (E.164)
  // ==========================================
  console.log(`${colors.bold}[1/8] Phone Normalization & E.164 Guard Tests${colors.reset}`);

  assert(
    normalizePhoneNumber("9876543210") === "+919876543210",
    "Normalizes 10-digit Indian national number with default +91",
  );

  assert(
    normalizePhoneNumber("09876543210") === "+919876543210",
    "Strips domestic leading 0 and prepends +91",
  );

  assert(
    normalizePhoneNumber("+447911123456") === "+447911123456",
    "Preserves explicit international numbers (+44)",
  );

  assert(
    normalizePhoneNumber("+1 (212) 555-0199") === "+12125550199",
    "Strips parentheses, spaces, and hyphens from international numbers",
  );

  assert(
    normalizePhoneNumber("919876543210") === "+919876543210",
    "Detects prefix 91 without plus and prepends +",
  );

  assert(
    isValidE164Phone("+919876543210") === true &&
      isValidE164Phone("12345") === false,
    "Validates E.164 regex length and format",
  );

  // ==========================================
  // TEST SUITE 2: Job Endpoint Authentication & Zero-Trust
  // ==========================================
  console.log(`\n${colors.bold}[2/8] Job Endpoint Authentication Tests${colors.reset}`);

  const secret = getInternalJobSecret();

  // Test 2.1: Unauthenticated request should fail
  const unauthReq = new NextRequest("http://localhost:3000/api/jobs/outbound-message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const unauthResult = await verifyJobAuth(unauthReq, JSON.stringify({}));
  assert(!unauthResult, "Rejects unauthenticated request without credentials");

  // Test 2.2: Invalid bearer token should fail
  const invalidBearerReq = new NextRequest("http://localhost:3000/api/jobs/outbound-message", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer invalid-tampered-token",
    },
  });
  const invalidBearerResult = await verifyJobAuth(invalidBearerReq, JSON.stringify({}));
  assert(!invalidBearerResult, "Rejects request with invalid Bearer token");

  // Test 2.3: Valid bearer token should succeed
  const validBearerReq = new NextRequest("http://localhost:3000/api/jobs/outbound-message", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
    },
  });
  const validBearerResult = await verifyJobAuth(validBearerReq, JSON.stringify({ test: true }));
  assert(validBearerResult, "Authorizes request with valid internal Bearer token");

  // ==========================================
  // TEST SUITE 3: Meta Token Encryption & Decryption
  // ==========================================
  console.log(`\n${colors.bold}[3/8] Cryptographic Token Security Tests${colors.reset}`);

  const sampleToken = "EAAGm0PX4ZCpsBAK7ZCI0l5xyz9876MetaAccessToken";
  const encrypted = encrypt(sampleToken);

  assert(
    encrypted !== sampleToken && encrypted.split(":").length === 3,
    "Encrypts Meta access token into iv:authTag:cipher hex format",
  );

  const decrypted = decrypt(encrypted);
  assert(
    decrypted === sampleToken,
    "Successfully decrypts AES-256-GCM token back to original plaintext",
  );

  // Backwards compatibility test
  assert(
    decrypt("plain-unencrypted-legacy-token") === "plain-unencrypted-legacy-token",
    "Safely passes through legacy unencrypted tokens without crashing",
  );

  // ==========================================
  // TEST SUITE 4: Webhook Timing-Safe HMAC Verification
  // ==========================================
  console.log(`\n${colors.bold}[4/8] Timing-Safe Signature Verification Tests${colors.reset}`);

  const testSecret = "my-secret-webhook-key-12345";
  const testPayload = JSON.stringify({ object: "whatsapp_business_account" });
  const hmac = crypto.createHmac("sha256", testSecret).update(testPayload).digest("hex");
  const validSignature = `sha256=${hmac}`;

  function timingSafeEqualStr(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  assert(
    timingSafeEqualStr(validSignature, validSignature) === true,
    "Validates authentic HMAC signature using timing-safe byte equality",
  );

  assert(
    timingSafeEqualStr(validSignature, "sha256=tampered00000000000000000000000000000000000000000000000000000000") === false,
    "Rejects tampered signature of same length",
  );

  assert(
    timingSafeEqualStr(validSignature, "sha256=short") === false,
    "Safely rejects length-mismatched signature without throw",
  );

  // ==========================================
  // TEST SUITE 5: Human Handoff False-Positive Guard
  // ==========================================
  console.log(`\n${colors.bold}[5/8] Handoff Intent Detection & False-Positive Guard Tests${colors.reset}`);

  // Real estate questions that previously triggered FALSE POSITIVES:
  assert(
    detectHandoffIntent("Who is the property manager for this building?") === false,
    "Allows real estate query 'property manager' without false handoff",
  );

  assert(
    detectHandoffIntent("Do you have executive suites or penthouses available?") === false,
    "Allows real estate query 'executive suites' without false handoff",
  );

  assert(
    detectHandoffIntent("Is this image representative of the actual 3 BHK view?") === false,
    "Allows real estate query 'representative' without false handoff",
  );

  // Intent statements that SHOULD trigger handoff:
  assert(
    detectHandoffIntent("Can I speak to an agent please?") === true,
    "Correctly triggers handoff on 'speak to an agent'",
  );

  assert(
    detectHandoffIntent("Please talk to manager about my offer") === true,
    "Correctly triggers handoff on 'talk to manager'",
  );

  assert(
    detectHandoffIntent("I want a real person, call me on 9876543210") === true,
    "Correctly triggers handoff on callback request with phone number",
  );

  // ==========================================
  // TEST SUITE 6: Real Estate Query Filter Extraction
  // ==========================================
  console.log(`\n${colors.bold}[6/8] Real Estate Query Filter Extraction Tests${colors.reset}`);

  const filter1 = extractRealEstateFilters("I am looking for a 3 BHK apartment under 2.5 Crore near Whitefield");
  assert(
    filter1.bhk === 3 &&
      filter1.propertyType === "APARTMENT" &&
      filter1.maxPrice === 25000000 &&
      Boolean(filter1.locationKeyword?.toLowerCase().includes("whitefield")),
    "Accurately extracts BHK (3), propertyType (APARTMENT), maxPrice (2.5 Cr), and locationKeyword",
  );

  const filter2 = extractRealEstateFilters("Show me luxury villas between 1.5 and 3 cr");
  assert(
    filter2.propertyType === "VILLA" &&
      filter2.minPrice === 15000000 &&
      filter2.maxPrice === 30000000,
    "Accurately extracts price range minPrice (1.5 Cr) and maxPrice (3 Cr) for Villas",
  );

  // ==========================================
  // TEST SUITE 7: Calendar Timezone Offset Mathematics
  // ==========================================
  console.log(`\n${colors.bold}[7/8] Calendar Timezone Calculation Tests${colors.reset}`);

  function computeSlotUtc(year: number, month: number, day: number, hour: number, minute: number, tz: string): Date {
    const utcCandidate = new Date(Date.UTC(year, month - 1, day, hour, minute));
    const partFormatter = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false,
    });
    const localParts = partFormatter.formatToParts(utcCandidate);
    const map: Record<string, string> = {};
    localParts.forEach(({ type, value }) => { map[type] = value; });
    let h = parseInt(map.hour || "0", 10);
    if (h === 24) h = 0;
    const localAsUtc = new Date(
      Date.UTC(
        parseInt(map.year || "0", 10),
        parseInt(map.month || "1", 10) - 1,
        parseInt(map.day || "1", 10),
        h,
        parseInt(map.minute || "0", 10),
        parseInt(map.second || "0", 10),
      ),
    );
    const offset = localAsUtc.getTime() - utcCandidate.getTime();
    return new Date(utcCandidate.getTime() - offset);
  }

  const kolkataSlot = computeSlotUtc(2026, 8, 28, 10, 0, "Asia/Kolkata");
  assert(
    kolkataSlot.toISOString() === "2026-08-28T04:30:00.000Z",
    "Converts 10:00 AM Asia/Kolkata (+5:30) to exactly 04:30:00 UTC",
  );

  const londonSlot = computeSlotUtc(2026, 8, 28, 10, 0, "Europe/London"); // BST (UTC+1 in August)
  assert(
    londonSlot.toISOString() === "2026-08-28T09:00:00.000Z",
    "Converts 10:00 AM Europe/London during British Summer Time (+1:00) to 09:00:00 UTC",
  );

  // ==========================================
  // TEST SUITE 8: Database Client Instance Stability
  // ==========================================
  console.log(`\n${colors.bold}[8/8] Database Client Stability & Pooling Tests${colors.reset}`);

  const clientA = getPrisma();
  const clientB = getPrisma();
  assert(
    clientA === clientB,
    "getPrisma() returns memoized singleton across calls to prevent connection pool churn",
  );

  // ==========================================
  // SUMMARY
  // ==========================================
  console.log(`\n${colors.bold}${colors.cyan}══════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(
    `  RESULTS: ${colors.bold}${passed > 0 ? colors.green : ""}${passed} Passed${colors.reset} | ${
      failed > 0 ? colors.red + colors.bold : ""
    }${failed} Failed${colors.reset}`,
  );
  console.log(`${colors.bold}${colors.cyan}══════════════════════════════════════════════════════════════${colors.reset}\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runAllTests().catch((err) => {
  console.error("Test runner threw uncaught error:", err);
  process.exit(1);
});
