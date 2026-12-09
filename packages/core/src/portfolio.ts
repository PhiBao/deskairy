// Portfolio health + taste analysis. OUR calc only — NOT a CoinGecko/Nansen field. NOT financial advice. Honest unknown/insufficient-data.

export interface HoldingIn {
  address?: string; symbol?: string; name?: string; coinId?: string;
  valueUsd?: number | null; priceUsd?: number | null; change24hPct?: number | null; reserveUsd?: number | null; balance?: number | null;
}
export interface PnlStatIn { address?: string; symbol?: string; name?: string; realizedUsd?: number | null; unrealizedUsd?: number | null; buyCount?: number | null; sellCount?: number | null }

export interface HoldingOut extends HoldingIn {
  sharePct?: number; isStable: boolean; isSol: boolean; isRwa: boolean; rwaUnderlying?: string; illiquid: boolean;
}
export interface PortfolioAnalysis {
  totalValueUsd?: number; holdingsCount: number; valuedCount: number; unvaluedCount: number;
  top1Pct?: number; top3Pct?: number; top5Pct?: number; hhi?: number;
  stableUsd: number; stablePct?: number; solPct?: number; rwaUsd: number; rwaPct?: number;
  illiquidUsd: number; illiquidPct?: number; thinCount: number;
  topHoldings: HoldingOut[];
  tokenized: HoldingOut[];
  speculative: HoldingOut[];
  bestMover?: HoldingOut; worstMover?: HoldingOut;
  pnl?: { realizedUsd?: number; unrealizedUsd?: number; best?: PnlStatIn; worst?: PnlStatIn; tokensWithStats: number };
  smartMoneyOverlap: HoldingOut[];
  tasteTags: string[];
  tasteSummary: string;
  health: { value?: number; confidence: "unknown" | "low" | "medium" | "high"; label: string; methodology: string; factors: string[]; notAdvice: true };
  notAdvice: true;
}

const STABLE_SYMBOLS = new Set(["USDC", "USDT", "DAI", "FDUSD", "PYUSD", "TUSD"]);
const SOL_MINTS = new Set(["So11111111111111111111111111111111111111112", "11111111111111111111111111111111"]);
import { RWA_SYMBOL_TO_ID } from "./newslink";

export function rwaUnderlying(symbol?: string, name?: string, coinId?: string): string | undefined {
  const sym = (symbol || "").toUpperCase();
  const stripped = sym.endsWith("X") && sym.length > 2 ? sym.slice(0, -1) : sym;
  if (RWA_SYMBOL_TO_ID[stripped]) return stripped;
  if (RWA_SYMBOL_TO_ID[sym]) return sym;
  const n = (name || "").toLowerCase();
  if (n.includes("xstock") || n.includes("tokenized")) {
    for (const k of Object.keys(RWA_SYMBOL_TO_ID)) if (n.includes(k.toLowerCase())) return k;
    // xStock naming like "Tesla xStock" / "NVIDIA xStock"
    const m = n.match(/^([a-z]+)\s+xstock/); if (m) { const u = m[1].toUpperCase(); if (RWA_SYMBOL_TO_ID[u]) return u; }
  }
  if ((coinId || "").includes("xstock") || (coinId || "").includes("tokenized-stock")) {
    for (const [k, v] of Object.entries(RWA_SYMBOL_TO_ID)) if ((coinId || "").startsWith(v) || (coinId || "").includes(k.toLowerCase())) return k;
  }
  return undefined;
}

