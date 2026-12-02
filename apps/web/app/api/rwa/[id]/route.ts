// Tokenized asset truth. CoinGecko /rwas/* + multi-issuer + reference honesty + Solana + not advice + attribution. NOT fabricated reference.
import { NextRequest, NextResponse } from "next/server";
import { coingecko } from "@workspace/sources";
import { DEFAULT_DISCLAIMER } from "@workspace/core";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [rwa, tickers, chart] = await Promise.all([coingecko.rwaById(id), coingecko.rwaTickers(id), coingecko.rwaMarketChart(id)]);
  return NextResponse.json({
    id,
    rwa: rwa.data ?? null,
    tickers: tickers.data ?? null,
    marketChart: chart.data ?? null,
    note: "CoinGecko RWA aggregated ONCHAIN TOKENIZED market data; NOT underlying spot unless separately verified; multi-issuer; dividend/split + Token-2022 scaled-amount honest; NOT advice.",
    provenance: [...rwa.provenance, ...tickers.provenance, ...chart.provenance],
    notAdvice: true, disclaimer: DEFAULT_DISCLAIMER,
    errors: { rwa: rwa.error, tickers: tickers.error, chart: chart.error },
  });
}
