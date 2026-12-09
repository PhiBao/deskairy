import { describe, it, expect } from "vitest"; import { readFileSync } from "node:fs"; import { join } from "node:path";
describe("token screen (CoinGecko trust NOT own; own score labelled; Solana perps; verification; not advice; not endorsed)", () => {
  const s = readFileSync(join(__dirname, "../app/token/[id]/page.tsx"), "utf8");
  it("honest + perps + verify", () => { expect(s).toMatch(/NOT our scoring/); expect(s).toMatch(/NOT a CoinGecko field/); expect(s).toMatch(/Solana perps/); expect(s).toMatch(/Verification status \(Near AI\)/); expect(s).toMatch(/Powered by Coingecko/); expect(s).toMatch(/NOT advice/); expect(s).toMatch(/NOT endorsed/); });
});
