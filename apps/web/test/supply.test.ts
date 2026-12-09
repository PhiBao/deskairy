import { describe, it, expect } from "vitest";
import { parseSupplyBreakdown, parseTopHolders } from "@workspace/core";

describe("friendly supply parsing (no raw JSON dump needed; honest not-provided)", () => {
  it("SOL: circulating % + outstanding 0 treated as not provided", () => {
    const s = parseSupplyBreakdown({ supply_data: { total_supply: 638952457, circulating_supply: 593866032, outstanding_supply: 0, non_circulating_supply: null, last_updated: "2026-12-09T16:49:00Z" }, non_circulating_wallets: [] });
    expect(s.circulatingPct).toBeCloseTo(92.94, 1);
    expect(s.outstandingSupply).toBeUndefined();
    expect(s.summary).toMatch(/circulating/);
  });
  it("top holders: listed vs labelled-adjusted", () => {
    const t = parseTopHolders({ data: { attributes: { holders: [
      { rank: 1, address: "A1111111111111111111111111111111111111111", label: "LP", percentage: "10.5" },
      { rank: 2, address: "B2222222222222222222222222222222222222222", label: null, percentage: "5.25" },
    ] } } });
    expect(t.listedTop10Pct).toBeCloseTo(15.75);
    expect(t.labelledAdjusted?.adjustedTop10Pct).toBeCloseTo(5.25);
    expect(t.summary).toMatch(/Top 2 wallets hold/);
  });
  it("empty inputs honest unknown", () => {
    expect(parseSupplyBreakdown(null).summary).toMatch(/unavailable/);
    expect(parseTopHolders(null).summary).toMatch(/unavailable/);
  });
});
