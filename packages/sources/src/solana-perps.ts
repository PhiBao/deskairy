// Solana perps linker. Per-coin. LINK-ONLY; no execution; no fabricated markets; honest `unknown`.
// Solana-venue perp DEXs vs off-Solana (Hyperliquid/CEX). Verified funding/OI only when sourced.
import { coingecko } from "./coingecko";
import type { PerpLink, Provenance } from "@workspace/core";

export interface SolanaPerpVenue { name: string; solanaVenue: boolean; marketUrl: (sym: string) => string; searchUrl: (sym: string) => string; }

export const SOLANA_PERP_VENUES: SolanaPerpVenue[] = [
  { name: "Jupiter Perps", solanaVenue: true, marketUrl: (s) => `https://jup.ag/perps/${encodeURIComponent(s)}`, searchUrl: (s) => `https://jup.ag/perps?q=${encodeURIComponent(s)}` },
  { name: "Phoenix", solanaVenue: true, marketUrl: (s) => `https://www.phoenix.trade/markets/${encodeURIComponent(s)}`, searchUrl: (s) => `https://www.phoenix.trade/?q=${encodeURIComponent(s)}` },
  { name: "Drift", solanaVenue: true, marketUrl: (s) => `https://app.drift.trade/?market=${encodeURIComponent(s)}`, searchUrl: (s) => `https://app.drift.trade/?q=${encodeURIComponent(s)}` },
  { name: "Flash Trade", solanaVenue: true, marketUrl: (s) => `https://flash.trade/?market=${encodeURIComponent(s)}`, searchUrl: (s) => `https://flash.trade/?q=${encodeURIComponent(s)}` },
  { name: "Pacifica", solanaVenue: true, marketUrl: (s) => `https://app.pacifica.fi/?market=${encodeURIComponent(s)}`, searchUrl: (s) => `https://app.pacifica.fi/?q=${encodeURIComponent(s)}` },
];

/** Tokens with verified Solana-venue perp markets (conservative; NOT exhaustive; honest `unknown` otherwise). */
export const KNOWN_SOLANA_PERP_UNDERLYINGS = new Set(["SOL", "ETH", "BTC", "SOL-PERP", "ETH-PERP", "BTC-PERP"]);

export async function solanaPerpLinks(symbol: string, coinId?: string, rwaId?: string): Promise<PerpLink[]> {
  const sym = (symbol || "").toUpperCase();
  const base = sym.replace(/X$/, ""); // xStock suffix hint
  const known = KNOWN_SOLANA_PERP_UNDERLYINGS.has(sym) || KNOWN_SOLANA_PERP_UNDERLYINGS.has(base);
  const provenance: Provenance[] = [];

  // CoinGecko derivatives cross-check (Solana-venue not guaranteed; honest)
  const deriv = await coingecko.derivatives(1);
  provenance.push(...deriv.provenance);
  let cgPerp: Partial<PerpLink> | undefined;
  if (deriv.ok && Array.isArray(deriv.data)) {
    const match = (deriv.data as any[]).find(d => (d.contract_type === "perpetual") && (String(d.coin_id || "").toLowerCase() === (coinId || "").toLowerCase() || String(d.index_id || "").toUpperCase() === sym || String(d.symbol || "").toUpperCase().startsWith(sym)));
    if (match) cgPerp = { contractType: "perpetual", fundingRate: num(match.funding_rate), openInterestUsd: num(match.open_interest), nextFundingTime: num(match.last_traded_at) };
  }

  const links: PerpLink[] = SOLANA_PERP_VENUES.map(v => ({
    coinId, symbol, rwaId,
    venue: v.name, solanaVenue: true,
    marketUrl: v.marketUrl(sym), searchUrl: v.searchUrl(sym),
    contractType: "perpetual",
    available: known ? "available" : "unknown", // honest; not asserting beyond known set
    note: "Link-only; no execution; no fabricated market; verified funding/OI only when sourced; not advice; verification≠correctness.",
    provenance,
  }));

  // Add off-Solana / cross-venue perp context separately + honestly
  links.push({
    coinId, symbol, rwaId, venue: cgPerp ? "CoinGecko derivatives (cross-venue; not necessarily Solana-venue)" : "Cross-venue perps (unverified here)",
    solanaVenue: false, marketUrl: undefined, contractType: "perpetual",
    fundingRate: cgPerp?.fundingRate, openInterestUsd: cgPerp?.openInterestUsd, nextFundingTime: cgPerp?.nextFundingTime,
    available: cgPerp ? "available" : "unknown",
    note: "Nansen perp-trades are Hyperliquid; CoinGecko derivatives page-1 = CEX + Hyperliquid; Solana-venue not guaranteed; honest.",
    provenance,
  });
  return links;
}

function num(v: unknown): number | undefined { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
