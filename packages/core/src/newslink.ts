// Entity-linked news matching. Real fields only (SoSoValue matched_currencies + tags + exact mint/ids). No keyword regex. Honest unlinked.

export interface NewsEntityQuery { symbol?: string; coinId?: string; mint?: string; rwaId?: string; name?: string }

export const KNOWN_SOLANA_CURRENCY_SYMBOLS = new Set(["SOL", "MSOL", "JUP", "PUMP", "BONK", "WIF", "PYTH", "JTO", "ORCA", "RAY", "USDC"]);

function norm(s: unknown): string { return String(s ?? "").trim().toUpperCase(); }

export function matchNewsItem(item: any, q: NewsEntityQuery): { linked: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const sym = norm(q.symbol);
  const mint = (q.mint || "").trim();
  const coinId = (q.coinId || "").trim().toLowerCase();
  const rwaId = (q.rwaId || "").trim().toLowerCase();

  const matched = Array.isArray(item?.matched_currencies) ? item.matched_currencies : [];
  for (const m of matched) {
    const ms = norm(m?.symbol);
    if (sym && ms === sym) reasons.push(`matched_currencies symbol ${ms}`);
    if (coinId && norm(m?.name).toLowerCase() === coinId) reasons.push(`matched_currencies name ${m?.name}`);
  }

  const tags: string[] = Array.isArray(item?.tags) ? item.tags.map((t: unknown) => String(t)) : [];
  if (sym && tags.some(t => norm(t) === sym)) reasons.push(`tag ${sym}`);
  if (mint && tags.some(t => t === mint)) reasons.push(`tag mint`);
  if (coinId && tags.some(t => t.toLowerCase() === coinId)) reasons.push(`tag ${coinId}`);

  const hay = `${item?.title || ""} ${item?.content || ""} ${item?.original_link || ""}`;
  if (mint && hay.includes(mint)) reasons.push("mint in content/link");
  if (rwaId && hay.toLowerCase().includes(rwaId)) reasons.push(`rwaId ${rwaId} in content`);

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
