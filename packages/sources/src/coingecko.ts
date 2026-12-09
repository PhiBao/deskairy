// CoinGecko CORE client. Server-side only. Key from env. Never log/return key. No webhooks. No resale.
import { prov, type Provenance } from "@workspace/core";

const BASE = process.env.COINGECKO_BASE_URL || "https://pro-api.coingecko.com/api/v3";
const KEY = () => process.env.COINGECKO_API_KEY || "";

export interface CgResult<T = unknown> { ok: boolean; status: number; data?: T; error?: string; provenance: Provenance[]; }

const cache = new Map<string, { at: number; status: number; data: unknown }>();
const CACHE_TTL_MS = 30_000;
const cacheEnabled = () => !process.env.VITEST;

async function cg<T = unknown>(path: string, init?: RequestInit): Promise<CgResult<T>> {
  const url = `${BASE}${path}`;
  const headers: Record<string, string> = { "content-type": "application/json" };
  const key = KEY();
  if (key) headers["x-cg-pro-api-key"] = key; // server-side only; never in client; never in provenance
  // recorded request must NOT include key
  const safeRequest = url;
  const cacheKey = `${init?.method || "GET"} ${path}`;
  if (cacheEnabled()) {
    const hit = cache.get(cacheKey);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return { ok: true, status: hit.status, data: hit.data as T, provenance: [prov("coingecko", safeRequest)] };
  }
  let lastStatus = 0; let lastData: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(url, { ...init, headers: { ...headers, ...(init?.headers as Record<string, string> || {}) } });
      const text = await r.text();
      let data: unknown; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
      lastStatus = r.status; lastData = data;
      if (r.status === 429 && attempt === 0) { await new Promise(res => setTimeout(res, process.env.VITEST ? 0 : 800)); continue; }
      const provenance = [prov("coingecko", safeRequest)];
      if (!r.ok) return { ok: false, status: r.status, error: typeof data === "string" ? data : JSON.stringify(data)?.slice(0, 500), provenance };
      if (cacheEnabled()) cache.set(cacheKey, { at: Date.now(), status: r.status, data });
      return { ok: true, status: r.status, data: data as T, provenance };
    } catch (e) {
      if (attempt === 0) continue;
      return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e), provenance: [prov("coingecko", safeRequest)] };
    }
  }
  return { ok: false, status: lastStatus, error: typeof lastData === "string" ? lastData : JSON.stringify(lastData)?.slice(0, 500), provenance: [prov("coingecko", safeRequest)] };
}

export const coingecko = {
  base: BASE,
  ping: () => cg<{ gecko_says: string }>("/ping"),
  // canonical + market
  search: (q: string) => cg(`/search?query=${encodeURIComponent(q)}`),
  coinsList: () => cg("/coins/list"),
  simplePrice: (ids: string, vs = "usd") => cg(`/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=${vs}&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true`),
  coinById: (id: string) => cg(`/coins/${encodeURIComponent(id)}?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false`),
  coinByIdLocalized: (id: string) => cg(`/coins/${encodeURIComponent(id)}?localization=true&tickers=true&market_data=true&community_data=false&developer_data=false`),
  coinByContract: (platform: string, address: string) => cg(`/coins/${encodeURIComponent(platform)}/contract/${encodeURIComponent(address)}`),
  marketChart: (id: string, days: string | number = 30) => cg(`/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${days}`),
  marketChartRange: (id: string, from: number, to: number) => cg(`/coins/${encodeURIComponent(id)}/market_chart/range?vs_currency=usd&from=${from}&to=${to}`),
  categories: () => cg("/coins/categories"),
  topGainersLosers: (duration = "24h") => cg(`/coins/top_gainers_losers?vs_currency=usd&duration=${duration}`),
  trending: () => cg("/search/trending"),
  supplyBreakdown: (id: string) => cg(`/coins/${encodeURIComponent(id)}/supply_breakdown`),
  // onchain Solana
  onchainTokenPrice: (network: string, addresses: string) => cg(`/onchain/simple/networks/${encodeURIComponent(network)}/token_price/${encodeURIComponent(addresses)}?include_24hr_price_change=true`),
  tokenInfo: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(address)}/info`),
  tokenData: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(address)}?include=top_pools`),
  tokenPools: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(address)}/pools`),
  tokenTrades: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(address)}/trades`),
  topHolders: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(address)}/top_holders`),
  holdersChart: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(address)}/holders_chart`),
  topTraders: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(address)}/top_traders`),
  trendingPools: (network: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/trending_pools`),
  newPools: (network: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/new_pools`),
  poolOhlcv: (network: string, pool: string, timeframe = "day") => cg(`/onchain/networks/${encodeURIComponent(network)}/pools/${encodeURIComponent(pool)}/ohlcv/${timeframe}`),
  poolMegafilter: (query: string) => cg(`/onchain/pools/megafilter?networks=solana&${query}`),
  coinMegafilter: (query: string) => cg(`/coins/megafilter?${query}`),
  // wallets (Solana supported; Analyst+)
  walletBalances: (address: string, networks = "solana") => cg(`/onchain/wallets/${encodeURIComponent(address)}/balances?networks=${networks}`),
  walletTransfers: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/wallets/${encodeURIComponent(address)}/transfers`),
  walletPnl: (address: string, networks = "solana") => cg(`/onchain/wallets/${encodeURIComponent(address)}/pnl?networks=${networks}`),
  walletTrades: (network: string, address: string) => cg(`/onchain/networks/${encodeURIComponent(network)}/wallets/${encodeURIComponent(address)}/trades`),
  // RWA / tokenized
  rwasList: () => cg("/rwas/list"),
  rwaById: (id: string) => cg(`/rwas/${encodeURIComponent(id)}`),
  rwaTickers: (id: string) => cg(`/rwas/${encodeURIComponent(id)}/tickers`),
  rwaMarketChart: (id: string) => cg(`/rwas/${encodeURIComponent(id)}/market_chart`),
  rwasMarkets: (includeNonTokenized = true) => cg(`/rwas/markets?include_non_tokenized=${includeNonTokenized}`),
  rwaIssuersList: () => cg("/rwas/issuers/list"),
  rwaIssuerById: (id: string) => cg(`/rwas/issuers/${encodeURIComponent(id)}`),
  // news + insights (Analyst+)
  news: (params = "") => cg(`/news${params ? `?${params}` : ""}`),
  insights: (params = "") => cg(`/insights${params ? `?${params}` : ""}`),
  // derivatives (perps context; Solana-venue not guaranteed; honest)
  derivatives: (page = 1) => cg(`/derivatives?page=${page}`),
  derivativesExchanges: () => cg("/derivatives/exchanges"),
  derivativesUnderlyingsList: () => cg("/derivatives/underlyings/list"),
  derivativesUnderlyings: () => cg("/derivatives/underlyings"),
};
