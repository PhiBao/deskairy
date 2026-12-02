// Solana perps per coin. Link-only; honest unknown; no fabricated; no execution; not advice.
import { NextRequest, NextResponse } from "next/server";
import { solanaPerpLinks } from "@workspace/sources";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ coin: string }> }) {
  const { coin } = await params;
  const links = await solanaPerpLinks(coin, coin.toLowerCase(), undefined);
  return NextResponse.json({ symbol: coin.toUpperCase(), links, note: "Per-coin Solana-venue perp links + honest availability; verified funding/OI only when sourced; not advice; no execution." });
}
