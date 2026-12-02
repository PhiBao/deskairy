// Verified memo via LLM + Near-AI confidential. CONSTRAINED: sourced only; no invented numbers; no keys sent; not advice; not endorsed; verification!=correctness. NOT resale.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, near } from "@workspace/sources";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, DEFAULT_DISCLAIMER, POWERED_BY, DATA_BY } from "@workspace/core";
import { stripSecrets, unknownVerification } from "@workspace/verify";

const SYSTEM = `You are a careful research assistant producing a VERIFIED, SOURCED memo.
Rules:
- Use ONLY the provided EVIDENCE. Every number must come from evidence; cite the source field for each.
- If something is unknown or not in evidence, say "unknown". NEVER invent numbers, facts, prices, sources, or endorsements.
- NOT financial advice; not an offer; no recommendation to buy/sell; no profit claims.
- Do NOT claim CoinGecko endorsement or that CoinGecko recommends anything.
- Own scores are NOT CoinGecko fields.
- Be concise. Return markdown. Include a "Sources" list mapping claims to evidence keys. Include a short "Unknowns". 
- Do not reveal or ask for any API keys.`;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const raw = id.trim(); const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw); const SOLANA = "solana";

  const search = await coingecko.search(raw);
  const tokenInfo = isMint ? await coingecko.tokenInfo(SOLANA, raw) : { ok: false, data: null, provenance: [] } as any;
  const canonical = canonicalFromCoinGecko(search.data, tokenInfo.data, SOLANA, isMint ? raw : undefined);
  const coin = canonical.coinId && !isMint ? await coingecko.coinById(canonical.coinId) : { ok: false, data: null, provenance: [] } as any;
  const trust = coinGeckoTrust(tokenInfo.data, (coin.data as any)?.market_data);
  const ownScore = ownTrustScore(trust);

  // Build sourced evidence (strip secrets; no keys). No fabricated.
  const evidence = {
    canonical, coinGeckoTrust: trust, ownScore,
    market: (coin.data as any)?.market_data ? {
      current_price: (coin.data as any).market_data.current_price,
      market_cap: (coin.data as any).market_data.market_cap,
      total_volume: (coin.data as any).market_data.total_volume,
      price_change_percentage_24h: (coin.data as any).market_data.price_change_percentage_24h,
    } : null,
    sources: [
      ...(search.ok ? ["CoinGecko /search"] : []),
      ...(tokenInfo.ok ? ["CoinGecko /onchain token info (GT score + security + holders; Solana)"] : []),
      ...((coin as any).ok ? ["CoinGecko /coins/{id} market_data"] : []),
    ],
  };

  const evidenceText = stripSecrets(JSON.stringify(evidence).slice(0, 8000));
  const sourcesOk = evidence.sources.length > 0;

  let memoMarkdown = ""; let llmOk = false; let llmError: string | undefined;
  if (sourcesOk) {
    const chat = await near.chat(SYSTEM, `Produce a verified sourced memo for this Solana asset.\n\nEVIDENCE (only source of truth; keys are REDACTED; do not invent):\n${evidenceText}`);
    llmOk = chat.ok; memoMarkdown = chat.content || ""; llmError = chat.error;
  }

  return NextResponse.json({
    id, canonical,
    memoMarkdown: memoMarkdown || (sourcesOk ? "(No memo produced; honest unknown.)" : "Insufficient sourced evidence; NOT fabricated."),
    llmOk, llmError,
    evidenceSources: evidence.sources,
    ownScore, coinGeckoTrust: trust,
    verification: unknownVerification(true), // NOT verified; NOT model correctness; honest
    notAdvice: true, notEndorsed: true,
    attribution: `${POWERED_BY}; ${DATA_BY}; own scoring labelled; not CoinGecko field.`,
    disclaimer: DEFAULT_DISCLAIMER,
    provenance: [...search.provenance, ...tokenInfo.provenance, ...(coin as any).provenance],
    note: "Confidential inference (Near-AI TEE); no keys sent; NOT advice; NOT CoinGecko endorsement; NOT data resale; verification!=correctness; unknown where unsourced.",
  });
}
