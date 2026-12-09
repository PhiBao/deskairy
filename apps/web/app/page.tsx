"use client";
import { useEffect, useState } from "react";
import { tickerAnalyzeHref, isRwaTicker } from "@workspace/core";

interface NewsItem {
  id?: string; title?: string; original_link?: string; source_link?: string; release_time?: number;
  categoryLabel?: string; feedSource?: string; source_name?: string; author?: string;
  tickers?: string[]; deskairyLink?: { linked?: boolean; solanaLinked?: boolean; reasons?: string[] };
}

export default function NewsHome() {
  const [list, setList] = useState<NewsItem[]>([]);
  const [note, setNote] = useState("");
  const [feeds, setFeeds] = useState<{ sosovalue?: number; coingecko?: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("feed");

  useEffect(() => { void load(kind, ""); }, [kind]);
  async function load(k: string, keyword: string) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ kind: k, page_size: "20", merged: "true" });
      if (keyword) { params.set("kind", "search"); params.set("keyword", keyword); }
      const r = await fetch(`/api/news?${params.toString()}`);
      const d = await r.json();
      setList(Array.isArray(d.list) ? d.list : []);
      setFeeds(d.feeds || null);
      setNote(d.note || (d.ok ? "" : `Source error: ${d.error || "unknown"}`));
    } catch (e) { setList([]); setNote(`Could not load news; not fabricated. ${e instanceof Error ? e.message : ""}`); }
    finally { setLoading(false); }
  }

  return (
    <section>
      <h1 className="h1">From Bitcoin to tokenized stocks — on Solana.</h1>
      <p className="sub">deskairy merges <strong>SoSoValue</strong> + <strong>CoinGecko News/Insights</strong> into one verified feed. Ticker chips open the analyze page (tokenized stocks/RWA link to their Solana tokenized page). Not investment advice. Not CoinGecko endorsement.</p>
      <form className="searchbar" onSubmit={(e) => { e.preventDefault(); void load(kind, q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Paste a Solana mint, ticker (SOL, AAPL, SPCX…), or filter news…" aria-label="Filter news / paste Solana token" />
        <button type="submit">Search news</button>
      </form>
      <div className="tabbar" role="tablist" aria-label="News feed">
        <button type="button" onClick={() => setKind("feed")} aria-pressed={kind === "feed"}>Feed</button>
        <button type="button" onClick={() => setKind("hot")} aria-pressed={kind === "hot"}>Hot</button>
        <button type="button" onClick={() => setKind("pick")} aria-pressed={kind === "pick"}>Editorial picks</button>
        {feeds ? <span className="badge">SoSoValue {feeds.sosovalue ?? 0} · CoinGecko {feeds.coingecko ?? 0}</span> : null}
      </div>

      <NewsToTokenSearch raw={q} />

      <div className="section-title">News homepage</div>
      {note && <div className="badge unknown">{note}</div>}
      <div className="news" style={{ marginTop: 10 }}>
        {loading && <div className="card loading">Loading live merged news…</div>}
        {!loading && list.length === 0 && <div className="card">No news in this view (not fabricated). Try Feed / Hot / Editorial, or a keyword.</div>}
        {!loading && list.map((n, i) => (
          <article className="news-item" key={`${n.feedSource || "x"}-${n.id || i}`}>
            <h3>{n.original_link ? <a href={n.original_link} target="_blank" rel="noreferrer noopener">{n.title}</a> : n.title}</h3>
            <div className="news-meta">
              {n.categoryLabel ? <span className="badge">{n.categoryLabel}</span> : null}
              {n.feedSource ? <span className="badge srcbadge">{n.feedSource}</span> : null}
              {n.source_name ? <span>{n.source_name}</span> : n.author ? <span>{n.author}</span> : null}
              {n.release_time ? <span>{new Date(Number(n.release_time)).toLocaleString()}</span> : null}
              {n.deskairyLink?.solanaLinked ? <span className="badge trust">Solana-linked</span> : null}
              {n.deskairyLink?.linked ? <span className="badge trust">entity-linked</span> : null}
              {n.source_link && n.feedSource === "SoSoValue" ? <a className="src" href={n.source_link} target="_blank" rel="noreferrer noopener">SoSoValue source</a> : null}
            </div>
            {Array.isArray(n.tickers) && n.tickers.length ? (
              <div className="ticker-row" aria-label="Analyze tickers">
                {n.tickers.map(sym => (
                  <a key={sym} className="ticker-chip" href={tickerAnalyzeHref(sym)}>{sym}{isRwaTicker(sym) ? <span className="rwa-tag">RWA</span> : null}</a>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </div>
      <p className="notadvice">Sources: SoSoValue + CoinGecko News/Insights, merged and labelled. Categories shown in words. Tickers from matched currencies/related ids/tags/cashtags — click to analyze (RWA tickers open the tokenized page with its Solana contract context). Recent ~7 days on SoSoValue; honest no-news; not fabricated; not advice; details handled with CoinGecko + Nansen.</p>
    </section>
  );
}

function NewsToTokenSearch({ raw }: { raw: string }) {
  const v = raw.trim();
  if (!v) return null;
  const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
  const ticker = /^[A-Za-z]{2,10}$/.test(v) ? v.toUpperCase() : null;
  const href = ticker ? tickerAnalyzeHref(ticker) : isMint ? `/token/${v}` : `/token/${encodeURIComponent(v)}`;
  return (
    <div className="card">
      <strong>Analyze {ticker || "this asset"} — details handled with CoinGecko + Nansen.</strong>{" "}
      <a href={href}>Open verified analyze page →</a>
      {isMint ? <> · <a href={`/memo/${v}`}>Verified memo (Near AI)</a> · <a href={`/wallet/${v}`}>Wallet</a></> : null}
      <div className="src">Read-only; not advice; not CoinGecko endorsement; every number sourced; own scoring labelled. RWA tickers (AAPL, SPCX, NVDA…) open the tokenized page.</div>
    </div>
  );
}
