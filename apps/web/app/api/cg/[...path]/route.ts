// Server-side CoinGecko proxy `/api/cg/<path>`. ALLOWLIST. Key server-side. No key in client. No key to Near. No secrets in logs. No webhooks. No raw resale to clients beyond our app usage.
import { NextRequest, NextResponse } from "next/server";
import { sanitizeUrl } from "@workspace/core";

const BASE = process.env.COINGECKO_BASE_URL || "https://pro-api.coingecko.com/api/v3";

// allowlist of safe read-only CoinGecko paths (prefix match). No writes exist in CoinGecko; still restrict.
const ALLOW_PREFIXES = [
  "/ping", "/search", "/coins", "/simple", "/onchain", "/rwas", "/news", "/insights", "/derivatives", "/exchanges", "/categories",
];

function allowed(path: string): boolean {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (p.includes("..")) return false;
  return ALLOW_PREFIXES.some(pre => p === pre || p.startsWith(pre + "/") || p.startsWith(pre + "?"));
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const sub = "/" + (path || []).join("/");
  if (!allowed(sub)) return NextResponse.json({ error: "path not allowlisted" }, { status: 403 });
  const url = `${BASE}${sub}${req.nextUrl.search}`;
  const key = process.env.COINGECKO_API_KEY || "";
  try {
    const r = await fetch(url, { headers: { ...(key ? { "x-cg-pro-api-key": key } : {}), accept: "application/json" } });
    const body = await r.text();
    return new NextResponse(body, { status: r.status, headers: { "content-type": r.headers.get("content-type") || "application/json", "x-safe-request": sanitizeUrl(url) } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e), request: sanitizeUrl(url) }, { status: 502 });
  }
}
