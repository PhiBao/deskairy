// SoSoValue client. Server-side only. x-soso-api-key. Free 100RPM + 10k/mo. 429 402901 backoff. No key in client. No fabricated news.
import { prov, type Provenance } from "@workspace/core";

const BASE = process.env.SOSOVALUE_BASE_URL || "https://openapi.sosovalue.com/openapi/v1";
const V3 = process.env.SOSOVALUE_V3_BASE_URL || "https://openapi.sosovalue.com/openapi/v3";
const KEY = () => process.env.SOSOVALUE_API_KEY || "";

export interface SosoResult<T = unknown> { ok: boolean; status: number; data?: T; error?: string; provenance: Provenance[]; rateLimitRemainingMinute?: number; rateLimitRemainingMonth?: number; }

async function soso<T = unknown>(path: string, base = BASE, attempt = 0): Promise<SosoResult<T>> {
  const url = `${base}${path}`;
  try {
    const r = await fetch(url, { headers: { "x-soso-api-key": KEY() } });
    const remMin = Number(r.headers.get("X-RateLimit-Remaining-Minute") || NaN);
    const remMon = Number(r.headers.get("X-RateLimit-Remaining-Month") || NaN);
    const text = await r.text(); let data: any; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (r.status === 429 && attempt < 3) { await new Promise(res => setTimeout(res, 1000 * 2 ** attempt)); return soso<T>(path, base, attempt + 1); }
    const provenance = [prov("sosovalue", url)];
    if (!r.ok || (data && data.code !== 0 && data.code !== undefined)) return { ok: false, status: r.status, error: JSON.stringify(data)?.slice(0, 400), provenance, rateLimitRemainingMinute: isNaN(remMin) ? undefined : remMin, rateLimitRemainingMonth: isNaN(remMon) ? undefined : remMon };
    return { ok: true, status: r.status, data: (data?.data ?? data) as T, provenance, rateLimitRemainingMinute: isNaN(remMin) ? undefined : remMin, rateLimitRemainingMonth: isNaN(remMon) ? undefined : remMon };
  } catch (e) { return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e), provenance: [prov("sosovalue", url)] }; }
}

export const sosovalue = {
  // Feeds — news homepage
  news: (params = "") => soso(`/news${params ? `?${params}` : ""}`),
  hotNews: () => soso("/news/hot"),
  pickNews: (params = "") => soso(`/news/pick${params ? `?${params}` : ""}`),
  searchNews: (keyword: string, params = "") => soso(`/news/search?keyword=${encodeURIComponent(keyword)}${params ? `&${params}` : ""}`),
  podcasts: (id: string) => soso(`/podcasts/${encodeURIComponent(id)}`),
  // Currency
  currencies: () => soso("/currencies"),
  currencyById: (id: string) => soso(`/currencies/${encodeURIComponent(id)}`),
  marketSnapshot: (id: string) => soso(`/currencies/${encodeURIComponent(id)}/market-snapshot`),
  tokenEconomics: (id: string) => soso(`/currencies/${encodeURIComponent(id)}/token-economics`),
  currencyKlines: (id: string, interval = "1d", params = "") => soso(`/currencies/${encodeURIComponent(id)}/klines?interval=${interval}${params ? `&${params}` : ""}`),
  currencySupply: (id: string) => soso(`/currencies/${encodeURIComponent(id)}/supply`),
  currencyPairs: (id: string) => soso(`/currencies/${encodeURIComponent(id)}/pairs`),
  sectorSpotlight: () => soso("/currencies/sector-spotlight"),
  fundraisingForCurrency: (id: string) => soso(`/currencies/${encodeURIComponent(id)}/fundraising`),
  // ETF
  etfSummaryHistory: (symbol: string, country = "US", params = "") => soso(`/etfs/summary-history?symbol=${encodeURIComponent(symbol)}&country_code=${country}${params ? `&${params}` : ""}`),
  etfList: () => soso("/etfs"),
  etfSnapshot: (ticker: string) => soso(`/etfs/${encodeURIComponent(ticker)}/market-snapshot`),
  etfHistory: (ticker: string, params = "") => soso(`/etfs/${encodeURIComponent(ticker)}/history${params ? `?${params}` : ""}`),
  // SoSoValue Index
  indices: () => soso("/indices"),
  indexConstituents: (t: string) => soso(`/indices/${encodeURIComponent(t)}/constituents`),
  indexSnapshot: (t: string) => soso(`/indices/${encodeURIComponent(t)}/market-snapshot`),
  indexKlines: (t: string, params = "") => soso(`/indices/${encodeURIComponent(t)}/klines${params ? `?${params}` : ""}`),
  // Crypto Stocks
  cryptoStocks: () => soso("/crypto-stocks"),
  cryptoStockSnapshot: (t: string) => soso(`/crypto-stocks/${encodeURIComponent(t)}/market-snapshot`),
  cryptoStockMarketCap: (t: string, params = "") => soso(`/crypto-stocks/${encodeURIComponent(t)}/market-cap${params ? `?${params}` : ""}`),
  cryptoStockKlines: (t: string, params = "") => soso(`/crypto-stocks/${encodeURIComponent(t)}/klines${params ? `?${params}` : ""}`),
  // BTC Treasuries
  btcTreasuries: () => soso("/btc-treasuries"),
  btcPurchaseHistory: (t: string, params = "") => soso(`/btc-treasuries/${encodeURIComponent(t)}/purchase-history${params ? `?${params}` : ""}`),
  // Fundraising
  fundraisingProjects: (params = "") => soso(`/fundraising/projects${params ? `?${params}` : ""}`),
  fundraisingProject: (id: string) => soso(`/fundraising/projects/${encodeURIComponent(id)}`),
  // Macro
  macroEvents: (params = "") => soso(`/macro/events${params ? `?${params}` : ""}`),
  macroEventHistory: (e: string, params = "") => soso(`/macro/events/${encodeURIComponent(e)}/history${params ? `?${params}` : ""}`),
  macroRates: () => soso("/macro/rates"),
  macroRateHistory: (code: string, params = "") => soso(`/macro/rates/${encodeURIComponent(code)}/history${params ? `?${params}` : ""}`),
  fomcProbabilities: () => soso("/macro/fomc-probabilities"),
  // Analysis + market
  analyses: () => soso("/analyses"),
  analysis: (chart: string) => soso(`/analyses/${encodeURIComponent(chart)}`),
  marketOverview: () => soso("/market/overview"),
  // v3 market data (perps + equities) — separate contract; honest
  v3Instruments: (params = "") => soso(`/instruments${params ? `?${params}` : ""}`, V3),
};
