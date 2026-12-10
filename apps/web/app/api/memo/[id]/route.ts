// Verified memo via LLM + Near-AI confidential. CONSTRAINED: sourced only; cited; no invented numbers; no keys sent; not advice; not endorsed; verification!=correctness. NOT resale.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, near, nansen, sosovalue, solanaPerpLinks } from "@workspace/sources";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, buildNansenVerdict, DEFAULT_DISCLAIMER, POWERED_BY, DATA_BY } from "@workspace/core";
import { stripSecrets, unknownVerification, verifyNearResponse } from "@workspace/verify";

// In-memory memo cache (our generated memo + verification; TTL 5 min; warm-instance only). Not raw-data resale.
const memoCache = new Map<string, { at: number; payload: any }>();
const MEMO_TTL_MS = 5 * 60_000;

const SYSTEM = `You are a careful research assistant producing a VERIFIED, SOURCED memo.
Rules:
- Use ONLY the provided EVIDENCE. Every number must come from evidence; cite the source field for each claim like [CoinGecko: market_data.current_price] or [Nansen: tokenInfo.spot_metrics.buy_volume_usd] or [SoSoValue: news.title].
- If something is unknown or not in evidence, say "unknown". NEVER invent numbers, facts, prices, sources, or endorsements.
- NOT financial advice; not an offer; no recommendation to buy/sell; no profit claims; no copy-trade guarantee.
- Do NOT claim CoinGecko endorsement or that CoinGecko recommends anything.
- Own scores are NOT CoinGecko fields. Baseline safety checks are NOT proof of safety.
- Be concise (under 350 words). Return markdown. Include a "Sources" list mapping claims to evidence keys. Include a short "Unknowns".
- Do not reveal or ask for any API keys.`;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const raw = id.trim(); const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw); const SOLANA = "solana";
  const cacheKey = raw;
  const hit = memoCache.get(cacheKey);
  if (hit && Date.now() - hit.at < MEMO_TTL_MS) return NextResponse.json(JSON.parse(JSON.stringify(hit.payload)));

  const search = await coingecko.search(raw);
  const tokenInfo = isMint ? await coingecko.tokenInfo(SOLANA, raw) : { ok: false, data: null, provenance: [] } as any;
  const canonical = canonicalFromCoinGecko(search.data, tokenInfo.data, SOLANA, isMint ? raw : undefined);
  const marketId = canonical.coingeckoCoinId || canonical.coinId;
  const coin = marketId ? await coingecko.coinById(marketId) : { ok: false, data: null, provenance: [] } as any;
  // Resolve Solana mint for coin/symbol inputs (platforms.solana; wrapped fallback for native coins like SOL).
  let resolvedMint: string | undefined = isMint ? raw : ((coin.data as any)?.platforms?.solana || canonical.solanaMint || undefined);
  let tokenInfoEff: any = tokenInfo;
  if (resolvedMint && !tokenInfoEff.ok) tokenInfoEff = await coingecko.tokenInfo(SOLANA, resolvedMint);
  if (!resolvedMint && marketId) {
    const wrapped: any = await coingecko.coinById(`wrapped-${marketId}`);
    resolvedMint = wrapped.data?.platforms?.solana || undefined;
    if (resolvedMint && !tokenInfoEff.ok) tokenInfoEff = await coingecko.tokenInfo(SOLANA, resolvedMint);
  }
  (canonical as any).solanaMint = resolvedMint;
  const trust = coinGeckoTrust(tokenInfoEff.data, (coin.data as any)?.market_data);
  const ownScore = ownTrustScore(trust);
  const symbol = canonical.symbol || raw.toUpperCase();
  const mint = resolvedMint;

  // Nansen + SoSoValue + perps evidence in parallel (timeframe REQUIRED for token-information; honest unknown on error/timeout)
  let nansenVerdict: any = null; let nansenProv: any[] = [];
  let sosoNews: any[] = []; let sosoProv: any[] = [];
  const [nansenResult, sosoResult, perps] = await Promise.all([
    (async () => {
      if (!mint) return null;
      const [ti, wbs, fl] = await Promise.all([
        nansen.tgmTokenInformation({ chain: SOLANA, token_address: mint, timeframe: "1d" }),
        nansen.tgmWhoBoughtSold({ chain: SOLANA, token_address: mint, pagination: { page: 1, per_page: 3 } }),
        nansen.tgmFlowIntelligence({ chain: SOLANA, token_address: mint, timeframe: "1d" }),
      ]);
      nansenProv = [...ti.provenance, ...wbs.provenance, ...fl.provenance];
      return (ti.ok || wbs.ok || fl.ok) ? buildNansenVerdict({ tokenInfo: ti.data, whoBoughtSold: wbs.data, flows: fl.data }) : null;
    })(),
    sosovalue.searchNews(symbol, "page_size=5").catch(() => ({ ok: false, provenance: [] as never[], data: null } as any)),
    solanaPerpLinks(symbol, marketId, canonical.rwaId),
  ]);
  nansenVerdict = nansenResult;
  try {
    const n: any = sosoResult;
    sosoProv = n.provenance || [];
    const list: any[] = Array.isArray((n.data as any)?.list) ? (n.data as any).list : Array.isArray(n.data) ? (n.data as any) : [];
    sosoNews = list.slice(0, 5).map((x: any) => ({ title: x.title, original_link: x.original_link, matched_symbols: (x.matched_currencies || []).map((c: any) => c?.symbol).filter(Boolean) }));
  } catch { sosoNews = []; }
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
      ...(tokenInfoEff.ok ? ["CoinGecko /onchain token info (GT score + security + holders; Solana)"] : []),
      ...((coin as any).ok ? ["CoinGecko /coins/{id} market_data"] : []),
      ...(nansenVerdict ? ["Nansen TGM token-information + who-bought-sold + flow-intelligence"] : []),
      ...(sosoNews.length ? ["SoSoValue news search"] : []),
      "Solana perps linker (CoinGecko derivatives cross-check; link-only)",
    ],
  };

  const evidenceText = stripSecrets(JSON.stringify(evidence).slice(0, 7000));
  const sourcesOk = evidence.sources.length > 0 && (search.ok || tokenInfoEff.ok || (coin as any).ok);

  let memoMarkdown = ""; let llmOk = false; let llmError: string | undefined;
  let verification: any = unknownVerification(true);
  if (sourcesOk) {
    const chat = await near.chat(SYSTEM, `Produce a verified sourced memo for this Solana asset.\n\nEVIDENCE (only source of truth; keys are REDACTED; do not invent; cite [Source: field] per claim):\n${evidenceText}`);
    llmOk = chat.ok; memoMarkdown = chat.content || ""; llmError = chat.error;
    if (chat.ok && chat.chatId && chat.requestBody) {
      verification = await verifyNearResponse({
        chatId: chat.chatId, model: chat.modelUsed, requestBody: chat.requestBody,
        responseText: chat.content || "", responseRawText: (chat as any).responseRawText, baseUrl: process.env.NEAR_AI_BASE_URL, apiKey: process.env.NEAR_AI_API_KEY,
      });
    }
  }

  const payload = {
    id, canonical,
    memoMarkdown: memoMarkdown || (sourcesOk ? "(No memo produced; honest unknown.)" : "Insufficient sourced evidence; NOT fabricated."),
    llmOk, llmError,
    evidenceSources: evidence.sources,
    ownScore, coinGeckoTrust: trust, nansenVerdict, sosovalueNews: sosoNews, solanaPerps: perpSummary,
    verification, // real Near signature verification when attested model used; honest unknown otherwise; != correctness
    notAdvice: true, notEndorsed: true,
    attribution: `${POWERED_BY}; ${DATA_BY}; own scoring labelled; not CoinGecko field.`,
    disclaimer: DEFAULT_DISCLAIMER,
    provenance: [...search.provenance, ...(tokenInfoEff.provenance || []), ...(coin as any).provenance, ...nansenProv, ...sosoProv, ...perps.flatMap(p => p.provenance)],
    note: "Confidential inference (Near-AI TEE); no keys sent; NOT advice; NOT CoinGecko endorsement; NOT data resale; verification!=correctness; unknown where unsourced; baseline != safe.",
  };
  // Only cache a real memo: an empty/placeholder reply is a failure in disguise,
  // and caching it would pin "No memo produced" for five minutes.
  if (payload.llmOk && memoMarkdown.length > 80 && !memoMarkdown.startsWith("(")) {
    memoCache.set(cacheKey, { at: Date.now(), payload });
  }
  return NextResponse.json(payload);
}
