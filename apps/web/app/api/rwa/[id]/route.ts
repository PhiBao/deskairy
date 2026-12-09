// Tokenized asset truth + parity with token page. CoinGecko /rwas/* + multi-issuer tickers + Solana contract candidates + summary + chart. NOT fabricated reference. NOT advice.
import { NextRequest, NextResponse } from "next/server";
import { coingecko } from "@workspace/sources";
import { DEFAULT_DISCLAIMER } from "@workspace/core";

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const SOLANA_VENUE = /solana|raydium|orca|meteora|jupiter|pump\.fun|pumpswap/i;

function samplePairs(pairs: unknown, max = 120): { t: number; p: number }[] {
  if (!Array.isArray(pairs)) return [];
  const pts = (pairs as any[]).map(x => Array.isArray(x) ? { t: Number(x[0]), p: Number(x[1]) } : { t: Number(x?.t), p: Number(x?.p) }).filter(x => Number.isFinite(x.t) && Number.isFinite(x.p));
  if (pts.length <= max) return pts;
  const step = Math.ceil(pts.length / max); return pts.filter((_, i) => i % step === 0);
}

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
  const venues = Array.from(new Set(rows.map(r => r.venue)));
  const lasts = rows.map(r => r.lastUsd).filter((x): x is number => typeof x === "number");
  const totalVol = rows.reduce((a, r) => a + (r.volumeUsd || 0), 0);
  const topVenue = rows.reduce((best: any, r: any) => (!best || (r.volumeUsd || 0) > (best.volumeUsd || 0) ? r : best), null);

  const solanaCandidatesMap = new Map<string, any>();
  for (const r of rows) {
    const baseStr = String(r.base || "");
    const isMint = BASE58.test(baseStr.trim());
    const isSolanaVenue = SOLANA_VENUE.test(r.venue || "");
    if (isMint || isSolanaVenue) {
      const key = `${r.venue}|${r.coinId}|${isMint ? baseStr : ""}`;
      if (!solanaCandidatesMap.has(key)) solanaCandidatesMap.set(key, {
        venue: r.venue, mint: isMint ? baseStr : undefined, coinId: r.coinId,
        pairBase: r.base, pairTarget: r.target, lastUsd: r.lastUsd, volumeUsd: r.volumeUsd, tradeUrl: r.tradeUrl,
        analyzeHref: isMint ? `/token/${baseStr}` : (r.coinId ? `/token/${r.coinId}` : undefined),
      });
    }
  }
  const solanaCandidates = [...solanaCandidatesMap.values()].slice(0, 12);

  const chartRaw: any = chart.data || {};
  const chartPoints = samplePairs(chartRaw.tokenized_prices || chartRaw.prices || chartRaw.market_caps);

  const rwaObj: any = (rwa.data as any) || {};
  return NextResponse.json({
    id,
    name: tdata.name || rwaObj.name || id,
    symbol: rwaObj.symbol, assetType: rwaObj.asset_type, lastUpdated: rwaObj.last_updated,
    rwa: rwa.data ?? null,
    rows, rowCount: rows.length, distinctCoins,
    summary: {
      venueCount: venues.length, distinctTokenCount: distinctCoins.length,
      totalVolumeUsd: totalVol || undefined,
      lastMinUsd: lasts.length ? Math.min(...lasts) : undefined,
      lastMaxUsd: lasts.length ? Math.max(...lasts) : undefined,
      topVenue: topVenue ? { venue: topVenue.venue, volumeUsd: topVenue.volumeUsd, lastUsd: topVenue.lastUsd } : undefined,
      solanaCandidateCount: solanaCandidates.length,
      note: "Summary stats are OUR calculations over CoinGecko tickers (labelled own calc), not CoinGecko fields. Premium vs underlying reference: honest unknown unless separately verified.",
    },
    solanaCandidates,
    chartPoints, chartOk: chart.ok,
    marketChart: chart.data ?? null,
    note: "CoinGecko RWA aggregated ONCHAIN TOKENIZED market data (not underlying spot); multi-issuer tickers shown; Solana contract candidates link to verified analyze pages; dividend/split + Token-2022 scaled-amount: verify issuer terms (1 raw unit may not equal 1 share; multiplier can grow with dividends/splits); reference premium honest unknown unless separately verified; NOT advice; NOT CoinGecko endorsement.",
    provenance: [...rwa.provenance, ...tickers.provenance, ...chart.provenance],
    notAdvice: true, disclaimer: DEFAULT_DISCLAIMER,
    errors: { rwa: rwa.error, tickers: tickers.error, chart: chart.error },
  });
}
function num(v: unknown): number | undefined { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
