import { describe, it, expect } from "vitest"; import { readFileSync } from "node:fs"; import { join } from "node:path";
describe("wallet screen (CoinGecko + Nansen; Solana; read-only; not advice; not tax; honest null; no resale)", () => {
  const s = readFileSync(join(__dirname, "../app/wallet/[address]/page.tsx"), "utf8");
  it("honest", () => { expect(s).toMatch(/NOT advice/); expect(s).toMatch(/NOT tax advice/i); expect(s).toMatch(/null value_usd/); expect(s).toMatch(/NOT CoinGecko data resale/); expect(s).toMatch(/Solana/); });
});
