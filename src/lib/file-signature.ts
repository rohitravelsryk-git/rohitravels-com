/**
 * Detects a file's real type from its leading bytes, so uploads are stored with
 * the type the content actually has rather than the one the browser claimed.
 * Returns null for anything that is not a PDF, JPG, PNG or WEBP.
 */
export function detectUploadType(bin: Uint8Array): "application/pdf" | "image/png" | "image/jpeg" | "image/webp" | null {
  if (bin[0] === 0x25 && bin[1] === 0x50 && bin[2] === 0x44 && bin[3] === 0x46) return "application/pdf";
  if (bin[0] === 0x89 && bin[1] === 0x50 && bin[2] === 0x4e && bin[3] === 0x47) return "image/png";
  if (bin[0] === 0xff && bin[1] === 0xd8 && bin[2] === 0xff) return "image/jpeg";
  if (
    bin[0] === 0x52 && bin[1] === 0x49 && bin[2] === 0x46 && bin[3] === 0x46 &&
    bin[8] === 0x57 && bin[9] === 0x45 && bin[10] === 0x42 && bin[11] === 0x50
  ) return "image/webp";
  return null;
}

/** Stops a spreadsheet from running a cell as a formula when an export is opened. */
export function neutralizeSpreadsheetCell(value: unknown): string {
  const s = String(value ?? "");
  // Amounts and phone numbers ("-500", "+92 300 1234567") contain no letters, so
  // they cannot call a spreadsheet function and are left exactly as written.
  if (/^[+\-]?[\d\s().,\-]+$/.test(s)) return s;
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}
