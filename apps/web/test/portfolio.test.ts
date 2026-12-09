import { describe, it, expect } from "vitest";
import { analyzePortfolio, rwaUnderlying } from "@workspace/core";

describe("portfolio health + taste (OUR calc; NOT advice; insufficient-data honest)", () => {
  it("tokenized-heavy wallet: shares, taste, health numeric", () => {
    const p = analyzePortfolio({
      holdings: [
        { address: "XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN", symbol: "GOOGLx", name: "Alphabet xStock", coinId: "alphabet-xstock", valueUsd: 600000, reserveUsd: 1405140, change24hPct: -0.2 },
        { address: "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB", symbol: "TSLAx", name: "Tesla xStock", coinId: "tesla-xstock", valueUsd: 500000, reserveUsd: 1650000, change24hPct: 0.9 },
        { address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", name: "USD Coin", valueUsd: 100000, reserveUsd: 5000000 },
      ],
      realizedUsd: 1000, unrealizedUsd: -100,
      pnlStats: [{ symbol: "TSLAx", address: "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB", realizedUsd: 900 }],
      smartMoneyMints: ["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"],
    });
    expect(p.rwaPct).toBeGreaterThan(80);
    expect(p.tokenized.map(h => h.symbol)).toContain("GOOGLx");
    expect(p.tokenized[0].rwaUnderlying).toBeTruthy();
    expect(p.tasteTags.join(" ")).toMatch(/Tokenized/);
    expect(p.tasteSummary).toMatch(/taste/i);
    expect(typeof p.health.value).toBe("number");
    expect(p.health.label).toMatch(/OUR calc/); expect(p.health.notAdvice).toBe(true);
    expect(p.smartMoneyOverlap.map(h => h.symbol)).toContain("USDC");
    expect(p.pnl?.best?.symbol).toBe("TSLAx");
  });
  it("insufficient holdings -> no numeric score (never fake 0)", () => {
    const p = analyzePortfolio({ holdings: [{ symbol: "SOL", valueUsd: 100, reserveUsd: 999999 }] });
    expect(p.health.value).toBeUndefined(); expect(p.health.confidence).toBe("unknown");
  });
  it("thin liquidity surfaces as speculative + penalised", () => {
    const p = analyzePortfolio({ holdings: [
      { symbol: "AAA", valueUsd: 60000, reserveUsd: 5000 }, { symbol: "BBB", valueUsd: 40000, reserveUsd: 500000 },
    ]});
    expect(p.speculative.map(h => h.symbol)).toContain("AAA");
    expect(p.illiquidPct).toBeCloseTo(60, 0);
  });
  it("rwaUnderlying maps xStock symbols; plain tokens undefined", () => {
    expect(rwaUnderlying("NVDAx", "NVIDIA xStock", "nvidia-xstock")).toBe("NVDA");
    expect(rwaUnderlying("SOL", "Solana", "solana")).toBeUndefined();
  });
});
