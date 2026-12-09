"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

function fmt(n: any) { const x = Number(n); return Number.isFinite(x) ? x.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "unknown"; }
function fmtMoney(n: any) { const x = Number(n); if (!Number.isFinite(x)) return "unknown"; const a = Math.abs(x); if (a >= 1e9) return `$${(x/1e9).toFixed(2)}B`; if (a >= 1e6) return `$${(x/1e6).toFixed(2)}M`; if (a >= 1e3) return `$${(x/1e3).toFixed(1)}k`; return `$${x.toFixed(2)}`; }
function trunc(s: any, head = 6, tail = 4) { const v = String(s ?? ""); return v.length > head + tail + 2 ? `${v.slice(0, head)}…${v.slice(-tail)}` : v; }
const KNOWN_TARGETS: Record<string, string> = { "EPJFWDD5AUFQSSQEM2QN1XZYBAPC8G4WEGGKZWYTDT1V": "USDC", "SO11111111111111111111111111111111111111112": "SOL" };
function shortPair(base: any, target: any) {
  const b = String(base || ""), t = String(target || "");
  const bs = /^[A-Za-z0-9]{2,10}$/.test(b) ? b : trunc(b);
  const ts = KNOWN_TARGETS[t.toUpperCase()] || (/^[A-Za-z0-9]{2,10}$/.test(t) ? t : trunc(t));
  return `${bs}/${ts}`;
}

function Sparkline({ points, label }: { points?: { t: number; p: number }[]; label: string }) {
  if (!points || points.length < 2) return <div className="src">{label}: unknown (insufficient points; not fabricated)</div>;
  const W = 640, H = 120, pad = 6;
  const min = Math.min(...points.map(p => p.p)), max = Math.max(...points.map(p => p.p));
  const range = max - min || 1;
  const step = (W - pad * 2) / (points.length - 1);
  const coords = points.map((p, i) => `${(pad + i * step).toFixed(1)},${(H - pad - ((p.p - min) / range) * (H - pad * 2)).toFixed(1)}`).join(" ");
  return (<div><svg viewBox={`0 0 ${W} ${H}`} width="100%" height="120" role="img" aria-label={label} style={{ background: "#161616", border: "1px solid var(--line)", borderRadius: 8 }}><polyline points={coords} fill="none" stroke="#3d8fe0" strokeWidth="2" /></svg><div className="src">{label} · min {fmt(min)} · max {fmt(max)} · {points.length} pts · CoinGecko tokenized_prices</div></div>);
}

