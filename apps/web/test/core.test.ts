import { describe, it, expect } from "vitest";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, sanitizeUrl, DEFAULT_DISCLAIMER, POWERED_BY, DATA_BY, looksLikeSolanaAddress, WRAPPED_SOL_ADDRESS, classifyInput } from "@workspace/core";

describe("canonical", () => {
  it("wrapped SOL shape", () => expect(looksLikeSolanaAddress(WRAPPED_SOL_ADDRESS)).toBe(true));
  it("narrative not mint", () => expect(classifyInput("solana").kind).toBe("narrative"));
  it("honest canonical", () => {
    const c = canonicalFromCoinGecko({ coins: [{ id: "solana", symbol: "SOL", name: "Solana" }] }, { data: { attributes: { coingecko_coin_id: "wrapped-solana", address: WRAPPED_SOL_ADDRESS } } }, "solana", WRAPPED_SOL_ADDRESS);
    expect(c.coinId).toBe("solana"); expect(c.symbol).toBe("SOL"); expect(c.solanaMint).toBe(WRAPPED_SOL_ADDRESS);
  });
});

describe("CoinGecko trust passthrough NOT own scoring", () => {
  it("reads gt + security, honest unknown", () => {
    const t = coinGeckoTrust({ data: { attributes: { gt_score: 89.6, gt_verified: true, mint_authority: "no", freeze_authority: "no", is_honeypot: "unknown" } } });
    expect(t.gtScore).toBeCloseTo(89.6); expect(t.gtVerified).toBe(true); expect(t.mintAuthorityRevoked).toBe(true); expect(t.isHoneypot).toBe("unknown"); expect(t.source).toBe("CoinGecko");
  });
});

describe("own scoring NOT a CoinGecko field", () => {
  it("labelled + not advice + unknown on missing", () => {
    const s = ownTrustScore({ source: "CoinGecko" });
    expect(s.notAdvice).toBe(true); expect(s.label).toMatch(/NOT a CoinGecko field/); expect(s.confidence).toBe("unknown");
  });
});

describe("provenance sanitizeUrl", () => {
  it("strips keys", () => {
    const u = sanitizeUrl("https://pro-api.coingecko.com/api/v3/ping?x-cg-pro-api-key=SECRET&a=1");
    expect(u).not.toContain("SECRET"); expect(u).toContain("a=1");
  });
});

describe("disclaimer + attribution", () => {
  it("Powered by Coingecko + not advice + not endorsed + no resale + own scoring", () => {
    expect(DEFAULT_DISCLAIMER.poweredBy).toBe(POWERED_BY); expect(POWERED_BY).toBe("Powered by Coingecko");
    expect(DEFAULT_DISCLAIMER.dataBy).toBe(DATA_BY); expect(DATA_BY).toBe("Data by Coingecko API");
    expect(DEFAULT_DISCLAIMER.notAdvice).toMatch(/Not investment advice/); expect(DEFAULT_DISCLAIMER.notEndorsed).toMatch(/Not endorsed/);
    expect(DEFAULT_DISCLAIMER.ownScoring).toMatch(/NOT a CoinGecko/); expect(DEFAULT_DISCLAIMER.noResale).toMatch(/not resold|not re-distributed/i);
  });
});

describe("trust mapping fixes (mint yes -> false; holders distribution; score gate)", () => {
  it("mint/freeze yes maps to false (not undefined)", () => {
    const t = coinGeckoTrust({ data: { attributes: { mint_authority: "yes", freeze_authority: "yes" } } });
    expect(t.mintAuthorityRevoked).toBe(false); expect(t.freezeAuthorityRevoked).toBe(false);
  });
  it("top10 + holders count from holders.distribution_percentage", () => {
    const t = coinGeckoTrust({ data: { attributes: { holders: { count: 9685030, distribution_percentage: { top_10: "41.4944" } } } } });
    expect(t.top10HoldersPct).toBeCloseTo(41.4944); expect(t.holdersCount).toBe(9685030);
  });
  it("insufficient known signals -> no numeric score (never fake 0)", () => {
    const s = ownTrustScore({ source: "CoinGecko" });
    expect(s.value).toBeUndefined(); expect(s.confidence).toBe("unknown");
  });
  it("enough known signals -> numeric score", () => {
    const s = ownTrustScore({ source: "CoinGecko", gtVerified: true, gtScore: 90, isHoneypot: false, mintAuthorityRevoked: true, freezeAuthorityRevoked: true, developerHoldingPct: 0, isNsfw: false, holdersCount: 100 }, 5, { liquidityUsd: 50000, deploymentKnown: true });
    expect(typeof s.value).toBe("number"); expect(s.confidence).not.toBe("unknown");
  });
});
