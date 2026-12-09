// Friendly supply + top-holders parsing. Pure/defensive. Raw JSON stays behind <details> in UI; this is the readable layer.

const num = (v: unknown): number | undefined => { const n = Number(v); return Number.isFinite(n) ? n : undefined; };

export interface SupplyWallet { address?: string; label?: string; percentage?: number; balance?: number; anomaly?: boolean }
export interface SupplyFriendly {
  totalSupply?: number; circulatingSupply?: number; nonCirculatingSupply?: number; outstandingSupply?: number;
  circulatingPct?: number; nonCirculatingPct?: number; lastUpdated?: string;
  wallets: SupplyWallet[]; walletCount: number;
  summary: string;
}
export function parseSupplyBreakdown(raw: any): SupplyFriendly {
  const sd = raw?.supply_data || raw?.data?.supply_data || {};
  const total = num(sd.total_supply);
  const circ = num(sd.circulating_supply);
  // 0 outstanding with null non-circulating means "not provided" upstream — never display as a real 0.
  const rawNon = num(sd.non_circulating_supply);
  const rawOut = num(sd.outstanding_supply);
  const nonCirc = rawNon !== undefined && rawNon > 0 ? rawNon : (circ !== undefined && total !== undefined && total >= circ && rawNon !== null ? undefined : undefined);
  const outstanding = rawOut !== undefined && rawOut > 0 ? rawOut : undefined;
  const walletsRaw: any[] = Array.isArray(raw?.non_circulating_wallets) ? raw.non_circulating_wallets : Array.isArray(raw?.data?.non_circulating_wallets) ? raw.data.non_circulating_wallets : [];
  const wallets: SupplyWallet[] = walletsRaw.slice(0, 5).map((w: any) => ({
    address: w.address, label: w.label || undefined,
    percentage: num(w.percentage_of_total_supply ?? w.percentage),
    balance: num(w.balance), anomaly: typeof w.anomaly === "boolean" ? w.anomaly : undefined,
  }));
  const circulatingPct = (circ !== undefined && total) ? (circ / total) * 100 : undefined;
  const nonCirculatingPct = nonCirc !== undefined && total ? (nonCirc / total) * 100 : (circulatingPct !== undefined ? Math.max(0, 100 - circulatingPct) : undefined);
  const fmt = (n?: number) => n === undefined ? "unknown" : n.toLocaleString(undefined, { maximumFractionDigits: 0 });
  const summary = circulatingPct !== undefined
    ? `${circulatingPct.toFixed(1)}% of total supply is circulating (${fmt(circ)} of ${fmt(total)}).${wallets.length ? ` ${wallets.length} non-circulating wallet${wallets.length > 1 ? "s" : ""} listed below.` : " No non-circulating wallets listed."}`
    : "Supply breakdown unavailable (honest unknown).";
  return {
    totalSupply: total, circulatingSupply: circ, nonCirculatingSupply: nonCirc, outstandingSupply: outstanding,
    circulatingPct, nonCirculatingPct, lastUpdated: sd.last_updated, wallets, walletCount: walletsRaw.length, summary,
  };
}

export interface TopHolderRow { rank?: number; address?: string; label?: string; amount?: number; percentage?: number; valueUsd?: number }
export interface TopHoldersFriendly {
  updatedAt?: string; holders: TopHolderRow[]; listedTop10Pct?: number; labelledAdjusted?: { excludedLabels: string[]; adjustedTop10Pct?: number };
  summary: string;
}
export function parseTopHolders(raw: any): TopHoldersFriendly {
  const attrs = raw?.data?.attributes || raw?.attributes || {};
  const list: any[] = Array.isArray(attrs.holders) ? attrs.holders : Array.isArray(raw?.holders) ? raw.holders : [];
  const holders: TopHolderRow[] = list.slice(0, 10).map((h: any) => ({
    rank: num(h.rank), address: h.address, label: h.label || undefined,
    amount: num(h.amount), percentage: num(h.percentage), valueUsd: num(h.value),
  }));
  const listedTop10Pct = holders.length ? holders.reduce((a, h) => a + (h.percentage || 0), 0) : undefined;
  const excluded = holders.filter(h => h.label && /lp|liquidity|exchange|burn|locked|staking/i.test(h.label));
  const adjustedTop10Pct = listedTop10Pct !== undefined ? listedTop10Pct - excluded.reduce((a, h) => a + (h.percentage || 0), 0) : undefined;
  const summary = listedTop10Pct !== undefined
    ? `Top ${holders.length} wallets hold ${listedTop10Pct.toFixed(1)}% combined. ${excluded.length ? `${excluded.length} of them are labelled (${excluded.map(h => h.label).join(", ")}); excluding labelled wallets it's ${adjustedTop10Pct?.toFixed(1)}%.` : "None are labelled LP/exchange/burn in this list."} Percentages are share of total supply as CoinGecko reports them.`
    : "Top holders unavailable (honest unknown).";
  return { updatedAt: attrs.last_updated_at, holders, listedTop10Pct, labelledAdjusted: { excludedLabels: excluded.map(h => String(h.label)), adjustedTop10Pct }, summary };
}
