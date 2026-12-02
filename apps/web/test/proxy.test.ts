import { describe, it, expect } from "vitest";
import { allowed, ALLOW_PREFIXES } from "@/lib/allowlist";

describe("CoinGecko proxy allowlist (read-only; no key params; no traversal)", () => {
  it("allows known read-only prefixes", () => { for (const p of ["/ping", "/search", "/coins/solana", "/simple/price", "/onchain/networks/solana/tokens", "/rwas/list", "/news", "/insights", "/derivatives", "/onchain/wallets/x/pnl"]) expect(allowed(p)).toBe(true); });
  it("blocks unknown + traversal + key injection", () => { for (const p of ["/admin", "/../etc", "/coins/../secret", "/api_key=x", "/coins/x?apikey=LEAK", "/webhooks"]) expect(allowed(p)).toBe(false); });
  it("has prefixes", () => expect(ALLOW_PREFIXES.length).toBeGreaterThan(5));
});
