import { describe, it, expect } from "vitest";
import { buildNansenVerdict, truncAddr } from "@workspace/core";

describe("Nansen verdict summarizer (human lines; honest unknown; not advice)", () => {
  it("summarizes token info + who-bought-sold + flows", () => {
    const v = buildNansenVerdict({
      tokenInfo: { name: "Solana", symbol: "SOL", token_details: { token_deployment_date: "2021-11-01", market_cap_usd: 100 }, spot_metrics: { buy_volume_usd: 10, sell_volume_usd: 4, unique_buyers: 5, unique_sellers: 3, total_holders: null } },
      whoBoughtSold: [{ address: "DM9rMxXWSncHv5sFuvUuWaq3ByzEqsoi3ZAo6YYescx5", bought_volume_usd: 100, sold_volume_usd: 20, net_volume_usd: 80 }],
      flows: [{ smart_trader_net_flow_usd: -5, whale_net_flow_usd: 7 }],
      firstFunder: { address: "11111111111111111111111111111111" },
      relatedWallets: [{}, {}], counterparties: [{}], labels: [],
    });
    expect(v.tokenInfo?.symbol).toBe("SOL");
    expect(v.topTraders[0].boughtUsd).toBe(100);
    expect(v.flows?.smartTraderNetUsd).toBe(-5);
    expect(v.funding.relatedCount).toBe(2);
    expect(v.funding.firstFunder).toBeTruthy();
    expect(v.note).toMatch(/NOT advice/);
  });
  it("empty inputs honest (no fabricated verdict)", () => {
    const v = buildNansenVerdict({});
    expect(v.topTraders).toEqual([]); expect(v.labelsCount).toBe(0); expect(v.funding.relatedCount).toBe(0);
  });
  it("truncAddr", () => { expect(truncAddr("DM9rMxXWSncHv5sFuvUuWaq3ByzEqsoi3ZAo6YYescx5")).toMatch(/DM9rMx…scx5/); });
});