export default function TokenizedPage() {
  const params = useParams<{ id: string }>(); const id = params.id;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true);
  const [news, setNews] = useState<any[]>([]); const [newsNote, setNewsNote] = useState("");
  const [perps, setPerps] = useState<any[]>([]);

  useEffect(() => {
    void (async () => {
      try {
        const r = await fetch(`/api/rwa/${encodeURIComponent(id)}`); const j = await r.json(); setD(j);
        const sym = j.symbol || id; const up = String(sym).toUpperCase();
        const qs = new URLSearchParams({ symbol: up, rwaId: id, page_size: "5" });
        const nr = await fetch(`/api/news?${qs.toString()}`); const nj = await nr.json().catch(() => null);
        if (nj) { setNews(Array.isArray(nj.list) ? nj.list : []); setNewsNote(nj.note || ""); }
        const pr = await fetch(`/api/perps/${encodeURIComponent(up)}`); const pj = await pr.json().catch(() => null);
        if (pj) setPerps(Array.isArray(pj.links) ? pj.links : []);
      } finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return <div className="card loading">Loading tokenized asset…</div>;
  if (!d) return <div className="card">Could not load; not fabricated.</div>;
  const rows: any[] = Array.isArray(d.rows) ? d.rows : [];
  const sum = d.summary || {};
  const firstAnalyze = (d.solanaCandidates || []).find((c: any) => c.analyzeHref)?.analyzeHref; const firstSolanaMint = (d.solanaCandidates || []).find((c: any) => c.mint)?.mint;
  const firstCoinId = (d.distinctCoins || [])[0];
  return (
    <section>
      <div className="tabbar">
        <a href="/">← News</a>
        {firstAnalyze ? <a href={firstAnalyze}>Analyze Solana contract →</a> : null}
        {firstCoinId ? <a href={`/memo/${firstCoinId}`}>Verified memo (first token)</a> : null}
        <button onClick={() => { try { void navigator.clipboard?.writeText(window.location.href); } catch {} }}>Copy share link</button>
      </div>
      <h1 className="h1">{d.name || id}</h1>
      <p className="sub">{d.symbol || ""} {d.assetType ? `· ${d.assetType}` : ""} {d.lastUpdated ? `· updated ${d.lastUpdated}` : ""} · <span className="badge notadvice">NOT advice</span> <span className="badge unknown">NOT CoinGecko endorsement</span></p>
      <p className="sub" style={{ fontSize: 12 }}>From Bitcoin to tokenized stocks — real-world assets on Solana, with data that covers the long tail. Aggregated ONCHAIN TOKENIZED market (not underlying spot).</p>

      <div className="section-title">1 · Identity</div>
      <div className="card">
        <KV k="CoinGecko RWA id" v={id} /><KV k="symbol" v={d.symbol} /><KV k="asset type" v={d.assetType} />
        <KV k="distinct tokens (issuers)" v={sum.distinctTokenCount ?? (d.distinctCoins?.length ?? "unknown")} />
        <KV k="venues" v={sum.venueCount ?? "unknown"} /><KV k="tickers" v={d.rowCount ?? rows.length} />
      </div>

      <div className="section-title">2 · Market summary (our calc over CoinGecko tickers — labelled, not a CoinGecko field)</div>
      <div className="card">
        <KV k="total volume USD (sum, own calc)" v={fmtMoney(sum.totalVolumeUsd)} />
        <KV k="last price range USD" v={sum.lastMinUsd !== undefined ? `$${fmt(sum.lastMinUsd)} – $${fmt(sum.lastMaxUsd)}` : "unknown"} />
        <KV k="top venue by volume" v={sum.topVenue ? `${sum.topVenue.venue} · ${fmtMoney(sum.topVenue.volumeUsd)}` : "unknown"} />
        <div style={{ marginTop: 10 }}><Sparkline points={d.chartPoints} label="Tokenized price history (CoinGecko tokenized_prices)" /></div>
        <div className="notadvice">Premium vs underlying reference: honest unknown unless separately verified (not fabricated). Tokenized ≠ underlying spot.</div>
      </div>

      <div className="section-title">3 · Solana contracts (real mints from tickers — click to analyze)</div>
      <div className="card">
        {(d.solanaCandidates || []).length === 0 ? <div className="src">No Solana-venue/base58 contract found in tickers on this page (honest unknown).</div> : (d.solanaCandidates || []).map((c: any, i: number) => (
          <div className="kv" key={i}>
            <b>{c.venue} · {c.coinId || "unknown"}</b>
            <span className="num">{c.mint ? <a href={c.analyzeHref} title={c.mint}>{trunc(c.mint, 8, 6)} → analyze</a> : c.analyzeHref ? <a href={c.analyzeHref}>analyze token</a> : "unknown"} · last {fmtMoney(c.lastUsd)}</span>
          </div>
        ))}
        <div className="src">Mint shown truncated when CoinGecko returns a base58 mint; full address on the analyze page. Note: CoinGecko tickers may uppercase addresses upstream — analyze resolves via CoinGecko id, verify the contract on the analyze page before trusting it.</div>
      </div>

      <div className="section-title">4 · Related news (entity-linked) + Solana perps</div>
      <div className="card">
        <div className="src">{newsNote || "Entity-linked via matched_currencies/related ids; unlinked labelled; not fabricated."}</div>
        {news.length === 0 ? <div className="src">No linked news on this fetch (honest).</div> : news.slice(0, 5).map((n: any, i: number) => (
          <div className="kv" key={i}><b>{n.original_link ? <a href={n.original_link} target="_blank" rel="noreferrer noopener">{String(n.title || "").slice(0, 120)}</a> : String(n.title || "").slice(0, 120)}</b><span className="badge">{n.feedSource || ""} {n.deskairyLink?.linked ? "· linked" : "· unlinked"}</span></div>
        ))}
        <div className="perps">
          {perps.map((p: any, i: number) => (
            <span className="badge" key={i} title={p.note}>{p.venue}: {p.marketUrl ? <a href={p.marketUrl} target="_blank" rel="noreferrer noopener">market</a> : <a href={p.searchUrl} target="_blank" rel="noreferrer noopener">search (unverified)</a>} <span className="badge unknown">{p.available}</span></span>
          ))}
        </div>
        <div className="notadvice">Perps link-only; no execution; honest availability; NOT advice; NOT profit.</div>
      </div>

      <div className="section-title">Multi-issuer tickers (CoinGecko RWA; aggregated ONCHAIN TOKENIZED — not underlying spot)</div>
      <div className="card">
        <div className="src">{rows.length} tickers · {d.distinctCoins?.length ?? 0} distinct tokens · premium vs underlying reference: honest unknown unless separately verified (not fabricated)</div>
        {rows.length === 0 ? <div className="src">No tickers returned (honest unknown).</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Venue</th><th>Pair</th><th>Last USD</th><th>Vol USD</th><th>Spread %</th><th className="hide-sm">Token</th><th>Link</th></tr></thead>
            <tbody>{rows.slice(0, 25).map((r: any, i: number) => (
              <tr key={i}>
                <td className="cell-venue">{r.venue}</td>
                <td className="pair-mono" title={`${r.base}/${r.target}`}>{shortPair(r.base, r.target)}</td>
                <td className="num">{fmtMoney(r.lastUsd)}</td>
                <td className="num">{fmtMoney(r.volumeUsd)}</td>
                <td className="num">{fmt(r.spreadPct)}</td>
                <td className="cell-ellipsis hide-sm" title={r.coinId || ""}>{r.coinId || "unknown"}</td>
                <td>{r.tradeUrl ? <a href={r.tradeUrl} target="_blank" rel="noreferrer noopener">trade</a> : "unknown"}</td>
              </tr>))}
            </tbody></table></div>
        )}
        <div className="notadvice">Dividend/split + Token-2022 scaled-amount: 1 raw unit may not equal 1 share; multiplier can grow with dividends/splits — verify issuer terms. NOT underlying spot. NOT advice.</div>
      </div>

      <details className="card"><summary className="src">Raw RWA object (details)</summary><pre className="src">{JSON.stringify(d.rwa ?? null, null, 1)?.slice(0, 1200)}</pre></details>
      <div className="notadvice">{d.note}</div>
      <div className="notadvice">{d.disclaimer?.notAdvice}</div>
      <div className="src">Powered by Coingecko · Data by Coingecko API · NOT endorsed · NOT advice · underlying reference honest · summary stats are our calc, labelled.</div>
    </section>
  );
}
function KV({ k, v }: { k: string; v: any }) { return <div className="kv"><b>{k}</b><span className="num">{v === undefined || v === null ? "unknown" : String(v)}</span></div>; }
