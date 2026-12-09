// Nansen client. Server-side only. header `apikey`. POST JSON. Solana `solana`. Not advice. No endorsement. No copy claim. No key in client. No x402/MPP.
import { prov, type Provenance } from "@workspace/core";

const BASE = process.env.NANSEN_BASE_URL || "https://api.nansen.ai";
const KEY = () => process.env.NANSEN_API_KEY || "";

export interface NansenResult<T = unknown> { ok: boolean; status: number; data?: T; error?: string; provenance: Provenance[]; creditsCost?: number; creditsRemaining?: number; requestId?: string; }

async function nansenRequest<T = unknown>(path: string, body: unknown): Promise<NansenResult<T>> {
  const url = `${BASE}${path}`;
  let lastStatus = 0; let lastData: any = null; let lastMeta: any = undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "apikey": KEY() }, body: JSON.stringify(body ?? {}), signal: process.env.VITEST ? undefined : AbortSignal.timeout(12000) });
      const text = await r.text(); let data: any; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
      const provenance = [prov("nansen", url)];
      const num = (v: string | null) => { const n = Number(v); return Number.isFinite(n) ? n : undefined; };
      const meta = { creditsCost: num(r.headers.get("X-Nansen-Credits-Cost")), creditsRemaining: num(r.headers.get("X-Nansen-Credits-Remaining")), requestId: r.headers.get("X-Request-Id") || undefined };
      lastStatus = r.status; lastData = data; lastMeta = meta;
      if (r.status === 429 && attempt === 0) { await new Promise(res => setTimeout(res, process.env.VITEST ? 0 : 800)); continue; }
      if (!r.ok) return { ok: false, status: r.status, error: JSON.stringify(data)?.slice(0, 400), provenance, ...meta };
      return { ok: true, status: r.status, data: (data?.data ?? data) as T, provenance, ...meta };
    } catch (e) {
      if (attempt === 0) continue;
      return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e), provenance: [prov("nansen", url)] };
    }
  }
  return { ok: false, status: lastStatus, error: JSON.stringify(lastData)?.slice(0, 400), provenance: [prov("nansen", url)], ...(lastMeta || {}) };
}

export const nansen = {
  // Smart Money (Solana supported; not advice; not copy guarantee)
  smartMoneyNetflow: (body: unknown) => nansenRequest("/api/v1/smart-money/netflow", body),
  smartMoneyPnlLeaderboard: (body: unknown) => nansenRequest("/api/v1/smart-money/pnl-leaderboard", body),
  smartMoneyDexTrades: (body: unknown) => nansenRequest("/api/v1/smart-money/dex-trades", body),
  /** Nansen perp-trades are Hyperliquid; NOT Solana-venue perps. */
  smartMoneyPerpTrades: (body: unknown) => nansenRequest("/api/v1/smart-money/perp-trades", body),
  smartMoneyDcas: (body: unknown) => nansenRequest("/api/v1/smart-money/dcas", body), // deprecated
  smartMoneyHoldings: (body: unknown) => nansenRequest("/api/v1/smart-money/holdings", body),
  smartMoneyHistoricalHoldings: (body: unknown) => nansenRequest("/api/v1/smart-money/historical-holdings", body),
  // Profiler (wallet)
  profilerTransactions: (body: unknown) => nansenRequest("/api/v1/profiler/address/transactions", body),
  profilerHistoricalTransactionLookup: (body: unknown) => nansenRequest("/api/v1/profiler/address/historical-transaction-lookup", body),
  profilerPnlSummary: (body: unknown) => nansenRequest("/api/v1/profiler/address/pnl-summary", body),
  profilerCurrentBalance: (body: unknown) => nansenRequest("/api/v1/profiler/address/current-balance", body),
  profilerCounterparties: (body: unknown) => nansenRequest("/api/v1/profiler/address/counterparties", body),
  profilerCounterpartiesBatch: (body: unknown) => nansenRequest("/api/v1/profiler/address/counterparties/batch", body),
  profilerHistoricalBalances: (body: unknown) => nansenRequest("/api/v1/profiler/address/historical-balances", body),
  profilerRelatedWallets: (body: unknown) => nansenRequest("/api/v1/profiler/address/related-wallets", body),
  profilerFirstFunder: (body: unknown) => nansenRequest("/api/v1/profiler/address/first-funder", body),
  profilerPnl: (body: unknown) => nansenRequest("/api/v1/profiler/address/pnl", body),
  profilerLabels: (body: unknown) => nansenRequest("/api/v1/profiler/address/labels", body),
  profilerPremiumLabels: (body: unknown) => nansenRequest("/api/v1/profiler/address/premium-labels", body),
  profilerPerpPositions: (body: unknown) => nansenRequest("/api/v1/profiler/perp-positions", body),
  profilerPerpPnlSummary: (body: unknown) => nansenRequest("/api/v1/profiler/perp-pnl-summary", body),
  profilerPerpTrades: (body: unknown) => nansenRequest("/api/v1/profiler/perp-trades", body),
  profilerDexTrades: (body: unknown) => nansenRequest("/api/v1/profiler/dex-trades", body),
  // Token God Mode
  tgmFlows: (body: unknown) => nansenRequest("/api/v1/tgm/flows", body),
  tgmWhoBoughtSold: (body: unknown) => nansenRequest("/api/v1/tgm/who-bought-sold", body),
  tgmDexTrades: (body: unknown) => nansenRequest("/api/v1/tgm/dex-trades", body),
  tgmTransfers: (body: unknown) => nansenRequest("/api/v1/tgm/transfers", body),
  tgmHolders: (body: unknown) => nansenRequest("/api/v1/tgm/holders", body),
  tgmPnlLeaderboard: (body: unknown) => nansenRequest("/api/v1/tgm/pnl-leaderboard", body),
  tgmPerpPnlLeaderboard: (body: unknown) => nansenRequest("/api/v1/tgm/perp-pnl-leaderboard", body),
  tgmPerpPositions: (body: unknown) => nansenRequest("/api/v1/tgm/perp-positions", body),
  tgmPerpTrades: (body: unknown) => nansenRequest("/api/v1/tgm/perp-trades", body),
  tgmFlowIntelligence: (body: unknown) => nansenRequest("/api/v1/tgm/flow-intelligence", body),
  tgmPositionIntelligence: (body: unknown) => nansenRequest("/api/v1/tgm/position-intelligence", body),
  tgmTokenInformation: (body: unknown) => nansenRequest("/api/v1/tgm/token-information", body),
  tgmIndicators: (body: unknown) => nansenRequest("/api/v1/tgm/indicators", body),
  tgmTokenOhlcv: (body: unknown) => nansenRequest("/api/v1/tgm/token-ohlcv", body),
  /** Jupiter DCA on Solana. */
  tgmJupDca: (body: unknown) => nansenRequest("/api/v1/tgm/jup-dca", body),
  tgmHistoricalDexTrades: (body: unknown) => nansenRequest("/api/v1/tgm/historical-dex-trades", body),
};
