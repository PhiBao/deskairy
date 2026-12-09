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
function fmtCompactMoney(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e9) return `$${(n / 1e9).toFixed(2)}B`; if (a >= 1e6) return `$${(n / 1e6).toFixed(2)}M`; if (a >= 1e3) return `$${(n / 1e3).toFixed(1)}k`;
  return `$${n.toFixed(2)}`;
}
/**
 * Own deskairy score in plain English. NOT a CoinGecko field; NOT advice.
 * Math unchanged: clear signals add points, warnings subtract, unknowns add nothing
 * and lower confidence. Fewer than 3 known signals => no numeric score (never fake 0).
 */
export function ownTrustScore(t: CoinGeckoTrust, smartMoneyCount?: number, extra?: OwnScoreExtra): OwnScore {
  const factors: string[] = [];
  const factorsPlain: { status: "good" | "bad" | "unknown"; text: string }[] = [];
  let known = 0, total = 0; let score = 0;
  let unknown = 0;
  const add = (cond: boolean | undefined, w: number, good: string, bad: string, unk: string) => {
    if (cond === true) { score += w; total += w; known++; factors.push("+ " + good); factorsPlain.push({ status: "good", text: good }); }
    else if (cond === false) { total += w; known++; factors.push("- " + bad); factorsPlain.push({ status: "bad", text: bad }); }
    else { unknown++; factors.push("? " + unk); factorsPlain.push({ status: "unknown", text: unk }); }
  };
  const gtPct = typeof t.gtScore === "number" ? `${Math.round(t.gtScore)}/100` : "unknown";
  const top10 = typeof t.top10HoldersPct === "number" ? `${t.top10HoldersPct.toFixed(1)}%` : "unknown";
  const dev = typeof t.developerHoldingPct === "number" ? `${Number(t.developerHoldingPct.toFixed(2))}%` : "unknown";
  const holdersN = extra?.holdersCount ?? t.holdersCount;
  const liq = typeof extra?.liquidityUsd === "number" ? fmtCompactMoney(extra.liquidityUsd) : "unknown";

  add(t.gtVerified, 8,
    "CoinGecko verified this token (GT Verified badge)",
    "Not GT Verified by CoinGecko",
    "GT verification unknown — no data");
  add(typeof t.gtScore === "number" ? t.gtScore >= 70 : undefined, 10,
    `CoinGecko health score is high (${gtPct})`,
    `CoinGecko health score is low (${gtPct})`,
    "CoinGecko health score unknown — no data");
  add(t.isHoneypot === false ? true : t.isHoneypot === true ? false : undefined, 12,
    "Not flagged as a honeypot by CoinGecko",
    "CoinGecko flags this as a honeypot risk",
    "Honeypot check unknown — CoinGecko couldn't tell (unknown never counts as safe)");
  add(t.mintAuthorityRevoked, 8,
    "Mint authority is off — the team can't print new tokens",
    "Mint authority is ON — new tokens can still be created",
    "Mint authority unknown — no data");
  add(t.freezeAuthorityRevoked, 8,
    "Freeze authority is off — wallets can't be frozen by the authority",
    "Freeze authority is ON — wallets can still be frozen",
    "Freeze authority unknown — no data");
  add(typeof t.top10HoldersPct === "number" ? t.top10HoldersPct < 50 : undefined, 8,
    `Top 10 wallets hold ${top10} — reasonably spread out`,
    `Top 10 wallets hold ${top10} — concentrated (dump risk sits with few wallets)`,
    "Top-10 holder share unknown — no data");
  add(typeof t.trustScore === "number" ? t.trustScore > 0 : undefined, 6,
    "A venue trust score is available for this asset",
    "Venue trust score is zero/unavailable",
    "Venue trust score unknown — no data");
  add(typeof t.developerHoldingPct === "number" ? t.developerHoldingPct < 1 : undefined, 4,
    `Developer holds ${dev} — under 1%`,
    `Developer still holds ${dev}`,
    "Developer holding unknown — no data");
  add(t.isNsfw === false ? true : t.isNsfw === true ? false : undefined, 2,
    "Not flagged NSFW by CoinGecko",
    "Flagged NSFW by CoinGecko",
    "NSFW flag unknown — no data");
  add(typeof extra?.liquidityUsd === "number" ? extra.liquidityUsd >= 10000 : undefined, 6,
    `Top pools hold ${liq} liquidity (≥$10k)`,
    `Top pools hold only ${liq} liquidity (<$10k — thin)`,
    "Pool liquidity unknown — no data");
  add(typeof holdersN === "number" ? holdersN > 0 : undefined, 4,
    `${holdersN?.toLocaleString(undefined, { maximumFractionDigits: 0 })} holders`,
    "No holders recorded",
    "Holder count unknown — no data");
  add(extra?.deploymentKnown ? true : extra?.deploymentKnown === false ? false : undefined, 2,
    "Deployment date is known (token has visible history)",
    "Deployment date unknown in on-chain data",
    "Deployment date unknown — no data");
  if (typeof smartMoneyCount === "number") {
    total += 6; known++;
    if (smartMoneyCount > 0) { score += 6; const txt = `${smartMoneyCount} smart-money wallet${smartMoneyCount > 1 ? "s are" : " is"} active in this window (Nansen)`; factors.push("+ " + txt); factorsPlain.push({ status: "good", text: txt }); }
    else { const txt = "No smart-money wallets active in this window (Nansen)"; factors.push("- " + txt); factorsPlain.push({ status: "bad", text: txt }); }
  }

  const coverage = known + unknown;
  const value = total && known >= 3 ? Math.round((score / total) * 100) : undefined;
  const confidence = known === 0 ? "unknown" : known < 3 ? "low" : known / (coverage || 1) > 0.6 ? "medium" : "low";
  const verdictLabel = value === undefined ? "Not enough data" : value >= 75 ? "Stronger signals" : value >= 50 ? "Mixed signals" : value >= 25 ? "Weaker signals" : "Weakest signals";
  const plainSummary = value === undefined
    ? "Not enough checks had data to score this token. Unknowns are never counted as safe — try a more established token, or check again later."
    : value >= 75 ? "Most available safety signals look strong. Unknowns were ignored, never counted as safe."
    : value >= 50 ? "Signals are mixed — some checks passed, others warned or had no data. Read the list below, not just the number."
    : value >= 25 ? "Several warnings showed up. Read the list below before doing anything."
    : "Most known signals warned. Read the list below before doing anything.";
  return {
    label: OWN_SCORE_LABEL,
    methodology: "Plain-English version: clear safety signals add points, warnings subtract, and unknowns add nothing (they lower confidence). Fewer than 3 known checks means no numeric score at all — never a fake 0. This is deskairy's own score, not CoinGecko's, and not financial advice.",
    value, confidence, factors, factorsPlain, verdictLabel, plainSummary, notAdvice: true,
  };
}

function num(v: unknown): number | undefined { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
function bool(v: unknown): boolean | undefined { return typeof v === "boolean" ? v : v === "yes" ? true : v === "no" ? false : undefined; }
function tri(v: unknown): boolean | "unknown" | undefined { return v === "unknown" ? "unknown" : bool(v); }
