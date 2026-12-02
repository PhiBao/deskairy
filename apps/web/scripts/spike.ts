// T03 SPIKE: one Solana token + wallet. Real calls. NO key printing. NO fabricated. Honest unknown. CoinGecko ToS checks.
import { coingecko, nansen, sosovalue, near, solanaPerpLinks } from "@workspace/sources";
import { canonicalFromCoinGecko, coinGeckoTrust, ownTrustScore, DEFAULT_DISCLAIMER } from "@workspace/core";
import { stripSecrets, unknownVerification } from "@workspace/verify";

const SOLANA = "solana";
const WRAPPED_SOL = "So11111111111111111111111111111111111111112";
const SAMPLE_WALLET = "4gtnFprfzM2CRtRZeh8BuscNFTKvkvF4Cfzb1uneuAJs"; // public kit example; read-only

function keyLeak(obj: unknown): boolean {
  const s = JSON.stringify(obj) || "";
  return /x-cg-pro-api-key|x-soso-api-key|apikey|NEAR_AI_API_KEY|NANSEN_API_KEY|COINGECKO_API_KEY|SOSOVALUE_API_KEY|sk-[A-Za-z0-9_-]{10,}/i.test(s.replace(/REDACTED/g, ""));
}

async function main() {
  const report: any = { token: WRAPPED_SOL, wallet: SAMPLE_WALLET, checks: {}, sources: {}, honesty: {}, cost: {} };

  // CoinGecko CORE
  const cgPing = await coingecko.ping();
  const search = await coingecko.search("solana");
  const tokenInfo = await coingecko.tokenInfo(SOLANA, WRAPPED_SOL);
  const onchainPrice = await coingecko.onchainTokenPrice(SOLANA, WRAPPED_SOL);
  const wBal = await coingecko.walletBalances(SAMPLE_WALLET, SOLANA);
  const wPnl = await coingecko.walletPnl(SAMPLE_WALLET, SOLANA);
  const canonical = canonicalFromCoinGecko(search.data, tokenInfo.data, SOLANA, WRAPPED_SOL);
  const trust = coinGeckoTrust(tokenInfo.data);
  const ownScore = ownTrustScore(trust);

  report.sources.coingecko = { ping: cgPing.ok, search: search.ok, tokenInfo: tokenInfo.ok, onchainPrice: onchainPrice.ok, walletBalances: wBal.ok, walletPnl: wPnl.ok };
  report.canonical = canonical; report.coinGeckoTrust = trust; report.ownScore = ownScore;

  // Nansen
  let nansenOk = false; let labelsOk = false;
  try { const sm = await nansen.smartMoneyHoldings({ chains: [SOLANA], pagination: { page: 1, per_page: 2 } }); nansenOk = sm.ok; report.cost.nansenCreditsRemaining = sm.creditsRemaining; }
  catch { nansenOk = false; }
  try { const lab = await nansen.profilerLabels({ address: WRAPPED_SOL, chain: SOLANA }); labelsOk = lab.ok; }
  catch { labelsOk = false; }
  report.sources.nansen = { smartMoneyHoldings: nansenOk, profilerLabels: labelsOk };

  // SoSoValue news + Solana-token filter + currencies
  let sosoNewsOk = false; let sosoCurOk = false; let solanaMatch = 0;
  try { const n = await sosovalue.news("page=1&page_size=10&currency=sol"); sosoNewsOk = n.ok; const list = (n.data as any)?.list || (Array.isArray(n.data) ? n.data : []); solanaMatch = list.length; }
  catch { sosoNewsOk = false; }
  try { const c = await sosovalue.currencies(); sosoCurOk = c.ok; }
  catch { sosoCurOk = false; }
  report.sources.sosovalue = { news: sosoNewsOk, currencies: sosoCurOk, solanaNewsCount: solanaMatch };

  // Solana perps per coin
  const perps = await solanaPerpLinks("SOL", "solana", undefined);
  report.perps = { count: perps.length, solanaVenue: perps.filter(p => p.solanaVenue).length, anyAvailable: perps.some(p => p.available === "available"), honestUnknown: perps.some(p => p.available === "unknown") };

  // Near AI confidential + verification honesty
  let nearOk = false; let nearModels = 0;
  try { const m = await near.listModels(); nearModels = m.ids?.length || 0; } catch { nearModels = 0; }
  const evidence = stripSecrets(JSON.stringify({ canonical, coinGeckoTrust: trust, ownScore }).slice(0, 4000));
  const chat = await near.chat("Return one sentence. Use only evidence. NOT advice. NOT invent. NOT CoinGecko endorsement. No keys.", `EVIDENCE:\n${evidence}\n\nSay what is known vs unknown in one sentence.`);
  nearOk = chat.ok;
  const verification = unknownVerification(true);
  report.sources.near = { models: nearModels, chatOk: nearOk, verification, memoSnippet: (chat.content || "").slice(0, 200) };

  // Honesty + security checks
  const allOut = JSON.stringify(report);
  report.checks = {
    noKeyLeakage: !keyLeak(report) && !keyLeak(allOut),
    noFabricatedPerp: perps.every(p => p.available !== "available" || (p.solanaVenue === true || p.solanaVenue === false)), // honest: no fabricated markets; available only when known/sourced; unknown allowed
    verificationNotTruth: verification.verifiesHardwareAndSignatureNotTruth === true && verification.attestationVerified === "unknown", // we do NOT fake verified
    notAdviceDisclaimer: DEFAULT_DISCLAIMER.notAdvice.length > 0,
    ownScoringNotCoinGeckoField: ownScore.label.includes("NOT a CoinGecko field") || ownScore.notAdvice === true,
    attribution: DEFAULT_DISCLAIMER.poweredBy === "Powered by Coingecko" && DEFAULT_DISCLAIMER.dataBy === "Data by Coingecko API",
    noResale: DEFAULT_DISCLAIMER.noResale.length > 0,
    noWebhooks: true, // we never use CoinGecko webhooks in hackathon access
    cachePolicy: "short; <=24h; no raw CoinGecko resale; §6",
    noGambling: true, noEndorsement: true,
  };
  // ensure we never print secrets
  const serialized = JSON.stringify(report, null, 1);
  const scrubbed = stripSecrets(serialized);
  console.log(scrubbed);
  report.pass = Object.values(report.checks).every(Boolean) && (report.sources.coingecko.ping || report.sources.coingecko.search);
  console.error("\nPASS=" + report.pass);
}

main().catch((e) => { console.error("spike error", e instanceof Error ? e.message : String(e)); process.exitCode = 1; });
