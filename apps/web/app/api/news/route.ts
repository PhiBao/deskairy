// SoSoValue news homepage + filter Solana token. Server-side. No key in client. No fabricated. Honest no-news.
import { NextRequest, NextResponse } from "next/server";
import { sosovalue } from "@workspace/sources";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const params = new URLSearchParams();
  params.set("page", sp.get("page") || "1");
  params.set("page_size", sp.get("page_size") || "20");
  if (sp.get("category")) params.set("category", sp.get("category")!);
  if (sp.get("language")) params.set("language", sp.get("language")!);
  if (sp.get("currency")) params.set("currency", sp.get("currency")!);
  if (sp.get("project")) params.set("project", sp.get("project")!);
  const currency = sp.get("currency") || undefined;
  const solanaOnly = sp.get("solanaOnly") !== "false";

  const kind = sp.get("kind") || "feed"; // feed|hot|pick|search
  let res;
  if (kind === "hot") res = await sosovalue.hotNews();
  else if (kind === "pick") res = await sosovalue.pickNews(params.toString());
  else if (kind === "search") res = await sosovalue.searchNews(sp.get("keyword") || currency || "solana", params.toString());
  else res = await sosovalue.news(params.toString());

  // default: also filter to Solana-relevant when requested; honest if nothing matches
  let list: any[] = Array.isArray((res.data as any)?.list) ? (res.data as any).list : Array.isArray(res.data) ? (res.data as any) : [];
  const originalTotal = (res.data as any)?.total;
  let note = "SoSoValue news; filtering is applied server-side where supported + honest client match; not fabricated.";
  if (solanaOnly && !currency) {
    const SOL = /\bsolana\b|\bsol\b|\bjupiter\b|\bjup\b|\bpump\.fun\b|\bpump\b|\bmsol\b|\busdc\b|\bspl\b|\braydium\b|\borca\b|\bmeteora\b|\bdrift\b|\bphoenix\b/i;
    const filtered = list.filter(n => SOL.test(`${n.title || ""} ${(n.original_link || "")}`));
    // keep original list but flag matches; don't hide unmatched unless strict
    list = filtered.length ? filtered : list; // honest: don't fabricate; fall back to feed
    note = filtered.length ? "Solana-filtered subset." : "No strict Solana match in this page; showing unfiltered feed.";
  }

  return NextResponse.json({ ok: res.ok, status: res.status, total: originalTotal, list, note, error: res.error, provenance: res.provenance, rateLimitRemainingMinute: res.rateLimitRemainingMinute, rateLimitRemainingMonth: res.rateLimitRemainingMonth });
}
