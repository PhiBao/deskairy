// Solana perps linker. Per-coin. LINK-ONLY; no execution; no fabricated markets; honest `unknown`.
// Market links ONLY for verified underlyings on venues where they are known live (SOL/ETH/BTC on Jupiter/Phoenix).
// Everything else: search links labelled "search, market unverified".
import { coingecko } from "./coingecko";
import type { PerpLink, Provenance } from "@workspace/core";

export interface SolanaPerpVenue { name: string; solanaVenue: boolean; marketUrl: (sym: string) => string; searchUrl: (sym: string) => string; hasVerifiedMarketFor: (sym: string) => boolean; }

const CORE_UNDERLYINGS = new Set(["SOL", "ETH", "BTC"]);

export const SOLANA_PERP_VENUES: SolanaPerpVenue[] = [
  { name: "Jupiter Perps", solanaVenue: true, hasVerifiedMarketFor: (s) => CORE_UNDERLYINGS.has(s), marketUrl: (s) => `https://jup.ag/perps/${encodeURIComponent(s)}`, searchUrl: (s) => `https://jup.ag/perps?q=${encodeURIComponent(s)}` },
  { name: "Phoenix", solanaVenue: true, hasVerifiedMarketFor: (s) => CORE_UNDERLYINGS.has(s), marketUrl: (s) => `https://www.phoenix.trade/markets/${encodeURIComponent(s)}`, searchUrl: (s) => `https://www.phoenix.trade/?q=${encodeURIComponent(s)}` },
  { name: "Drift", solanaVenue: true, hasVerifiedMarketFor: () => false, marketUrl: (s) => `https://app.drift.trade/?market=${encodeURIComponent(s)}`, searchUrl: (s) => `https://app.drift.trade/?q=${encodeURIComponent(s)}` },
  { name: "Flash Trade", solanaVenue: true, hasVerifiedMarketFor: () => false, marketUrl: (s) => `https://flash.trade/?market=${encodeURIComponent(s)}`, searchUrl: (s) => `https://flash.trade/?q=${encodeURIComponent(s)}` },
  { name: "Pacifica", solanaVenue: true, hasVerifiedMarketFor: () => false, marketUrl: (s) => `https://app.pacifica.fi/?market=${encodeURIComponent(s)}`, searchUrl: (s) => `https://app.pacifica.fi/?q=${encodeURIComponent(s)}` },
];

/** Conservative verified set (NOT exhaustive). */
export const KNOWN_SOLANA_PERP_UNDERLYINGS = CORE_UNDERLYINGS;

export async function solanaPerpLinks(symbol: string, coinId?: string, rwaId?: string): Promise<PerpLink[]> {
  const sym = (symbol || "").toUpperCase();
  const provenance: Provenance[] = [];

  const deriv = await coingecko.derivatives(1);
  provenance.push(...deriv.provenance);
  let cgPerp: (Partial<PerpLink> & { venueName?: string }) | undefined;
  if (deriv.ok && Array.isArray(deriv.data)) {
    const match = (deriv.data as any[]).find(d => (d.contract_type === "perpetual") && (String(d.coin_id || "").toLowerCase() === (coinId || "").toLowerCase() || String(d.index_id || "").toUpperCase() === sym || String(d.symbol || "").toUpperCase().startsWith(sym)));
    if (match) cgPerp = { contractType: "perpetual", fundingRate: num(match.funding_rate), openInterestUsd: num(match.open_interest), nextFundingTime: num(match.last_traded_at), venueName: match.market || undefined };
  }

  const links: PerpLink[] = SOLANA_PERP_VENUES.map(v => {
    const verified = v.hasVerifiedMarketFor(sym);
    return {
      coinId, symbol, rwaId,
      venue: v.name, solanaVenue: true,
      marketUrl: verified ? v.marketUrl(sym) : undefined,
      searchUrl: v.searchUrl(sym),
      contractType: "perpetual",
      available: verified ? "available" : "unknown",
      note: verified
        ? "Link-only; no execution; verified core underlying (SOL/ETH/BTC); open link to confirm live market; not advice; verification≠correctness."
        : "Link-only; SEARCH link only — market unverified for this symbol here; no fabricated market; no execution; not advice.",
      provenance,
    };
  });

  if (cgPerp) {
    links.push({
      coinId, symbol, rwaId,
      venue: cgPerp.venueName ? `CoinGecko derivatives — ${cgPerp.venueName} (cross-venue; not necessarily Solana-venue)` : "CoinGecko derivatives (cross-venue; not necessarily Solana-venue)",
      solanaVenue: false, marketUrl: undefined, contractType: "perpetual",
      fundingRate: cgPerp.fundingRate, openInterestUsd: cgPerp.openInterestUsd, nextFundingTime: cgPerp.nextFundingTime,
      available: "available",
      note: "Nansen perp-trades are Hyperliquid; CoinGecko derivatives match found (see funding/OI); Solana-venue not guaranteed; honest.",
      provenance,
    });
  }
  return links;
}

function num(v: unknown): number | undefined { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
