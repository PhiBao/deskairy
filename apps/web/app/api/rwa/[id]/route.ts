// Tokenized asset truth. CoinGecko /rwas/* + multi-issuer tickers table + reference honesty + Solana + not advice + attribution. NOT fabricated reference.
import { NextRequest, NextResponse } from "next/server";
import { coingecko } from "@workspace/sources";
import { DEFAULT_DISCLAIMER } from "@workspace/core";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [rwa, tickers, chart] = await Promise.all([coingecko.rwaById(id), coingecko.rwaTickers(id), coingecko.rwaMarketChart(id)]);
  const tdata: any = (tickers.data as any) || {};
  const rawTickers: any[] = Array.isArray(tdata.tickers) ? tdata.tickers : Array.isArray(tickers.data) ? (tickers.data as any) : [];
  const rows = rawTickers.map((t: any) => ({
    venue: t.market?.name || "unknown",
    base: t.base, target: t.target,
    lastUsd: num(t.converted_last?.usd ?? t.last),
    volumeUsd: num(t.converted_volume?.usd ?? t.volume),
    spreadPct: num(t.bid_ask_spread_percentage),
    coinId: t.coin_id, targetCoinId: t.target_coin_id,
    tradeUrl: t.trade_url, isStale: !!t.is_stale, isAnomaly: !!t.is_anomaly,
    timestamp: t.timestamp,
  }));
  const distinctCoins = Array.from(new Set(rows.map(r => r.coinId).filter(Boolean)));
  const rwaObj: any = (rwa.data as any) || {};
  return NextResponse.json({
    id,
    name: tdata.name || rwaObj.name || id,
    symbol: rwaObj.symbol, assetType: rwaObj.asset_type, lastUpdated: rwaObj.last_updated,
    rwa: rwa.data ?? null,
    rows, rowCount: rows.length, distinctCoins,
    marketChart: chart.data ?? null,
    note: "CoinGecko RWA aggregated ONCHAIN TOKENIZED market data (not underlying spot); multi-issuer tickers shown; dividend/split + Token-2022 scaled-amount: verify issuer terms (1 raw unit may not equal 1 share; multiplier can grow with dividends/splits); reference premium honest unknown unless separately verified; NOT advice; NOT CoinGecko endorsement.",
    provenance: [...rwa.provenance, ...tickers.provenance, ...chart.provenance],
    notAdvice: true, disclaimer: DEFAULT_DISCLAIMER,
    errors: { rwa: rwa.error, tickers: tickers.error, chart: chart.error },
  });
}
function num(v: unknown): number | undefined { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
