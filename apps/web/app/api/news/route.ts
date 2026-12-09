// Multi-source news: SoSoValue (primary) + CoinGecko News + CoinGecko Insights. Entity-linked via matched_currencies/related ids/tags/mint (NO keyword regex). Human category labels. Server-side keys. No fabricated.
import { NextRequest, NextResponse } from "next/server";
import { sosovalue, coingecko } from "@workspace/sources";
import { annotateNews, categoryLabel, extractTickers, stripHtml, CRYPTO_SYMBOL_TO_COINID } from "@workspace/core";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const pageSize = Math.min(Number(sp.get("page_size") || 20), 50);
  const kind = sp.get("kind") || "feed";
  const entity = {
    symbol: sp.get("symbol") || undefined,
    coinId: sp.get("coinId") || undefined,
    mint: sp.get("mint") || undefined,
    rwaId: sp.get("rwaId") || undefined,
    name: sp.get("name") || undefined,
  };
  const hasEntity = !!(entity.symbol || entity.coinId || entity.mint || entity.rwaId);
  const cgCoinId = entity.coinId || (entity.symbol ? CRYPTO_SYMBOL_TO_COINID[entity.symbol.toUpperCase()] : undefined);
  const merged = sp.get("merged") !== "false"; // default merged (SoSoValue + CoinGecko)

  // --- SoSoValue (primary feed) ---
  const params = new URLSearchParams();
  params.set("page", sp.get("page") || "1");
  params.set("page_size", String(pageSize));
  if (sp.get("category")) params.set("category", sp.get("category")!);
  if (sp.get("language")) params.set("language", sp.get("language")!);
  let sosoRes: any;
  if (kind === "hot") sosoRes = await sosovalue.hotNews();
  else if (kind === "pick") sosoRes = await sosovalue.pickNews(params.toString());
  else if (kind === "search") sosoRes = await sosovalue.searchNews(sp.get("keyword") || entity.symbol || entity.mint || "solana", params.toString());
  else sosoRes = await sosovalue.news(params.toString());

  const sosoList: any[] = Array.isArray((sosoRes.data as any)?.list) ? (sosoRes.data as any).list : Array.isArray(sosoRes.data) ? (sosoRes.data as any) : [];
  const sosoItems = sosoList.map(n => {
    const clean = { ...n, title: stripHtml(n.title), content: n.content ? stripHtml(n.content) : n.content };
    const a: any = annotateNews(clean, entity);
    return { ...a, feedSource: "SoSoValue", categoryLabel: categoryLabel(n.category, "sosovalue"), tickers: extractTickers(a) };
  });

  // --- CoinGecko News + Insights (Analyst) ---
  let cgItems: any[] = []; const cgProv: any[] = [];
  if (merged) {
    const [cgNews, cgInsights] = await Promise.all([
      coingecko.news(`page=1&per_page=10${cgCoinId ? `&coin_id=${encodeURIComponent(cgCoinId)}` : ""}`),
      coingecko.insights(`page=1&per_page=5${cgCoinId ? `&coin_id=${encodeURIComponent(cgCoinId)}` : ""}`),
    ]);
    cgProv.push(...cgNews.provenance, ...cgInsights.provenance);
    const newsArr: any[] = Array.isArray(cgNews.data) ? (cgNews.data as any) : [];
    cgItems.push(...newsArr.map((n: any) => {
      const base = { id: n.url, title: stripHtml(n.title), original_link: n.url, source_link: n.url, release_time: Date.parse(n.posted_at || "") || undefined, author: n.author, source_name: n.source_name, related_coin_ids: n.related_coin_ids, matched_currencies: undefined, tags: [] };
      const a: any = annotateNews(base, entity);
      return { ...a, feedSource: "CoinGecko News", categoryLabel: "CoinGecko News", tickers: extractTickers(a) };
    }));
    const insArr: any[] = Array.isArray(cgInsights.data) ? (cgInsights.data as any) : [];
    cgItems.push(...insArr.map((n: any) => {
      const base = { id: `insight-${n.posted_at}-${(n.title || "").slice(0, 40)}`, title: stripHtml(n.title), content: n.description ? stripHtml(n.description) : n.description, original_link: "https://www.coingecko.com/en/insights", source_link: "https://www.coingecko.com/en/insights", release_time: Date.parse(n.posted_at || "") || undefined, related_coin_ids: n.related_coin_ids, matched_currencies: undefined, tags: [] };
      const a: any = annotateNews(base, entity);
      return { ...a, feedSource: "CoinGecko Insights", categoryLabel: "AI Insight", tickers: extractTickers(a) };
    }));
  }

  // merge + dedupe by original_link (keep SoSoValue first), then order
  const seen = new Set<string>();
  const mergedList: any[] = [];
  for (const it of [...sosoItems, ...cgItems]) {
    const key = String(it.original_link || it.title || it.id || "");
    if (seen.has(key)) continue; seen.add(key); mergedList.push(it);
  }
  const linked = mergedList.filter(n => n.deskairyLink?.linked);
  const solanaLinked = mergedList.filter(n => n.deskairyLink?.solanaLinked);
  let list = mergedList;
  let note = "Merged SoSoValue + CoinGecko News/Insights; each item labelled feedSource + human category; tickers extracted from matched_currencies/related ids/tags/cashtags; entity-linked first; not fabricated.";
  if (hasEntity) {
    list = [...linked, ...mergedList.filter(n => !n.deskairyLink?.linked)];
    note = linked.length ? `Entity-linked first (${linked.length} linked across sources; rest shown unlinked, labelled).` : "No entity-linked item on this page across sources. Showing labelled feed — not fabricated; not keyword-matched.";
  } else if (mergedList.length) {
    list = [...solanaLinked, ...mergedList.filter(n => !n.deskairyLink?.solanaLinked)];
    note = solanaLinked.length ? `Solana-linked first (${solanaLinked.length}); merged sources.` : "Merged feed; no Solana-currency-linked item via matched ids on this page. Labelling honest; not keyword-matched.";
  }

  return NextResponse.json({
    ok: sosoRes.ok, status: sosoRes.status, total: (sosoRes.data as any)?.total, list, note,
    error: sosoRes.error, entity, linkedCount: linked.length, solanaLinkedCount: solanaLinked.length, hasEntity,
    feeds: { sosovalue: sosoItems.length, coingecko: cgItems.length },
    provenance: [...(sosoRes.provenance || []), ...cgProv],
    rateLimitRemainingMinute: sosoRes.rateLimitRemainingMinute, rateLimitRemainingMonth: sosoRes.rateLimitRemainingMonth,
  });
}
