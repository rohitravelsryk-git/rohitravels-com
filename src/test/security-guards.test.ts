import { describe, expect, it } from "vitest";
import { detectUploadType, neutralizeSpreadsheetCell } from "@/lib/file-signature";
import { resolveLegacyRedirect } from "@/lib/legacy-redirects";

describe("upload type detection", () => {
  it("accepts a real PDF and rejects a disguised file", () => {
    expect(detectUploadType(new TextEncoder().encode("%PDF-1.7 ..."))).toBe("application/pdf");
    expect(detectUploadType(new TextEncoder().encode("<html><script>"))).toBeNull();
  });
});

describe("spreadsheet export cells", () => {
  it("neutralizes a passenger name that starts like a formula", () => {
    expect(neutralizeSpreadsheetCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(neutralizeSpreadsheetCell("ALI KHAN")).toBe("ALI KHAN");
  });
  it("leaves amounts and phone numbers exactly as written", () => {
    expect(neutralizeSpreadsheetCell(-500)).toBe("-500");
    expect(neutralizeSpreadsheetCell("+92 300 1234567")).toBe("+92 300 1234567");
  });
});

describe("canonical redirects", () => {
  it("never redirects to an outside site", () => {
    expect(resolveLegacyRedirect("//EVIL.COM")).toBeNull();
    expect(resolveLegacyRedirect("//evil.com/")).toBeNull();
  });
  it("still canonicalizes normal pages", () => {
    expect(resolveLegacyRedirect("/Services/")).toBe("/our-services");
  });
});
