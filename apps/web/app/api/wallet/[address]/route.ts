// CoinGecko wallet incl Solana + Nansen profiler + smart-money overlap + OUR portfolio health/taste analysis. read-only. NOT advice. NOT tax. NOT resale. honest unknown. `null value_usd` excluded from shares.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, nansen } from "@workspace/sources";
import { analyzePortfolio, DEFAULT_DISCLAIMER, type HoldingIn, type PnlStatIn } from "@workspace/core";

const SOLANA = "solana";
const num = (v: unknown): number | undefined => { const n = Number(v); return Number.isFinite(n) ? n : undefined; };

export async function GET(_req: NextRequest, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const [balances, pnl, transfers, trades, labels] = await Promise.all([
    coingecko.walletBalances(address, SOLANA),
    coingecko.walletPnl(address, SOLANA),
    coingecko.walletTransfers(SOLANA, address),
    coingecko.walletTrades(SOLANA, address),
    nansen.profilerLabels({ address, chain: SOLANA }),
  ]);

  // --- normalize CoinGecko balances: data.attributes.{total_value_usd,balances[]} ---
  const bAttrs: any = (balances.data as any)?.data?.attributes || (balances.data as any)?.attributes || {};
  const rawHoldings: any[] = Array.isArray(bAttrs.balances) ? bAttrs.balances : Array.isArray((balances.data as any)?.balances) ? (balances.data as any).balances : [];
  const holdings: HoldingIn[] = rawHoldings.map((h: any) => ({
    address: h.address, symbol: h.symbol, name: h.name, coinId: h.coingecko_coin_id || h.coin_id,
    valueUsd: h.value_usd === null ? null : num(h.value_usd),
    priceUsd: num(h.price_usd), change24hPct: num(h.h24_price_change_percentage),
    reserveUsd: num(h.total_reserve_in_usd), balance: num(h.balance),
  }));
  const totalValueUsd = num(bAttrs.total_value_usd);

  // --- normalize PnL: data.attributes.{total_realized...,token_stats[]} ---
  const pAttrs: any = (pnl.data as any)?.data?.attributes || (pnl.data as any)?.attributes || {};
  const pnlStats: PnlStatIn[] = (Array.isArray(pAttrs.token_stats) ? pAttrs.token_stats : []).map((s: any) => ({
    address: s.address, symbol: s.symbol, name: s.name,
    realizedUsd: num(s.realized_pnl_usd), unrealizedUsd: num(s.unrealized_pnl_usd),
    buyCount: num(s.total_buy_count), sellCount: num(s.total_sell_count),
  }));

  // --- smart-money overlap (Nansen Smart Money holdings, Solana; honest empty on error) ---
  let smartMoneyMints: string[] = []; let smartProv: any[] = [];
  try {
    const sm = await nansen.smartMoneyHoldings({ chains: [SOLANA], pagination: { page: 1, per_page: 50 } });
    smartProv = sm.provenance;
    const arr: any[] = Array.isArray((sm.data as any)?.data) ? (sm.data as any).data : Array.isArray(sm.data) ? (sm.data as any) : [];
    smartMoneyMints = arr.map((x: any) => x.token_address).filter(Boolean);
  } catch { smartMoneyMints = []; }

  const portfolio = analyzePortfolio({
    holdings, pnlStats,
    realizedUsd: num(pAttrs.total_realized_pnl_usd), unrealizedUsd: num(pAttrs.total_unrealized_pnl_usd),
    totalValueUsd, smartMoneyMints,
  });

  return NextResponse.json({
    address, chain: SOLANA,
    balances: balances.data ?? null, pnl: pnl.data ?? null,
    transfersCount: Array.isArray(transfers.data) ? transfers.data.length : null, tradesCount: Array.isArray(trades.data) ? trades.data.length : null,
    nansenLabels: labels.data ?? null,
    portfolio,
    unvaluedNote: "Holdings with `null value_usd` (unvalued/look-alike) are counted in holdingsCount but excluded from value shares — honest.",
    provenance: [...balances.provenance, ...pnl.provenance, ...transfers.provenance, ...trades.provenance, ...labels.provenance, ...smartProv],
    notAdvice: true, notTaxAdvice: true, noResale: true, disclaimer: DEFAULT_DISCLAIMER,
    errors: { balances: balances.error, pnl: pnl.error, transfers: transfers.error, trades: trades.error, labels: labels.error },
  });
}
