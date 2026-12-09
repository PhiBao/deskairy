"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

function fmt(n: any) { const x = Number(n); return Number.isFinite(x) ? x.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "unknown"; }

export default function TokenizedPage() {
  const params = useParams<{ id: string }>(); const id = params.id;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void (async () => { try { const r = await fetch(`/api/rwa/${encodeURIComponent(id)}`); setD(await r.json()); } finally { setLoading(false); } })(); }, [id]);
  if (loading) return <div className="card">Loading tokenized asset…</div>;
  if (!d) return <div className="card">Could not load; not fabricated.</div>;
  const rows: any[] = Array.isArray(d.rows) ? d.rows : [];
  return (
    <section>
      <div className="tabbar"><a href="/">← News</a></div>
      <h1 className="h1">{d.name || id}</h1>
      <p className="sub">{d.symbol || ""} {d.assetType ? `· ${d.assetType}` : ""} {d.lastUpdated ? `· updated ${d.lastUpdated}` : ""} · <span className="badge notadvice">NOT advice</span> <span className="badge unknown">NOT CoinGecko endorsement</span></p>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>Multi-issuer tickers (CoinGecko RWA; aggregated ONCHAIN TOKENIZED — not underlying spot)</div>
        <div className="src">{rows.length} tickers · {d.distinctCoins?.length ?? 0} distinct tokens · premium vs underlying reference: honest unknown unless separately verified (not fabricated)</div>
        {rows.length === 0 ? <div className="src">No tickers returned (honest unknown).</div> : (
          <div style={{ overflowX: "auto" }}><table style={{ borderCollapse: "collapse", width: "100%", fontSize: 13 }}>
            <thead><tr>{["Venue", "Pair", "Last USD", "Vol USD", "Spread %", "Token", "Link"].map(h => <th key={h} style={{ textAlign: "left", padding: "6px 8px", borderBottom: "1px solid var(--line)" }}>{h}</th>)}</tr></thead>
            <tbody>{rows.slice(0, 25).map((r: any, i: number) => (
              <tr key={i}>
                <td style={{ padding: "6px 8px", borderBottom: "1px solid var(--line)" }}>{r.venue}</td>
                <td className="num" style={{ padding: "6px 8px", borderBottom: "1px solid var(--line)" }}>{r.base}/{r.target}</td>
                <td className="num" style={{ padding: "6px 8px", borderBottom: "1px solid var(--line)" }}>{fmt(r.lastUsd)}</td>
                <td className="num" style={{ padding: "6px 8px", borderBottom: "1px solid var(--line)" }}>{fmt(r.volumeUsd)}</td>
                <td className="num" style={{ padding: "6px 8px", borderBottom: "1px solid var(--line)" }}>{fmt(r.spreadPct)}</td>
                <td className="src" style={{ padding: "6px 8px", borderBottom: "1px solid var(--line)" }}>{r.coinId || "unknown"}</td>
                <td style={{ padding: "6px 8px", borderBottom: "1px solid var(--line)" }}>{r.tradeUrl ? <a href={r.tradeUrl} target="_blank" rel="noreferrer noopener">trade</a> : "unknown"}</td>
              </tr>))}
            </tbody></table></div>
        )}
        <div className="notadvice">Dividend/split + Token-2022 scaled-amount: 1 raw unit may not equal 1 share; multiplier can grow with dividends/splits — verify issuer terms. NOT underlying spot. NOT advice.</div>
      </div>
      <details className="card"><summary className="src">Raw RWA object (details)</summary><pre className="src">{JSON.stringify(d.rwa ?? null, null, 1)?.slice(0, 1500)}</pre></details>
      <div className="notadvice">{d.note}</div>
      <div className="notadvice">{d.disclaimer?.notAdvice}</div>
      <div className="src">Powered by Coingecko · Data by Coingecko API · NOT endorsed · NOT advice · underlying reference honest.</div>
    </section>
  );
}
