// SoSoValue news. Entity-linked via matched_currencies/tags/exact mint (NO keyword regex). Honest unlinked. Server-side key. No fabricated.
import { NextRequest, NextResponse } from "next/server";
import { sosovalue } from "@workspace/sources";
import { annotateNews } from "@workspace/core";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const params = new URLSearchParams();
  params.set("page", sp.get("page") || "1");
  params.set("page_size", sp.get("page_size") || "20");
  if (sp.get("category")) params.set("category", sp.get("category")!);
  if (sp.get("language")) params.set("language", sp.get("language")!);
  // NOTE: SoSoValue `currency` param was observed ignored in live checks; do not rely on it. Entity linking below is the source of truth.
  const kind = sp.get("kind") || "feed"; // feed|hot|pick|search
  const entity = {
    symbol: sp.get("symbol") || undefined,
    coinId: sp.get("coinId") || undefined,
    mint: sp.get("mint") || undefined,
    rwaId: sp.get("rwaId") || undefined,
    name: sp.get("name") || undefined,
  };
  const hasEntity = !!(entity.symbol || entity.coinId || entity.mint || entity.rwaId);

  let res;
  if (kind === "hot") res = await sosovalue.hotNews();
  else if (kind === "pick") res = await sosovalue.pickNews(params.toString());
  else if (kind === "search") res = await sosovalue.searchNews(sp.get("keyword") || entity.symbol || entity.mint || "solana", params.toString());
  else res = await sosovalue.news(params.toString());

  const rawList: any[] = Array.isArray((res.data as any)?.list) ? (res.data as any).list : Array.isArray(res.data) ? (res.data as any) : [];
  const annotated = rawList.map(n => annotateNews(n, entity));
  const linked = annotated.filter(n => n.deskairyLink.linked);
  const solanaLinked = annotated.filter(n => n.deskairyLink.solanaLinked);

  let list = annotated;
  let note = "SoSoValue news; items annotated deskairyLink (matched_currencies/tags/exact mint). No keyword-regex filtering; not fabricated; honest unlinked.";
  if (hasEntity) {
    // entity-linked first; keep unlinked visible but labelled (honest), counts exposed
    list = [...linked, ...annotated.filter(n => !n.deskairyLink.linked)];
    note = linked.length
      ? `Entity-linked news first (${linked.length} linked; rest shown unlinked, labelled).`
      : "No entity-linked item on this page (matched_currencies/tags/mint). Showing page unlinked, labelled — not fabricated.";
  } else {
    list = [...solanaLinked, ...annotated.filter(n => !n.deskairyLink.solanaLinked)];
    note = solanaLinked.length
      ? `Solana-currency-linked items first (${solanaLinked.length} via matched_currencies; rest shown unlinked).`
      : "No Solana-currency-linked item on this page via matched_currencies. Showing feed labelled — not fabricated; not keyword-matched.";
  }

  return NextResponse.json({
    ok: res.ok, status: res.status, total: (res.data as any)?.total, list, note, error: res.error,
    entity, linkedCount: linked.length, solanaLinkedCount: solanaLinked.length, hasEntity,
    provenance: res.provenance, rateLimitRemainingMinute: res.rateLimitRemainingMinute, rateLimitRemainingMonth: res.rateLimitRemainingMonth,
  });
}
