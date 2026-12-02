import { describe, it, expect } from "vitest";
import { stripSecrets, unknownVerification } from "@workspace/verify";

describe("Near-AI verification + secret hygiene", () => {
  it("unknown verification; verifies hardware+signature NOT truth", () => { const v = unknownVerification(); expect(v.attestationVerified).toBe("unknown"); expect(v.responseSignatureVerified).toBe("unknown"); expect(v.verifiesHardwareAndSignatureNotTruth).toBe(true); expect(v.provider).toBe("near"); });
  it("stripSecrets redacts keys + bearer + sk-", () => {
    const s = stripSecrets("x-cg-pro-api-key=AAA apikey=BBB Authorization: Bearer CCC NEAR_AI_API_KEY=DDD sk-abcdef1234567890 COINGECKO_API_KEY=EEE");
    expect(s).not.toContain("AAA"); expect(s).not.toContain("BBB"); expect(s).not.toContain("CCC"); expect(s).not.toContain("DDD"); expect(s).not.toContain("EEE"); expect(s).not.toContain("sk-abcdef"); expect(s).toContain("REDACTED");
  });
});
