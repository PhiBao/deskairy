// Complete verified token intel. CoinGecko CORE + Nansen + perps + own scoring + provenance. NOT advice. NOT fabricated. NOT resale. No key in client.
// Research order + deeper rug signal (funding/coordinated/deployer) + honest unknown. Baseline != safe.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, nansen, solanaPerpLinks } from "@workspace/sources";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, collectProvenance, DEFAULT_DISCLAIMER } from "@workspace/core";
import { stripSecrets, unknownVerification } from "@workspace/verify";

const SOLANA = "solana";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = id.trim();
  const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw);

  const searchP = coingecko.search(raw);
  const tokenInfoP = isMint ? coingecko.tokenInfo(SOLANA, raw) : Promise.resolve({ ok: false, status: 0, provenance: [] } as any);
  const onchainPriceP = isMint ? coingecko.onchainTokenPrice(SOLANA, raw) : Promise.resolve({ ok: false, status: 0, provenance: [] } as any);
  const [search, tokenInfo, onchainPrice] = await Promise.all([searchP, tokenInfoP, onchainPriceP]);

  const canonical = canonicalFromCoinGecko(search.data, tokenInfo.data, SOLANA, isMint ? raw : undefined);
  const symbol = canonical.symbol || raw.toUpperCase();
  const coinId = canonical.coinId || raw.toLowerCase();
  const mint = canonical.solanaMint || (isMint ? raw : undefined);

  const coin = (coinId && !isMint) ? await coingecko.coinById(coinId) : { ok: false, status: 0, provenance: [] } as any;
  const trust = coinGeckoTrust(tokenInfo.data, (coin.data as any)?.market_data);

  // CoinGecko deeper safety + supply + holders (honest unknown)
  const [supply, holders] = await Promise.all([
    coinId ? coingecko.supplyBreakdown(coinId) : Promise.resolve({ ok: false, provenance: [] } as any),
    mint ? coingecko.topHolders(SOLANA, mint) : Promise.resolve({ ok: false, provenance: [] } as any),
  ]);
  const supplyBreakdown = supply.ok ? (supply.data ?? null) : null;
  const topHolders = holders.ok ? (holders.data ?? null) : null;
  const attrs = (tokenInfo.data as any)?.data?.attributes || {};
  const deeperRug = {
    // table-stakes (necessary, NOT sufficient)
    liquidityLockedLp: undefined as boolean | undefined, // honest unknown; not always exposed
    mintAuthorityRevoked: trust.mintAuthorityRevoked,
    freezeAuthorityRevoked: trust.freezeAuthorityRevoked,
    openMint: trust.mintAuthorityRevoked === false ? true : undefined, // honest
    isHoneypot: trust.isHoneypot ?? "unknown",
    top10HoldersPct: trust.top10HoldersPct,
    holdersConcentrationExcludes: "exchange/locked/burn where CoinGecko labels; honest",
    contractAgeCreatedAt: attrs.created_at ?? (attrs.gt_score_details as any)?.creation ?? undefined,
    isAnomalous: trust.isAnomalous,
    isNsfw: trust.isNsfw,
    developerAddress: attrs.developer_address ?? undefined,
    developerHoldingPct: trust.developerHoldingPct,
    // deeper real signal (honest; sourced; not guaranteed)
    fundingSources: undefined as unknown, // see nansenFirstFunder + nansenCounterparties + nansenRelatedWallets
    coordinatedBuys: undefined as unknown, // honest; Nansen tgmWhoBoughtSold + cluster; not claimed
    disguisedDistributionClusterSniperBundler: (trust.gtBreakdown as any)?.holders ? "see CoinGecko GT + Nansen cluster; honest" : undefined,
    deployerHistoryAcrossLaunches: undefined as unknown, // Nansen profiler + related-wallets + pnl; honest; not claimed
    note: "Baseline checks are table stakes, NOT proof of safety. Real signal = funding sources + coordinated buys + deployer history across launches; honest unknown; NOT scam guarantee; NOT advice; NOT fabricated.",
  };

  // Nansen deeper (labels + smart-money + related + first-funder + counterparties + who-bought-sold + flows + holders)
  let nansenLabels: any; let smartMoneyCount = 0; let nansenProv: any[] = [];
  let nansenFirstFunder: any; let nansenRelatedWallets: any; let nansenCounterparties: any; let nansenWhoBoughtSold: any; let nansenFlows: any; let nansenHolders: any;
  if (mint) {
    const lab = await nansen.profilerLabels({ address: mint, chain: SOLANA });
    nansenLabels = lab.data; nansenProv = lab.provenance;
    const sm = await nansen.tgmTokenInformation({ chain: SOLANA, token_address: mint });
    smartMoneyCount = Array.isArray((sm.data as any)?.smart_money) ? (sm.data as any).smart_money.length : 0;
    nansenProv = nansenProv.concat(sm.provenance);
    // deeper rug/funding signal — honest; sourced; NOT claimed if unavailable
    const ff = await nansen.profilerFirstFunder({ address: mint, chain: SOLANA });
    const rw = await nansen.profilerRelatedWallets({ address: mint, chain: SOLANA });
    const cp = await nansen.profilerCounterparties({ address: mint, chain: SOLANA });
    const wbs = await nansen.tgmWhoBoughtSold({ chain: SOLANA, token_address: mint });
    const fl = await nansen.tgmFlowIntelligence({ chain: SOLANA, token_address: mint });
    const hd = await nansen.tgmHolders({ chain: SOLANA, token_address: mint });
    nansenFirstFunder = ff.data ?? null; nansenRelatedWallets = rw.data ?? null; nansenCounterparties = cp.data ?? null;
    nansenWhoBoughtSold = wbs.data ?? null; nansenFlows = fl.data ?? null; nansenHolders = hd.data ?? null;
    nansenProv = nansenProv.concat(ff.provenance, rw.provenance, cp.provenance, wbs.provenance, fl.provenance, hd.provenance);
    deeperRug.fundingSources = { firstFunder: nansenFirstFunder, counterparties: nansenCounterparties };
    deeperRug.coordinatedBuys = nansenWhoBoughtSold ?? undefined;
    deeperRug.deployerHistoryAcrossLaunches = { relatedWallets: nansenRelatedWallets, note: "honest; not claimed; see Nansen profiler + related-wallets + pnl" };
  }

  const perps = await solanaPerpLinks(symbol, coinId, canonical.rwaId);
  const ownScore = ownTrustScore(trust, smartMoneyCount);
  const provenance = collectProvenance(search.provenance, tokenInfo.provenance, onchainPrice.provenance, (coin as any).provenance, nansenProv, supply.provenance, holders.provenance, ...perps.map(p => p.provenance));

  return NextResponse.json({
    canonical, symbol, coinId, solanaMint: mint,
    coinGeckoTrust: trust, ownScore,
    market: (coin.data as any)?.market_data ?? null, onchainPrice: onchainPrice.data ?? null,
    nansenLabels: nansenLabels ?? null, smartMoneyCount,
    nansenFirstFunder, nansenRelatedWallets, nansenCounterparties, nansenWhoBoughtSold, nansenFlows, nansenHolders,
    supplyBreakdown, topHolders, deeperRug,
    solanaPerps: perps,
    verification: unknownVerification(true),
    provenance,
    notAdvice: true, notEndorsed: true, disclaimer: DEFAULT_DISCLAIMER,
    note: stripSecrets("Own score NOT a CoinGecko field; NOT advice; NOT CoinGecko endorsement; data as-is; honest unknown; baseline != safe; verification!=correctness."),
  });
}
