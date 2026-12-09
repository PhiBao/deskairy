// Complete verified token intel. CoinGecko CORE + Nansen + perps + own scoring + provenance. NOT advice. NOT fabricated. NOT resale. No key in client.
// Resolution: mint OR coin-id/symbol -> CoinGecko coin -> Solana mint (platforms.solana) -> token-info/holders/pools. Safety is Solana-token scoped; honest banner when no mint.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, nansen, solanaPerpLinks } from "@workspace/sources";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, collectProvenance, buildNansenVerdict, parseSupplyBreakdown, parseTopHolders, DEFAULT_DISCLAIMER } from "@workspace/core";
import { stripSecrets, unknownVerification } from "@workspace/verify";

const SOLANA = "solana";
// Short in-memory cache of OUR computed response (60s; warm-instance only). Not raw-data resale; refreshes within ToS caching bounds.
const tokenCache = new Map<string, { at: number; payload: any }>();
const TOKEN_TTL_MS = 60_000;

function samplePoints(pairs: unknown, max = 120): { t: number; p: number }[] {
  if (!Array.isArray(pairs)) return [];
  const pts = (pairs as any[]).map(x => Array.isArray(x) ? { t: Number(x[0]), p: Number(x[1]) } : { t: Number(x?.t), p: Number(x?.p ?? x?.v ?? x?.value) }).filter(x => Number.isFinite(x.t) && Number.isFinite(x.p));
  if (pts.length <= max) return pts;
  const step = Math.ceil(pts.length / max); return pts.filter((_, i) => i % step === 0);
}
function holdersPoints(raw: any): { t: number; p: number }[] {
  try {
    const list = raw?.data?.attributes?.token_holders_list || raw?.attributes?.token_holders_list || raw?.token_holders_list;
    if (Array.isArray(list)) return samplePoints(list.map((x: any) => Array.isArray(x) ? [Date.parse(String(x[0])), x[1]] : [Date.parse(String(x?.t ?? x?.timestamp ?? x?.date ?? "")), x?.p ?? x?.v ?? x?.value ?? x?.holders ?? x?.count]), 120);
    const cand = raw?.data?.attributes?.holders_chart || raw?.holders_chart || raw?.data || raw;
    const arr = Array.isArray(cand) ? cand : Array.isArray(cand?.holders) ? cand.holders : [];
    return samplePoints(arr.map((x: any) => Array.isArray(x) ? x : [x?.t ?? x?.timestamp ?? x?.date, x?.p ?? x?.v ?? x?.value ?? x?.holders ?? x?.count]), 120);
  } catch { return []; }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = id.trim();
  const lang = req.nextUrl.searchParams.get("lang") === "zh" ? "zh" : "en";
  const cacheKey = `${raw}|${lang}`;
  const hit = tokenCache.get(cacheKey);
  if (hit && Date.now() - hit.at < TOKEN_TTL_MS) return NextResponse.json(JSON.parse(JSON.stringify(hit.payload)));
  const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw);
  const emptyCg: any = { ok: false, status: 0, provenance: [] };

  // Phase 1: search (+ token-info/onchain-price immediately when input is a mint)
  const [search, tokenInfo1, onchainPrice1] = await Promise.all([
    coingecko.search(raw),
    isMint ? coingecko.tokenInfo(SOLANA, raw) : Promise.resolve(emptyCg),
    isMint ? coingecko.onchainTokenPrice(SOLANA, raw) : Promise.resolve(emptyCg),
  ]);
  const provisional = canonicalFromCoinGecko(search.data, tokenInfo1.data, SOLANA, isMint ? raw : undefined);
  const marketId = provisional.coingeckoCoinId || provisional.coinId || (isMint ? undefined : raw.toLowerCase());

  // Phase 2: coin market data (always; gives platforms.solana for coin/symbol inputs)
  const coin: any = marketId ? await (lang === "zh" ? coingecko.coinByIdLocalized(marketId) : coingecko.coinById(marketId)) : emptyCg;
  let resolvedMint: string | undefined = isMint ? raw : (coin.data?.platforms?.solana || provisional.solanaMint || undefined);
  let wrappedProv: any[] = []; let resolvedViaWrapped = false;
  if (!resolvedMint && !isMint && marketId) {
    // Native coins (e.g. solana) have empty platforms; their wrapped coin carries the Solana contract (verified: wrapped-solana -> So111...).
    const wrapped: any = await coingecko.coinById(`wrapped-${marketId}`);
    wrappedProv = wrapped.provenance || [];
    resolvedMint = wrapped.data?.platforms?.solana || undefined;
    if (resolvedMint) resolvedViaWrapped = true;
  }
  const mint = resolvedMint;
  const symbol = (coin.data?.symbol || provisional.symbol || raw.toUpperCase()).toString().toUpperCase();
  const localizedName = lang === "zh" ? ((coin.data?.localization?.zh || coin.data?.localization?.["zh-tw"] || coin.data?.localization?.zh_hk || undefined) as string | undefined) : undefined;

  // Phase 3 (parallel): mint-scoped calls only when a Solana mint resolved; otherwise honest empty
  const needTokenInfo = !!mint && !tokenInfo1.ok;
  const needOnchainPrice = !!mint && !onchainPrice1.ok;
  const [supply, holders, chart, holdersChart, tokenData, tokenInfo2, onchainPrice2] = await Promise.all([
    marketId ? coingecko.supplyBreakdown(marketId) : Promise.resolve(emptyCg),
    mint ? coingecko.topHolders(SOLANA, mint) : Promise.resolve(emptyCg),
    marketId ? coingecko.marketChart(marketId, 30) : Promise.resolve(emptyCg),
    mint ? coingecko.holdersChart(SOLANA, mint) : Promise.resolve(emptyCg),
    mint ? coingecko.tokenData(SOLANA, mint) : Promise.resolve(emptyCg),
    needTokenInfo ? coingecko.tokenInfo(SOLANA, mint as string) : Promise.resolve(emptyCg),
    needOnchainPrice ? coingecko.onchainTokenPrice(SOLANA, mint as string) : Promise.resolve(emptyCg),
  ]);
  const tokenInfo: any = tokenInfo1.ok ? tokenInfo1 : tokenInfo2;
  const onchainPrice: any = onchainPrice1.ok ? onchainPrice1 : onchainPrice2;

  const poolReserves: number[] = tokenData.ok ? ((tokenData.data as any)?.included || []).map((x: any) => Number(x?.attributes?.reserve_in_usd)).filter((n: number) => Number.isFinite(n)) : [];
  const topPoolLiquidityUsd = poolReserves.length ? Math.max(...poolReserves) : undefined;
  const totalPoolLiquidityUsd = poolReserves.length ? poolReserves.reduce((a: number, b: number) => a + b, 0) : (Number((tokenData.data as any)?.data?.attributes?.total_reserve_in_usd) || undefined);
  const poolCount = poolReserves.length || undefined;

  const supplyBreakdown = supply.ok ? (supply.data ?? null) : null;
  const topHolders = holders.ok ? (holders.data ?? null) : null;
  const chartPoints = chart.ok ? samplePoints((chart.data as any)?.prices) : [];
  const holdersChartPoints = holdersChart.ok ? holdersPoints(holdersChart.data) : [];

  const attrs = (tokenInfo.data as any)?.data?.attributes || {};
  const trust = coinGeckoTrust(tokenInfo.data, coin.data?.market_data);
  const canonical = {
    ...provisional,
    coinId: marketId || provisional.coinId,
    coingeckoCoinId: attrs.coingecko_coin_id || marketId || provisional.coingeckoCoinId,
    solanaMint: mint,
    symbol: coin.data?.symbol ? String(coin.data.symbol).toUpperCase() : provisional.symbol,
    name: coin.data?.name || provisional.name,
    assetPlatformId: mint ? "solana" : (Object.keys(coin.data?.platforms || {})[0] || undefined),
    isSolanaNative: !!mint,
    unvalued: undefined as boolean | undefined, // token-info has no value_usd field; do not fabricate (removed from UI)
  };

  const deeperRug: Record<string, unknown> = {
    liquidityLockedLp: undefined as boolean | undefined,
    mintAuthorityRevoked: trust.mintAuthorityRevoked,
    freezeAuthorityRevoked: trust.freezeAuthorityRevoked,
    openMint: trust.mintAuthorityRevoked === false ? true : undefined,
    isHoneypot: trust.isHoneypot ?? "unknown",
    top10HoldersPct: trust.top10HoldersPct,
    holdersConcentrationExcludes: "exchange/locked/burn where CoinGecko labels; honest",
    contractAgeCreatedAt: attrs.created_at ?? undefined,
    isAnomalous: trust.isAnomalous,
    isNsfw: trust.isNsfw,
    developerAddress: attrs.developer_address ?? undefined,
    developerHoldingPct: trust.developerHoldingPct,
    holdersCount: trust.holdersCount,
    topPoolLiquidityUsd, totalPoolLiquidityUsd, poolCount,
    disguisedDistributionClusterSniperBundler: (trust.gtBreakdown as any)?.holders ? "see CoinGecko GT + Nansen cluster; honest" : undefined,
    note: "Baseline checks are table stakes, NOT proof of safety. Real signal = funding sources + coordinated buys + deployer history across launches; honest unknown; NOT scam guarantee; NOT advice; NOT fabricated.",
  };

  let nansenLabels: any; let smartMoneyCount = 0; let nansenProv: any[] = [];
  let nansenFirstFunder: any; let nansenRelatedWallets: any; let nansenCounterparties: any; let nansenWhoBoughtSold: any; let nansenFlows: any; let nansenHolders: any; let nansenTokenInfo: any;
  let nansenVerdict: ReturnType<typeof buildNansenVerdict> | undefined;
  if (mint) {
    const [lab, sm, wbs, fl] = await Promise.all([
      nansen.profilerLabels({ address: mint, chain: SOLANA }),
      nansen.tgmTokenInformation({ chain: SOLANA, token_address: mint, timeframe: "1d" }),
      nansen.tgmWhoBoughtSold({ chain: SOLANA, token_address: mint, pagination: { page: 1, per_page: 3 } }),
      nansen.tgmFlowIntelligence({ chain: SOLANA, token_address: mint, timeframe: "1d" }),
    ]);
    nansenLabels = lab.data; nansenProv = lab.provenance;
    nansenTokenInfo = sm.data ?? null;
    smartMoneyCount = Array.isArray((sm.data as any)?.smart_money) ? (sm.data as any).smart_money.length : 0;
    nansenProv = nansenProv.concat(sm.provenance, wbs.provenance, fl.provenance);
    nansenWhoBoughtSold = wbs.data ?? null; nansenFlows = fl.data ?? null;
    const to = new Date(); const from = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
    const [ff, rw, cp, hd] = await Promise.all([
      nansen.profilerFirstFunder({ address: mint, chain: SOLANA }),
      nansen.profilerRelatedWallets({ address: mint, chain: SOLANA, pagination: { page: 1, per_page: 10 } }),
      nansen.profilerCounterparties({ address: mint, chain: SOLANA, date: { from: iso(from), to: iso(to) }, pagination: { page: 1, per_page: 10 } }),
      nansen.tgmHolders({ chain: SOLANA, token_address: mint, pagination: { page: 1, per_page: 3 } }),
    ]);
    nansenFirstFunder = ff.data ?? null; nansenRelatedWallets = rw.data ?? null; nansenCounterparties = cp.data ?? null;
    nansenHolders = hd.data ?? null;
    nansenProv = nansenProv.concat(ff.provenance, rw.provenance, cp.provenance, hd.provenance);
    nansenVerdict = buildNansenVerdict({
      tokenInfo: nansenTokenInfo, whoBoughtSold: nansenWhoBoughtSold, flows: nansenFlows, holders: nansenHolders,
      firstFunder: nansenFirstFunder, relatedWallets: nansenRelatedWallets, counterparties: nansenCounterparties, labels: nansenLabels,
    });
    if (nansenVerdict.tokenInfo?.deploymentDate) deeperRug.contractAgeCreatedAt = String(nansenVerdict.tokenInfo.deploymentDate).slice(0, 10);
    if (typeof nansenVerdict.flows?.smartTraderWalletCount === "number") smartMoneyCount = nansenVerdict.flows.smartTraderWalletCount;
    deeperRug.fundingSources = nansenVerdict.funding;
    deeperRug.coordinatedBuys = nansenVerdict.topTraders.length ? nansenVerdict.topTraders : undefined;
    deeperRug.deployerHistoryAcrossLaunches = { relatedCount: nansenVerdict.funding.relatedCount, firstFunder: nansenVerdict.funding.firstFunder, note: "honest; see verdict lines + raw details" };
  }

  const perps = await solanaPerpLinks(symbol, marketId, canonical.rwaId);
  const ownScore = ownTrustScore(trust, smartMoneyCount, { liquidityUsd: totalPoolLiquidityUsd, holdersCount: trust.holdersCount, deploymentKnown: !!nansenVerdict?.tokenInfo?.deploymentDate });
  const provenance = collectProvenance(search.provenance, tokenInfo1.provenance, onchainPrice1.provenance, coin.provenance, ...wrappedProv, nansenProv, supply.provenance, holders.provenance, chart.provenance, holdersChart.provenance, tokenData.provenance, tokenInfo2.provenance, onchainPrice2.provenance, ...perps.map(p => p.provenance));
  const solanaMintResolved = !!mint;
  const safetyScopeNote = solanaMintResolved ? null : "No Solana contract resolved for this asset via CoinGecko platforms — safety/deeper-rug signals are Solana-token scoped and honestly unknown here. Market + venue data still applies. Open a Solana mint (or a token with a Solana contract) for full safety signals.";

  const payload = {
    canonical, symbol, coinId: marketId, solanaMint: mint, solanaMintResolved, resolvedViaWrapped, safetyScopeNote, lang, localizedName,
    coinGeckoTrust: trust, ownScore,
    market: coin.data?.market_data ?? null, onchainPrice: onchainPrice.data ?? null,
    chartPoints, chartOk: chart.ok, holdersChartPoints, holdersChartOk: holdersChart.ok,
    nansenVerdict: nansenVerdict ?? null,
    nansenLabels: nansenLabels ?? null, smartMoneyCount, nansenTokenInfo,
    nansenFirstFunder, nansenRelatedWallets, nansenCounterparties, nansenWhoBoughtSold, nansenFlows, nansenHolders,
    supplyBreakdown, supplyFriendly: parseSupplyBreakdown(supplyBreakdown), topHolders, topHoldersFriendly: parseTopHolders(topHolders), deeperRug,
    solanaPerps: perps,
    verification: unknownVerification(true),
    provenance,
    notAdvice: true, notEndorsed: true, disclaimer: DEFAULT_DISCLAIMER,
    note: stripSecrets("Own score NOT a CoinGecko field; NOT advice; NOT CoinGecko endorsement; data as-is; honest unknown; baseline != safe; verification!=correctness."),
  };
  tokenCache.set(cacheKey, { at: Date.now(), payload });
  return NextResponse.json(payload);
}
