import { describe, it, expect } from "vitest";
import { sanitizeUrl, prov, DEFAULT_DISCLAIMER, type Provenance } from "@workspace/core";
import { unknownVerification } from "@workspace/verify";

describe("Proof artifacts (no fabricated; reproducible; no key; verification!=truth; attribution; not advice)", () => {
  it("provenance sanitized + timestamped + source", () => { const p: Provenance = prov("coingecko", "https://pro-api.coingecko.com/api/v3/ping?x-cg-pro-api-key=SECRET", "https://www.coingecko.com"); expect(p.request).not.toContain("SECRET"); expect(p.retrievedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/); expect(p.source).toBe("coingecko"); expect(p.sourceLink).toBe("https://www.coingecko.com"); });
  it("sanitizeUrl strips secrets", () => { expect(sanitizeUrl("https://x/y?apikey=Z&a=1")).not.toContain("Z"); });
  it("verification honest not truth", () => { const v = unknownVerification(); expect(v.verifiesHardwareAndSignatureNotTruth).toBe(true); expect(v.attestationVerified).toBe("unknown"); });
  it("disclaimer complete", () => { for (const k of ["notAdvice","notEndorsed","dataAsIs","ownScoring","poweredBy","dataBy","noResale"] as const) expect(DEFAULT_DISCLAIMER[k].length).toBeGreaterThan(0); });
});
