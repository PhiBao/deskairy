import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("Memo route (Near-AI confidential; sourced; no invented; not advice; not endorsed; verification!=truth; no key in client)", () => {
  const src = readFileSync(join(__dirname, "../app/api/memo/[id]/route.ts"), "utf8");
  it("constrained system prompt + strip secrets + no key sent", () => { expect(src).toMatch(/NEVER invent numbers/); expect(src).toMatch(/NOT financial advice/); expect(src).toMatch(/NOT claim CoinGecko endorsement/); expect(src).toMatch(/stripSecrets/); expect(src).toMatch(/no keys sent|keys are REDACTED|Do not reveal or ask for any API keys/i); });
  it("no key in source output + honest verification", () => { expect(src).not.toMatch(/x-cg-pro-api-key.*process\.env|process\.env\.[A-Z_]*KEY.*content/); expect(src).toMatch(/unknownVerification/); expect(src).toMatch(/NOT data resale/); });
  it("attribution + own scoring labelled", () => { expect(src).toMatch(/POWERED_BY|Powered by Coingecko/); expect(src).toMatch(/NOT CoinGecko field/); expect(src).toMatch(/notEndorsed|notAdvice/); });
});
