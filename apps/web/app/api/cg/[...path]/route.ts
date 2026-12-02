// Server-side CoinGecko proxy `/api/cg/<path>`. ALLOWLIST. Key server-side. No key in client. No key to Near. No secrets in logs. No webhooks. No raw resale to clients beyond our app usage.
import { NextRequest, NextResponse } from "next/server";
import { sanitizeUrl } from "@workspace/core";
import { allowed } from "@/lib/allowlist";

const BASE = process.env.COINGECKO_BASE_URL || "https://pro-api.coingecko.com/api/v3";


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
