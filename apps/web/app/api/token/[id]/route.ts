// Complete verified token intel. CoinGecko CORE + Nansen + SoSoValue + perps + own scoring + provenance. NOT advice. NOT fabricated. NOT resale. No key in client.
import { NextRequest, NextResponse } from "next/server";
import { coingecko, nansen, solanaPerpLinks } from "@workspace/sources";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, collectProvenance, DEFAULT_DISCLAIMER } from "@workspace/core";
import { stripSecrets, unknownVerification } from "@workspace/verify";

const SOLANA = "solana";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = id.trim();
  const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw);

  // CoinGecko canonical + trust + market + onchain (CORE)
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

  // Nansen (labels + smart-money cross-check) for the mint
  let nansenLabels: any; let smartMoneyCount = 0; let nansenProv: any[] = [];
  if (mint) {
    const lab = await nansen.profilerLabels({ address: mint, chain: SOLANA });
    nansenLabels = lab.data; nansenProv = lab.provenance;
    const sm = await nansen.tgmTokenInformation({ chain: SOLANA, token_address: mint });
    smartMoneyCount = Array.isArray((sm.data as any)?.smart_money) ? (sm.data as any).smart_money.length : 0;
    nansenProv = nansenProv.concat(sm.provenance);
  }

  // Solana perps per coin
  const perps = await solanaPerpLinks(symbol, coinId, canonical.rwaId);

  const ownScore = ownTrustScore(trust, smartMoneyCount);
  const provenance = collectProvenance(search.provenance, tokenInfo.provenance, onchainPrice.provenance, (coin as any).provenance, nansenProv, ...perps.map(p => p.provenance));

  return NextResponse.json({
    canonical, symbol, coinId, solanaMint: mint,
    coinGeckoTrust: trust, ownScore,
    market: (coin.data as any)?.market_data ?? null, onchainPrice: onchainPrice.data ?? null,
    nansenLabels: nansenLabels ?? null, smartMoneyCount,
    solanaPerps: perps,
    verification: unknownVerification(true),
    provenance,
    // NO secrets ever returned
    notAdvice: true, notEndorsed: true, disclaimer: DEFAULT_DISCLAIMER,
    note: stripSecrets("Own score is NOT a CoinGecko field; NOT advice; NOT CoinGecko endorsement; data as-is; honest unknown; verification!=correctness."),
  });
}
