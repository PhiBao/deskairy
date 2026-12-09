// Verified memo via LLM + Near-AI confidential. CONSTRAINED: sourced only; cited; no invented numbers; no keys sent; not advice; not endorsed; verification!=correctness. NOT resale.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, near, nansen, sosovalue, solanaPerpLinks } from "@workspace/sources";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, buildNansenVerdict, DEFAULT_DISCLAIMER, POWERED_BY, DATA_BY } from "@workspace/core";
import { stripSecrets, unknownVerification } from "@workspace/verify";

const SYSTEM = `You are a careful research assistant producing a VERIFIED, SOURCED memo.
Rules:
- Use ONLY the provided EVIDENCE. Every number must come from evidence; cite the source field for each claim like [CoinGecko: market_data.current_price] or [Nansen: tokenInfo.spot_metrics.buy_volume_usd] or [SoSoValue: news.title].
- If something is unknown or not in evidence, say "unknown". NEVER invent numbers, facts, prices, sources, or endorsements.
- NOT financial advice; not an offer; no recommendation to buy/sell; no profit claims; no copy-trade guarantee.
- Do NOT claim CoinGecko endorsement or that CoinGecko recommends anything.
- Own scores are NOT CoinGecko fields. Baseline safety checks are NOT proof of safety.
- Be concise. Return markdown. Include a "Sources" list mapping claims to evidence keys. Include a short "Unknowns".
- Do not reveal or ask for any API keys.`;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const raw = id.trim(); const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw); const SOLANA = "solana";

  const search = await coingecko.search(raw);
  const tokenInfo = isMint ? await coingecko.tokenInfo(SOLANA, raw) : { ok: false, data: null, provenance: [] } as any;
  const canonical = canonicalFromCoinGecko(search.data, tokenInfo.data, SOLANA, isMint ? raw : undefined);
  const marketId = canonical.coingeckoCoinId || canonical.coinId;
  const coin = marketId ? await coingecko.coinById(marketId) : { ok: false, data: null, provenance: [] } as any;
  const trust = coinGeckoTrust(tokenInfo.data, (coin.data as any)?.market_data);
  const ownScore = ownTrustScore(trust);
  const symbol = canonical.symbol || raw.toUpperCase();
  const mint = canonical.solanaMint || (isMint ? raw : undefined);

  // Nansen token evidence (timeframe REQUIRED; honest unknown on error/timeout)
  let nansenVerdict: any = null; let nansenProv: any[] = [];
  if (mint) {
    const ti = await nansen.tgmTokenInformation({ chain: SOLANA, token_address: mint, timeframe: "1d" });
    const wbs = await nansen.tgmWhoBoughtSold({ chain: SOLANA, token_address: mint, pagination: { page: 1, per_page: 3 } });
    const fl = await nansen.tgmFlowIntelligence({ chain: SOLANA, token_address: mint, timeframe: "1d" });
    nansenProv = [...ti.provenance, ...wbs.provenance, ...fl.provenance];
    if (ti.ok || wbs.ok || fl.ok) nansenVerdict = buildNansenVerdict({ tokenInfo: ti.data, whoBoughtSold: wbs.data, flows: fl.data });
  }

  // SoSoValue news evidence (titles + links only; matched_currencies linked; not fabricated)
  let sosoNews: any[] = []; let sosoProv: any[] = [];
  try {
    const n = await sosovalue.searchNews(symbol, "page_size=5");
    sosoProv = n.provenance;
    const list: any[] = Array.isArray((n.data as any)?.list) ? (n.data as any).list : Array.isArray(n.data) ? (n.data as any) : [];
    sosoNews = list.slice(0, 5).map(x => ({ title: x.title, original_link: x.original_link, matched_symbols: (x.matched_currencies || []).map((c: any) => c?.symbol).filter(Boolean) }));
  } catch { sosoNews = []; }

  // Solana perps availability summary (link-only; honest)
  const perps = await solanaPerpLinks(symbol, marketId, canonical.rwaId);
  const perpSummary = perps.map(p => ({ venue: p.venue, solanaVenue: p.solanaVenue, available: p.available, fundingRate: p.fundingRate, openInterestUsd: p.openInterestUsd }));

  const evidence = {
    canonical, coinGeckoTrust: trust, ownScore,
    market: (coin.data as any)?.market_data ? {
      current_price: (coin.data as any).market_data.current_price,
      market_cap: (coin.data as any).market_data.market_cap,
      total_volume: (coin.data as any).market_data.total_volume,
      price_change_percentage_24h: (coin.data as any).market_data.price_change_percentage_24h,
    } : null,
    nansenVerdict: nansenVerdict ? {
      tokenInfo: nansenVerdict.tokenInfo, topTraders: nansenVerdict.topTraders, flows: nansenVerdict.flows, holdersCount: nansenVerdict.holdersCount,
    } : null,
    sosovalueNews: sosoNews.length ? sosoNews : undefined,
    solanaPerps: perpSummary,
    sources: [
      ...(search.ok ? ["CoinGecko /search"] : []),
      ...(tokenInfo.ok ? ["CoinGecko /onchain token info (GT score + security + holders; Solana)"] : []),
      ...((coin as any).ok ? ["CoinGecko /coins/{id} market_data"] : []),
      ...(nansenVerdict ? ["Nansen TGM token-information + who-bought-sold + flow-intelligence"] : []),
      ...(sosoNews.length ? ["SoSoValue news search"] : []),
      ["Solana perps linker (CoinGecko derivatives cross-check; link-only)"],
    ],
  };

  const evidenceText = stripSecrets(JSON.stringify(evidence).slice(0, 12000));
  const sourcesOk = evidence.sources.length > 0 && (search.ok || tokenInfo.ok || (coin as any).ok);

  let memoMarkdown = ""; let llmOk = false; let llmError: string | undefined;
  if (sourcesOk) {
    const chat = await near.chat(SYSTEM, `Produce a verified sourced memo for this Solana asset.\n\nEVIDENCE (only source of truth; keys are REDACTED; do not invent; cite [Source: field] per claim):\n${evidenceText}`);
    llmOk = chat.ok; memoMarkdown = chat.content || ""; llmError = chat.error;
  }

  return NextResponse.json({
    id, canonical,
    memoMarkdown: memoMarkdown || (sourcesOk ? "(No memo produced; honest unknown.)" : "Insufficient sourced evidence; NOT fabricated."),
    llmOk, llmError,
    evidenceSources: evidence.sources,
    ownScore, coinGeckoTrust: trust, nansenVerdict, sosovalueNews: sosoNews, solanaPerps: perpSummary,
    verification: unknownVerification(true), // NOT verified; NOT model correctness; honest
    notAdvice: true, notEndorsed: true,
    attribution: `${POWERED_BY}; ${DATA_BY}; own scoring labelled; not CoinGecko field.`,
    disclaimer: DEFAULT_DISCLAIMER,
    provenance: [...search.provenance, ...tokenInfo.provenance, ...(coin as any).provenance, ...nansenProv, ...sosoProv, ...perps.flatMap(p => p.provenance)],
    note: "Confidential inference (Near-AI TEE); no keys sent; NOT advice; NOT CoinGecko endorsement; NOT data resale; verification!=correctness; unknown where unsourced; baseline != safe.",
  });
}
