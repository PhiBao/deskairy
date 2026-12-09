// Entity-linked news matching. Real fields only (SoSoValue matched_currencies + tags + exact mint/ids). No keyword regex. Honest unlinked.

export interface NewsEntityQuery { symbol?: string; coinId?: string; mint?: string; rwaId?: string; name?: string }

export const KNOWN_SOLANA_CURRENCY_SYMBOLS = new Set(["SOL", "MSOL", "JUP", "PUMP", "BONK", "WIF", "PYTH", "JTO", "ORCA", "RAY", "USDC"]);

function norm(s: unknown): string { return String(s ?? "").trim().toUpperCase(); }

export function stripHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ").trim();
}

export function matchNewsItem(item: any, q: NewsEntityQuery): { linked: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const sym = norm(q.symbol);
  const mint = (q.mint || "").trim();
  const coinId = (q.coinId || "").trim().toLowerCase();
  const rwaId = (q.rwaId || "").trim().toLowerCase();
  const qName = (q.name || "").trim();

  const matched = Array.isArray(item?.matched_currencies) ? item.matched_currencies : [];
  for (const m of matched) {
    const ms = norm(m?.symbol);
    if (sym && ms === sym) reasons.push(`matched_currencies symbol ${ms}`);
    if (coinId && norm(m?.name).toLowerCase() === coinId) reasons.push(`matched_currencies name ${m?.name}`);
  }
  for (const ms of (Array.isArray(item?.matchedSymbols) ? item.matchedSymbols : [])) {
    if (sym && norm(ms) === sym) reasons.push(`matched symbol ${sym}`);
  }
  for (const cid of (Array.isArray(item?.related_coin_ids) ? item.related_coin_ids : [])) {
    if (coinId && String(cid).toLowerCase() === coinId) reasons.push(`related coin ${coinId}`);
  }

  const tags: string[] = Array.isArray(item?.tags) ? item.tags.map((t: unknown) => String(t)) : [];
  if (sym && tags.some(t => norm(t) === sym)) reasons.push(`tag ${sym}`);
  if (mint && tags.some(t => t === mint)) reasons.push(`tag mint`);
  if (coinId && tags.some(t => t.toLowerCase() === coinId)) reasons.push(`tag ${coinId}`);

  const hay = stripHtml(`${item?.title || ""} ${item?.content || ""} ${item?.original_link || ""}`);
  if (mint && hay.includes(mint)) reasons.push("mint in content/link");
  if (rwaId && hay.toLowerCase().includes(rwaId)) reasons.push(`rwaId ${rwaId} in content`);
  // Same signals extractTickers uses: cashtag + known symbol as a whole word + asset name as a whole word.
  if (sym) {
    if (new RegExp(`\\$${sym}\\b`, "i").test(hay)) reasons.push(`cashtag $${sym} in title`);
    else if (new RegExp(`\\b${sym}\\b`).test(hay)) reasons.push(`symbol ${sym} in title`);
  }
  if (qName && qName.length >= 4 && new RegExp(`\\b${qName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(hay)) reasons.push(`name "${qName}" in title`);

  return { linked: reasons.length > 0, reasons };
}

export function isSolanaCurrencySymbol(sym: unknown): boolean {
  return KNOWN_SOLANA_CURRENCY_SYMBOLS.has(norm(sym));
}

export function annotateNews(item: any, q: NewsEntityQuery) {
  const m = matchNewsItem(item, q);
  const matched = Array.isArray(item?.matched_currencies) ? item.matched_currencies : [];
  const solanaLinked = matched.some((c: any) => isSolanaCurrencySymbol(c?.symbol));
  return { ...item, deskairyLink: { ...m, solanaLinked, matchedSymbols: matched.map((c: any) => c?.symbol).filter(Boolean) } };
}

// ---- Human category labels (never raw numbers in UI) ----
export const SOSO_CATEGORY_LABELS: Record<string, string> = {
  "1": "News", "2": "Research", "3": "Institutions", "4": "Insights / KOL",
  "5": "Update", "7": "Announcement", "13": "Crypto stocks",
};
export function categoryLabel(category: unknown, feedSource?: string): string {
  if (feedSource === "coingecko") return "CoinGecko News";
  const k = String(category ?? "").trim();
  return SOSO_CATEGORY_LABELS[k] || "News";
}

// ---- RWA (tokenized on Solana) symbol -> CoinGecko rwaId (verified against live /rwas/list) ----
export const RWA_SYMBOL_TO_ID: Record<string, string> = {
  SPCX: "spacex", AAPL: "apple", NVDA: "nvidia", TSLA: "tesla", MSFT: "microsoft",
  AMZN: "amazon", GOOGL: "alphabet-class-a", META: "meta-platforms", COIN: "coinbase",
  MSTR: "microstrategy", QQQ: "invesco-qqq-etf", SPY: "spdr-s-p-500-etf-trust",
  GLD: "spdr-gold-shares", XAU: "gold",
};
export const CRYPTO_SYMBOL_TO_COINID: Record<string, string> = {
  SOL: "solana", BTC: "bitcoin", ETH: "ethereum", USDC: "usd-coin", USDT: "tether",
  BONK: "bonk", WIF: "dogwifcoin", JUP: "jupiter-exchange-solana", PUMP: "pump-fun",
  PYTH: "pyth-network", JTO: "jito-governance-token", ORCA: "orca", RAY: "raydium", MSOL: "msol",
};
export function tickerAnalyzeHref(symbol: string): string {
  const s = norm(symbol);
  if (RWA_SYMBOL_TO_ID[s]) return `/tokenized/${RWA_SYMBOL_TO_ID[s]}`;
  if (CRYPTO_SYMBOL_TO_COINID[s]) return `/token/${CRYPTO_SYMBOL_TO_COINID[s]}`;
  return `/token/${s.toLowerCase()}`;
}
export function isRwaTicker(symbol: string): boolean { return !!RWA_SYMBOL_TO_ID[norm(symbol)]; }

/** Extract clickable tickers from a news item: matched_currencies + cashtags + ticker-like tags + known RWA/crypto symbols in title. */
export function extractTickers(item: any): string[] {
  const out: string[] = []; const seen = new Set<string>();
  const add = (raw: unknown) => {
    const s = norm(raw);
    if (!/^[A-Z0-9]{2,10}$/.test(s)) return;
    if (!seen.has(s)) { seen.add(s); out.push(s); }
  };
  for (const m of (Array.isArray(item?.matched_currencies) ? item.matched_currencies : [])) add(m?.symbol);
  for (const m of (Array.isArray(item?.matchedSymbols) ? item.matchedSymbols : [])) add(m);
  const knownTags = new Set([...Object.keys(RWA_SYMBOL_TO_ID), ...Object.keys(CRYPTO_SYMBOL_TO_COINID)]);
  const tags: string[] = Array.isArray(item?.tags) ? item.tags.map((t: unknown) => String(t)) : [];
  for (const t of tags) { const u = norm(t); if (knownTags.has(u)) add(u); }
  const title = stripHtml(`${item?.title || ""} ${item?.content || ""}`);
  for (const m of title.matchAll(/\$([A-Za-z]{2,10})\b/g)) add(m[1]);
  const known = new Set([...Object.keys(RWA_SYMBOL_TO_ID), ...Object.keys(CRYPTO_SYMBOL_TO_COINID)]);
  for (const k of known) { if (new RegExp(`\\b${k}\\b`).test(title)) add(k); }
  // related_coin_ids (CoinGecko news): reverse-map known coin ids
  const rev: Record<string, string> = {};
  for (const [sym, id] of Object.entries(CRYPTO_SYMBOL_TO_COINID)) rev[id] = sym;
  for (const cid of (Array.isArray(item?.related_coin_ids) ? item.related_coin_ids : [])) { if (rev[String(cid)]) add(rev[String(cid)]); }
  return out.slice(0, 8);
}
