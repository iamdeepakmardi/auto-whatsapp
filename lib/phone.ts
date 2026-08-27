// lib/phone.ts

/**
 * Normalizes phone numbers to standard E.164 format (+[country code][number]).
 *
 * Handles:
 * - Already fully formatted E.164 (e.g. "+919876543210", "+447911123456")
 * - 10-digit national numbers without country code (e.g. "9876543210" -> "+919876543210")
 * - Numbers with leading domestic trunk prefix "0" (e.g. "09876543210" -> "+919876543210")
 * - Numbers with country code but missing "+" (e.g. "919876543210" -> "+919876543210")
 * - Numbers with spaces, dashes, parentheses or formatting characters
 *
 * @param rawPhone The raw input string or number
 * @param defaultCountryCode Default country code prefix including + (defaults to "+91")
 */
export function normalizePhoneNumber(
  rawPhone: string | number | null | undefined,
  defaultCountryCode = "+91",
): string {
  if (!rawPhone) return "";

  const trimmed = String(rawPhone).trim();
  const cleanDefault = defaultCountryCode.startsWith("+")
    ? defaultCountryCode
    : `+${defaultCountryCode}`;
  const defaultDigits = cleanDefault.replace(/\D/g, "");

  // If already starts with "+", simply remove all non-digits except the leading "+"
  if (trimmed.startsWith("+")) {
    const digits = trimmed.slice(1).replace(/\D/g, "");
    return digits ? `+${digits}` : "";
  }

  // Extract all digits
  let digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";

  // If 11 digits and starts with 0 (e.g. 09876543210 in India or 07911123456 in UK)
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
    return `${cleanDefault}${digits}`;
  }

  // If 10 digits (standard mobile format in India, US, etc.)
  if (digits.length === 10) {
    return `${cleanDefault}${digits}`;
  }

  // If it already starts with the default country code digits (e.g. 919876543210)
  if (
    defaultDigits &&
    digits.startsWith(defaultDigits) &&
    digits.length === defaultDigits.length + 10
  ) {
    return `+${digits}`;
  }

  // Fallback: prepend "+" to digits
  return `+${digits}`;
}

/**
 * Validates if a normalized phone number has a realistic E.164 length (between 7 and 16 characters).
 */
export function isValidE164Phone(phone: string): boolean {
  return /^\+[1-9]\d{6,14}$/.test(phone);
}
