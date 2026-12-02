// CoinGecko proxy allowlist (read-only). No writes exist; still restrict. No key logic here.
export const ALLOW_PREFIXES = [
  "/ping", "/search", "/coins", "/simple", "/onchain", "/rwas", "/news", "/insights", "/derivatives", "/exchanges", "/categories",
];

export function allowed(path: string): boolean {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (p.includes("..")) return false;
  if (p.toLowerCase().includes("api_key") || p.toLowerCase().includes("apikey")) return false;
  return ALLOW_PREFIXES.some(pre => p === pre || p.startsWith(pre + "/") || p.startsWith(pre + "?"));
}
