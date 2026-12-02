import { describe, it, expect } from "vitest"; import { readFileSync } from "node:fs"; import { join } from "node:path";
describe("smart-money screen (Nansen; not advice; not copy; not endorsed; honest)", () => {
  const s = readFileSync(join(__dirname, "../app/smart-money/page.tsx"), "utf8");
  it("honest", () => { expect(s).toMatch(/NOT advice/); expect(s).toMatch(/NOT copy-trade guarantee/); expect(s).toMatch(/NOT CoinGecko endorsement/); expect(s).toMatch(/not fabricated/); });
});
