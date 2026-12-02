// Nansen smart-money. Server-side `apikey`. Solana. NOT advice. NOT copy guarantee. NOT endorsement. No key in client.
import { NextRequest, NextResponse } from "next/server";
import { nansen } from "@workspace/sources";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const chains = (sp.get("chains") || "solana").split(",");
  const page = Number(sp.get("page") || 1); const perPage = Number(sp.get("per_page") || 10);
  const res = await nansen.smartMoneyHoldings({ chains, pagination: { page, per_page: perPage } });
  return NextResponse.json({ ok: res.ok, status: res.status, data: res.data, error: res.error, creditsRemaining: res.creditsRemaining, notAdvice: true, note: "Nansen Smart Money; NOT advice; NOT copy-trade guarantee; NOT CoinGecko endorsement; honest label coverage.", provenance: res.provenance });
}
