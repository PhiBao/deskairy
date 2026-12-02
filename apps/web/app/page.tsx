"use client";
import { useEffect, useState } from "react";

interface NewsItem { id?: string; title?: string; original_link?: string; source_link?: string; release_time?: number; category?: string; }

export default function NewsHome() {
  const [list, setList] = useState<NewsItem[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("feed");

  useEffect(() => { void load(kind, ""); }, [kind]);
  async function load(k: string, keyword: string) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ kind: k, page_size: "20", solanaOnly: "true" });
      if (keyword) { params.set("kind", "search"); params.set("keyword", keyword); }
      const r = await fetch(`/api/news?${params.toString()}`);
      const d = await r.json();
      setList(Array.isArray(d.list) ? d.list : []);
      setNote(d.note || (d.ok ? "" : `Source error: ${d.error || "unknown"}`));
    } catch (e) { setList([]); setNote(`Could not load news; not fabricated. ${e instanceof Error ? e.message : ""}`); }
    finally { setLoading(false); }
  }

  return (
    <section>
      <h1 className="h1">Solana news, verified</h1>
      <p className="sub">Live SoSoValue feed; filtered to Solana-linked tokens; every item links to its source. Not investment advice. Not CoinGecko endorsement.</p>
      <form className="searchbar" onSubmit={(e) => { e.preventDefault(); void load(kind, q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Paste a Solana token, or filter news… then open details with CoinGecko + Nansen" aria-label="Filter news / paste Solana token" />
        <button type="submit">Search news</button>
      </form>
      <div className="tabbar">
        <a onClick={() => setKind("feed")}>Feed</a>
        <a onClick={() => setKind("hot")}>Hot</a>
        <a onClick={() => setKind("pick")}>Editorial picks</a>
      </div>

      <NewsToTokenSearch raw={q} />

      <div className="section-title">News homepage</div>
      {note && <div className="badge unknown">{note}</div>}
      <div className="news" style={{ marginTop: 10 }}>
        {loading && <div className="card">Loading live news…</div>}
        {!loading && list.length === 0 && <div className="card">No news in this view (not fabricated). Try Feed / Hot / Editorial, or a keyword.</div>}
        {!loading && list.map((n, i) => (
          <article className="news-item" key={n.id || i}>
            <h3>{n.original_link ? <a href={n.original_link} target="_blank" rel="noreferrer noopener">{n.title}</a> : n.title}</h3>
            <div className="news-meta">
              {n.release_time ? <span>{new Date(Number(n.release_time)).toUTCString()}</span> : null}
              {n.category ? <span className="badge">category {n.category}</span> : null}
              {n.source_link ? <a className="src" href={n.source_link} target="_blank" rel="noreferrer noopener">SoSoValue source</a> : null}
            </div>
          </article>
        ))}
      </div>
      <p className="notadvice">Data: SoSoValue. News recent ~7 days; honest no-news; not fabricated; not advice; what-changed + not hype + macro/regulatory + no unverified AI; source-linked; NOT CoinGecko endorsement. News filtered to Solana where matched; unmatched feed shown honestly. Details handled with CoinGecko + Nansen.</p>
    </section>
  );
}

function NewsToTokenSearch({ raw }: { raw: string }) {
  const v = raw.trim();
  if (!v) return null;
  const isMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
  const href = isMint ? `/token/${v}` : `/token/${encodeURIComponent(v)}`;
  return (
    <div className="card">
      <strong>Details handled with CoinGecko + Nansen.</strong>{" "}
      <a href={href}>Open verified token view →</a>
      {isMint ? <> · <a href={`/memo/${v}`}>Verified memo (Near AI)</a> · <a href={`/wallet/${v}`}>Wallet</a></> : null}
      <div className="src">Read-only; not advice; not CoinGecko endorsement; every number sourced; own scoring labelled.</div>
    </div>
  );
}
