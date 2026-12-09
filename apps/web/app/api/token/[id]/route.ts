// Complete verified token intel. CoinGecko CORE + Nansen + perps + own scoring + provenance. NOT advice. NOT fabricated. NOT resale. No key in client.
// Research order + deeper rug signal (funding/coordinated/deployer) + honest unknown. Baseline != safe.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, nansen, solanaPerpLinks } from "@workspace/sources";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, collectProvenance, buildNansenVerdict, DEFAULT_DISCLAIMER } from "@workspace/core";
import { stripSecrets, unknownVerification } from "@workspace/verify";

const SOLANA = "solana";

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
  const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw);

  const searchP = coingecko.search(raw);
  const tokenInfoP = isMint ? coingecko.tokenInfo(SOLANA, raw) : Promise.resolve({ ok: false, status: 0, provenance: [] } as any);
  const onchainPriceP = isMint ? coingecko.onchainTokenPrice(SOLANA, raw) : Promise.resolve({ ok: false, status: 0, provenance: [] } as any);
  const [search, tokenInfo, onchainPrice] = await Promise.all([searchP, tokenInfoP, onchainPriceP]);

  const canonical = canonicalFromCoinGecko(search.data, tokenInfo.data, SOLANA, isMint ? raw : undefined);
  const symbol = canonical.symbol || raw.toUpperCase();
  const marketId = canonical.coingeckoCoinId || canonical.coinId || (isMint ? undefined : raw.toLowerCase());
  const coinId = marketId;
  const mint = canonical.solanaMint || (isMint ? raw : undefined);

  const coinP = marketId ? (lang === "zh" ? coingecko.coinByIdLocalized(marketId) : coingecko.coinById(marketId)) : Promise.resolve({ ok: false as const, status: 0, provenance: [] as never[] });
  const coin = await coinP as any;
  const trust = coinGeckoTrust(tokenInfo.data, coin.data?.market_data);
  const localizedName = lang === "zh" ? ((coin.data?.localization?.zh || coin.data?.localization?.["zh-tw"] || coin.data?.localization?.zh_hk || undefined) as string | undefined) : undefined;

  const [supply, holders, chart, holdersChart, tokenData] = await Promise.all([
    coinId ? coingecko.supplyBreakdown(coinId) : Promise.resolve({ ok: false, provenance: [] } as any),
    mint ? coingecko.topHolders(SOLANA, mint) : Promise.resolve({ ok: false, provenance: [] } as any),
    coinId ? coingecko.marketChart(coinId, 30) : Promise.resolve({ ok: false, provenance: [] } as any),
    mint ? coingecko.holdersChart(SOLANA, mint) : Promise.resolve({ ok: false, provenance: [] } as any),
    mint ? coingecko.tokenData(SOLANA, mint) : Promise.resolve({ ok: false, provenance: [] } as any),
  ]);
  const poolReserves: number[] = tokenData.ok ? ((tokenData.data as any)?.included || []).map((x: any) => Number(x?.attributes?.reserve_in_usd)).filter((n: number) => Number.isFinite(n)) : [];
  const topPoolLiquidityUsd = poolReserves.length ? Math.max(...poolReserves) : undefined;
  const totalPoolLiquidityUsd = poolReserves.length ? poolReserves.reduce((a: number, b: number) => a + b, 0) : (Number((tokenData.data as any)?.data?.attributes?.total_reserve_in_usd) || undefined);
  const poolCount = poolReserves.length || undefined;
  const supplyBreakdown = supply.ok ? (supply.data ?? null) : null;
  const topHolders = holders.ok ? (holders.data ?? null) : null;
  const chartPoints = chart.ok ? samplePoints((chart.data as any)?.prices) : [];
  const holdersChartPoints = holdersChart.ok ? holdersPoints(holdersChart.data) : [];

  const attrs = (tokenInfo.data as any)?.data?.attributes || {};
  const deeperRug: Record<string, unknown> = {
    liquidityLockedLp: undefined as boolean | undefined, // honest unknown; not always exposed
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
    const [lab, sm] = await Promise.all([
      nansen.profilerLabels({ address: mint, chain: SOLANA }),
      // timeframe is REQUIRED for tgm/token-information (verified live: 422 without it)
      nansen.tgmTokenInformation({ chain: SOLANA, token_address: mint, timeframe: "1d" }),
    ]);
    nansenLabels = lab.data; nansenProv = lab.provenance;
    nansenTokenInfo = sm.data ?? null;
    smartMoneyCount = Array.isArray((sm.data as any)?.smart_money) ? (sm.data as any).smart_money.length : 0;
    nansenProv = nansenProv.concat(sm.provenance);
    const to = new Date(); const from = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
    const [ff, rw, cp, wbs, fl, hd] = await Promise.all([
      nansen.profilerFirstFunder({ address: mint, chain: SOLANA }),
      nansen.profilerRelatedWallets({ address: mint, chain: SOLANA, pagination: { page: 1, per_page: 10 } }),
      // date is a DateRange {from,to} in the live schema (verified)
      nansen.profilerCounterparties({ address: mint, chain: SOLANA, date: { from: iso(from), to: iso(to) }, pagination: { page: 1, per_page: 10 } }),
      nansen.tgmWhoBoughtSold({ chain: SOLANA, token_address: mint, pagination: { page: 1, per_page: 3 } }),
      nansen.tgmFlowIntelligence({ chain: SOLANA, token_address: mint, timeframe: "1d" }),
      nansen.tgmHolders({ chain: SOLANA, token_address: mint, pagination: { page: 1, per_page: 3 } }),
    ]);
    nansenFirstFunder = ff.data ?? null; nansenRelatedWallets = rw.data ?? null; nansenCounterparties = cp.data ?? null;
    nansenWhoBoughtSold = wbs.data ?? null; nansenFlows = fl.data ?? null; nansenHolders = hd.data ?? null;
    nansenProv = nansenProv.concat(ff.provenance, rw.provenance, cp.provenance, wbs.provenance, fl.provenance, hd.provenance);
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

  const perps = await solanaPerpLinks(symbol, coinId, canonical.rwaId);
  const ownScore = ownTrustScore(trust, smartMoneyCount, { liquidityUsd: totalPoolLiquidityUsd, holdersCount: trust.holdersCount, deploymentKnown: !!nansenVerdict?.tokenInfo?.deploymentDate });
  const provenance = collectProvenance(search.provenance, tokenInfo.provenance, onchainPrice.provenance, coin.provenance, nansenProv, supply.provenance, holders.provenance, chart.provenance, holdersChart.provenance, tokenData.provenance, ...perps.map(p => p.provenance));

  return NextResponse.json({
    canonical, symbol, coinId, solanaMint: mint, lang, localizedName,
    coinGeckoTrust: trust, ownScore,
    market: coin.data?.market_data ?? null, onchainPrice: onchainPrice.data ?? null,
    chartPoints, chartOk: chart.ok, holdersChartPoints, holdersChartOk: holdersChart.ok,
    nansenVerdict: nansenVerdict ?? null,
    nansenLabels: nansenLabels ?? null, smartMoneyCount, nansenTokenInfo,
    nansenFirstFunder, nansenRelatedWallets, nansenCounterparties, nansenWhoBoughtSold, nansenFlows, nansenHolders,
    supplyBreakdown, topHolders, deeperRug,
    solanaPerps: perps,
    verification: unknownVerification(true),
    provenance,
    notAdvice: true, notEndorsed: true, disclaimer: DEFAULT_DISCLAIMER,
    note: stripSecrets("Own score NOT a CoinGecko field; NOT advice; NOT CoinGecko endorsement; data as-is; honest unknown; baseline != safe; verification!=correctness."),
  });
}
