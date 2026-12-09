import { describe, it, expect } from "vitest"; import { readFileSync } from "node:fs"; import { join } from "node:path";
describe("wallet/portfolio screens (CoinGecko + Nansen; Solana; read-only; not advice; not tax; honest null; no resale; health+taste)", () => {
  const page = readFileSync(join(__dirname, "../app/wallet/[address]/page.tsx"), "utf8");
  const section = readFileSync(join(__dirname, "../components/PortfolioSection.tsx"), "utf8");
  const portfolio = readFileSync(join(__dirname, "../app/portfolio/page.tsx"), "utf8");
  const both = page + section + portfolio;
  it("honest + health/taste present", () => {
    expect(both).toMatch(/NOT advice/); expect(both).toMatch(/NOT tax advice/i); expect(both).toMatch(/null value_usd/);
    expect(both).toMatch(/NOT CoinGecko data resale/); expect(both).toMatch(/Solana/);
    expect(section).toMatch(/Portfolio health/); expect(section).toMatch(/Interesting taste/); expect(section).toMatch(/Smart-money overlap/);
    expect(portfolio).toMatch(/Connect your Solana wallet/);
  });
});
