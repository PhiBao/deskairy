// Multi-source fusion + own scoring + provenance. NOT CoinGecko field. NOT advice. No fabricated.
import type { CanonicalAsset, CoinGeckoTrust, OwnScore, Provenance } from "./types";
import { OWN_SCORE_LABEL } from "./scoring";

/** Flatten provenance from many results. */
export function collectProvenance(...groups: (Provenance[] | undefined)[]): Provenance[] {
  return groups.flatMap(g => g || []);
}

/** Build canonical from CoinGecko search + token info. Honest unknown. */
export function canonicalFromCoinGecko(search?: any, tokenInfo?: any, platform = "solana", solanaMint?: string): CanonicalAsset {
  const sCoin = (search?.coins || [])[0];
  const attrs = tokenInfo?.data?.attributes || {};
  return {
    coinId: sCoin?.id || attrs.coingecko_coin_id || undefined,
    coingeckoCoinId: attrs.coingecko_coin_id || sCoin?.id || undefined,
    rwaId: undefined,
    assetPlatformId: platform,
    solanaMint: solanaMint || sCoin?.platforms?.solana || attrs.address || undefined,
    symbol: (sCoin?.symbol || attrs.symbol || attrs.name || "").toString().toUpperCase() || undefined,
    name: sCoin?.name || attrs.name || undefined,
    isSolanaNative: platform === "solana",
    unvalued: attrs.value_usd === null ? true : undefined,
  };
}

/** CoinGecko-computed trust passthrough (attributed), NOT our own scoring. */
export function coinGeckoTrust(tokenInfo?: any, market?: any): CoinGeckoTrust {
  const a = tokenInfo?.data?.attributes || {};
  return {
    gtScore: num(a.gt_score ?? market?.gt_score),
    gtVerified: bool(a.gt_verified ?? market?.gt_verified),
    gtBreakdown: a.gt_score_details || undefined,
    trustScore: num(market?.trust_score ?? a.trust_score),
    trustScoreRank: num(market?.trust_score_rank ?? a.trust_score_rank),
    isHoneypot: tri(a.is_honeypot ?? market?.is_honeypot),
    mintAuthorityRevoked: a.mint_authority === "no" ? true : a.mint_authority === "yes" ? false : a.mint_authority_revoked === true ? true : a.mint_authority_revoked === false ? false : undefined,
    freezeAuthorityRevoked: a.freeze_authority === "no" ? true : a.freeze_authority === "yes" ? false : a.freeze_authority_revoked === true ? true : a.freeze_authority_revoked === false ? false : undefined,
    top10HoldersPct: num(a.holders?.distribution_percentage?.top_10 ?? a.top_10_holders_percentage ?? market?.top_10_holders_percentage),
    holdersCount: num(a.holders?.count),
    developerHoldingPct: num(a.developer_holding_percentage),
    isAnomalous: bool(a.is_anomalous),
    isNsfw: bool(a.is_nsfw),
    source: "CoinGecko",
  };
}

/**
 * Own transparent score. NOT CoinGecko field; NOT advice. Unknown if key inputs missing.
 * Conservative: missing safety data => lower confidence, not a fake high score.
 */
export interface OwnScoreExtra { liquidityUsd?: number; holdersCount?: number; deploymentKnown?: boolean }
export function ownTrustScore(t: CoinGeckoTrust, smartMoneyCount?: number, extra?: OwnScoreExtra): OwnScore {
  const factors: string[] = [];
  let known = 0, total = 0; let score = 0;
  let unknown = 0;
  const add = (cond: boolean | undefined, w: number, label: string) => { if (cond === true) { score += w; total += w; known++; factors.push("+ " + label); } else if (cond === false) { total += w; known++; factors.push("- " + label); } else { unknown++; factors.push("? " + label); } };
  add(t.gtVerified, 8, "GT verified");
  add(typeof t.gtScore === "number" ? t.gtScore >= 70 : undefined, 10, "GT score >= 70");
  add(t.isHoneypot === false ? true : t.isHoneypot === true ? false : undefined, 12, "not honeypot (unknown is not proof of safety)");
  add(t.mintAuthorityRevoked, 8, "mint authority revoked");
  add(t.freezeAuthorityRevoked, 8, "freeze authority revoked");
  add(typeof t.top10HoldersPct === "number" ? t.top10HoldersPct < 50 : undefined, 8, "top10 holders < 50%");
  add(typeof t.trustScore === "number" ? t.trustScore > 0 : undefined, 6, "venue trust score present");
  add(typeof t.developerHoldingPct === "number" ? t.developerHoldingPct < 1 : undefined, 4, "developer holding < 1%");
  add(t.isNsfw === false ? true : t.isNsfw === true ? false : undefined, 2, "not NSFW-flagged");
  add(typeof extra?.liquidityUsd === "number" ? extra.liquidityUsd >= 10000 : undefined, 6, "pool liquidity >= $10k (CoinGecko top pools)");
  add(typeof (extra?.holdersCount ?? t.holdersCount) === "number" ? (extra?.holdersCount ?? t.holdersCount)! > 0 : undefined, 4, "holders present");
  add(extra?.deploymentKnown ? true : extra?.deploymentKnown === false ? false : undefined, 2, "deployment date known (Nansen)");
  if (typeof smartMoneyCount === "number") { total += 6; if (smartMoneyCount > 0) { score += 6; factors.push("+ smart money present"); } else factors.push("- no smart money"); known++; }
  // Insufficient known signals => NO numeric score (never a fake 0). 0 only when known signals genuinely score 0 with enough coverage.
  const coverage = known + unknown;
  const value = total && known >= 3 ? Math.round((score / total) * 100) : undefined;
  const confidence = known === 0 ? "unknown" : known < 3 ? "low" : known / (coverage || 1) > 0.6 ? "medium" : "low";
  return { label: OWN_SCORE_LABEL, methodology: "Weighted sum over available verified signals; missing safety data lowers confidence and can return no score (insufficient data) instead of 0; never a guarantee; not advice; not a CoinGecko field.", value, confidence, factors, notAdvice: true };
}

function num(v: unknown): number | undefined { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
function bool(v: unknown): boolean | undefined { return typeof v === "boolean" ? v : v === "yes" ? true : v === "no" ? false : undefined; }
function tri(v: unknown): boolean | "unknown" | undefined { return v === "unknown" ? "unknown" : bool(v); }