export function analyzePortfolio(input: {
  holdings: HoldingIn[]; pnlStats?: PnlStatIn[]; realizedUsd?: number | null; unrealizedUsd?: number | null;
  totalValueUsd?: number | null; smartMoneyMints?: Iterable<string>;
}): PortfolioAnalysis {
  const smart = new Set([...(input.smartMoneyMints || [])].map(x => String(x)));
  const valued = (input.holdings || []).filter(h => typeof h.valueUsd === "number" && Number.isFinite(h.valueUsd) && (h.valueUsd as number) > 0);
  const sumValued = valued.reduce((a, h) => a + (h.valueUsd as number), 0);
  const total = (typeof input.totalValueUsd === "number" && input.totalValueUsd > 0) ? input.totalValueUsd : (sumValued || undefined);

  const enriched: HoldingOut[] = valued.map(h => {
    const sym = (h.symbol || "").toUpperCase();
    const under = rwaUnderlying(h.symbol, h.name, h.coinId);
    const share = total ? ((h.valueUsd as number) / total) * 100 : undefined;
    return {
      ...h, sharePct: share,
      isStable: STABLE_SYMBOLS.has(sym),
      isSol: sym === "SOL" || SOL_MINTS.has(h.address || ""),
      isRwa: !!under, rwaUnderlying: under,
      illiquid: typeof h.reserveUsd === "number" && h.reserveUsd < 10000,
    };
  }).sort((a, b) => (b.valueUsd || 0) - (a.valueUsd || 0));

  const pctOf = (usd: number) => total ? (usd / total) * 100 : undefined;
  const stableUsd = enriched.filter(h => h.isStable).reduce((a, h) => a + (h.valueUsd || 0), 0);
  const solUsd = enriched.filter(h => h.isSol).reduce((a, h) => a + (h.valueUsd || 0), 0);
  const rwaUsd = enriched.filter(h => h.isRwa).reduce((a, h) => a + (h.valueUsd || 0), 0);
  const illiq = enriched.filter(h => h.illiquid);
  const illiquidUsd = illiq.reduce((a, h) => a + (h.valueUsd || 0), 0);
  const topPct = (n: number) => enriched.slice(0, n).reduce((a, h) => a + (h.valueUsd || 0), 0) / (total || 1) * 100;
  const hhi = total ? enriched.reduce((a, h) => a + Math.pow((h.valueUsd || 0) / total, 2), 0) : undefined;

  const movers = enriched.filter(h => typeof h.change24hPct === "number");
  const bestMover = movers.length ? [...movers].sort((a, b) => (b.change24hPct || 0) - (a.change24hPct || 0))[0] : undefined;
  const worstMover = movers.length ? [...movers].sort((a, b) => (a.change24hPct || 0) - (b.change24hPct || 0))[0] : undefined;

  const stats = (input.pnlStats || []).filter(s => typeof s.realizedUsd === "number" || typeof s.unrealizedUsd === "number");
  const pnl = (input.pnlStats || input.realizedUsd !== undefined) ? {
    realizedUsd: input.realizedUsd ?? undefined, unrealizedUsd: input.unrealizedUsd ?? undefined,
    best: stats.length ? [...stats].sort((a, b) => (b.realizedUsd || 0) - (a.realizedUsd || 0))[0] : undefined,
    worst: stats.length ? [...stats].sort((a, b) => (a.realizedUsd || 0) - (b.realizedUsd || 0))[0] : undefined,
    tokensWithStats: stats.length,
  } : undefined;

  const smartMoneyOverlap = enriched.filter(h => h.address && smart.has(h.address));

  // --- taste tags (descriptive only; NOT advice; NOT a recommendation) ---
  const tags: string[] = [];
  const stablePct = pctOf(stableUsd), solPct = pctOf(solUsd), rwaPct = pctOf(rwaUsd), illiqPct = pctOf(illiquidUsd);
  if (rwaPct !== undefined && rwaPct >= 50) tags.push("Tokenized-equity heavy");
  else if (rwaPct !== undefined && rwaPct >= 20) tags.push("Tokenized/RWA tilt");
  if (stablePct !== undefined && stablePct >= 50) tags.push("Stablecoin-heavy / cash-like");
  if (solPct !== undefined && solPct >= 40) tags.push("Solana-native heavy");
  if (illiquidUsd > 0 && illiqPct !== undefined && illiqPct >= 25) tags.push("Long-tail speculative (thin liquidity)");
  const top1 = enriched.length && total ? ((enriched[0].valueUsd || 0) / total) * 100 : undefined;
  if (top1 !== undefined && top1 >= 50) tags.push("Concentrated in one asset");
  else if (top1 !== undefined && top1 >= 35) tags.push("Top-heavy portfolio");
  if (enriched.length >= 15) tags.push("Diversified basket (15+ valued holdings)");
  if (smartMoneyOverlap.length) tags.push(`Overlaps ${smartMoneyOverlap.length} smart-money token${smartMoneyOverlap.length > 1 ? "s" : ""} (Nansen list)`);
  const tasteSummary = tags.length
    ? `Interesting taste (descriptive, not advice): ${tags.join(" · ")}.`
    : "Interesting taste: insufficient valued holdings to describe a pattern (honest unknown).";

  // --- health (OUR calc; insufficient data => no numeric score, never fake 0) ---
  const factors: string[] = []; let score = 100;
  if (valued.length < 2) {
    factors.push("Not enough priced holdings yet (fewer than 2) — so there is no numeric score. That's honest unknown, not a 0.");
  } else {
    if (top1 !== undefined && top1 >= 70) { score -= 35; factors.push(`Top holding is ${top1?.toFixed(1)}% — very concentrated, a lot rides on one token (-35)`); }
    else if (top1 !== undefined && top1 >= 50) { score -= 25; factors.push(`Top holding is ${top1?.toFixed(1)}% — concentrated (-25)`); }
    else if (top1 !== undefined && top1 >= 35) { score -= 15; factors.push(`Top holding is ${top1?.toFixed(1)}% — top-heavy (-15)`); }
    else if (top1 !== undefined && top1 >= 25) { score -= 8; factors.push(`Top holding is ${top1?.toFixed(1)}% — somewhat concentrated (-8)`); }
    else factors.push(`Biggest holding is only ${top1?.toFixed(1)}% — nicely spread out`);
    if (illiquidUsd > 0 && illiqPct !== undefined && illiqPct >= 50) { score -= 20; factors.push(`Half or more of your value sits in thinly-traded tokens (under $10k pool liquidity) (-20)`); }
    else if (illiquidUsd > 0 && illiqPct !== undefined && illiqPct >= 25) { score -= 12; factors.push(`A quarter or more of your value is in thinly-traded tokens (-12)`); }
    else if (illiquidUsd > 0 && illiqPct !== undefined && illiqPct >= 10) { score -= 6; factors.push(`Some value (10%+) is in thinly-traded tokens (-6)`); }
    else factors.push("Thinly-traded tokens are under 10% of your value");
    if (valued.length >= 20) { score += 5; factors.push("20+ holdings — well diversified (+5)"); }
    else if (valued.length >= 10) { score += 3; factors.push("10+ holdings — diversified (+3)"); }
    if (stablePct !== undefined && stablePct >= 20) { score += 5; factors.push(`Stablecoins are ${stablePct?.toFixed(1)}% — you have a cash-like buffer (+5)`); }
    else if (stablePct === 0) { score -= 5; factors.push("No stablecoins — no cash-like buffer (-5)"); }
    const unvalued = (input.holdings || []).length - valued.length;
    if (unvalued >= 3) { score -= 5; factors.push(`${unvalued} holdings couldn't be valued, so they were left out of the shares above (-5)`); }
    score = Math.max(0, Math.min(100, score));
  }
  const health = {
    value: valued.length >= 2 ? score : undefined,
    confidence: valued.length >= 10 ? "medium" as const : valued.length >= 2 ? "low" as const : "unknown" as const,
    label: "Portfolio health — OUR calc, NOT a CoinGecko/Nansen field; NOT financial advice.",
    methodology: "In plain English: we start at 100, take points off when one holding dominates or too much value is in thinly-traded tokens, and add a little back for owning 10+ tokens or keeping 20%+ in stablecoins. Holdings that can't be valued are left out. Descriptive only — not a safety guarantee, not financial advice.",
    factors, notAdvice: true as const,
  };

  return {
    totalValueUsd: total, holdingsCount: (input.holdings || []).length, valuedCount: valued.length,
    unvaluedCount: (input.holdings || []).length - valued.length,
    top1Pct: enriched.length && total ? topPct(1) : undefined, top3Pct: enriched.length && total ? topPct(3) : undefined, top5Pct: enriched.length && total ? topPct(5) : undefined, hhi,
    stableUsd, stablePct, solPct, rwaUsd, rwaPct, illiquidUsd, illiquidPct: illiqPct, thinCount: illiq.length,
    topHoldings: enriched.slice(0, 5),
    tokenized: enriched.filter(h => h.isRwa),
    speculative: illiq.slice(0, 8),
    bestMover, worstMover, pnl, smartMoneyOverlap,
    tasteTags: tags, tasteSummary, health, notAdvice: true,
  };
}
