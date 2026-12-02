// CoinGecko wallet incl Solana + Nansen profiler. read-only. NOT advice. NOT tax. NOT resale. honest unknown. `null value_usd`.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, nansen } from "@workspace/sources";
import { DEFAULT_DISCLAIMER } from "@workspace/core";

const SOLANA = "solana";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const [balances, pnl, transfers, trades, labels] = await Promise.all([
    coingecko.walletBalances(address, SOLANA),
    coingecko.walletPnl(address, SOLANA),
    coingecko.walletTransfers(SOLANA, address),
    coingecko.walletTrades(SOLANA, address),
    nansen.profilerLabels({ address, chain: SOLANA }),
  ]);
  return NextResponse.json({
    address, chain: SOLANA,
    balances: balances.data ?? null, pnl: pnl.data ?? null, transfersCount: Array.isArray(transfers.data) ? transfers.data.length : null, tradesCount: Array.isArray(trades.data) ? trades.data.length : null,
    nansenLabels: labels.data ?? null,
    unvaluedNote: "null value_usd means token could not be valued (e.g. look-alike); honest.",
    provenance: [...balances.provenance, ...pnl.provenance, ...transfers.provenance, ...trades.provenance, ...labels.provenance],
    notAdvice: true, notTaxAdvice: true, noResale: true, disclaimer: DEFAULT_DISCLAIMER,
    errors: { balances: balances.error, pnl: pnl.error, transfers: transfers.error, trades: trades.error, labels: labels.error },
  });
}
