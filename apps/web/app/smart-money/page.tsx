"use client";
import { useEffect, useState } from "react";
import { tickerAnalyzeHref, isRwaTicker } from "@workspace/core";

export default function SmartMoneyPage() {
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void (async () => { try { const r = await fetch(`/api/smart-money?chains=solana&per_page=15`); setD(await r.json()); } finally { setLoading(false); } })(); }, []);
  const list = Array.isArray(d?.data) ? d.data : [];
  return (
    <section>
      <h1 className="h1">Smart money (Solana)</h1>
      <p className="sub">Nansen curated Smart Money holdings. NOT advice; NOT copy-trade guarantee; NOT profit; NOT CoinGecko endorsement; honest label coverage. Smart money ≠ safe; their PnL isn’t your PnL.</p>
      {loading ? <div className="card loading">Loading…</div> : null}
      {!loading && list.length === 0 ? <div className="card">No data; not fabricated. {d?.error || ""}</div> : null}
      <div className="news">
        {list.map((x: any, i: number) => (
          <div className="news-item" key={i}>
            <strong>{x.token_symbol ? <a href={tickerAnalyzeHref(x.token_symbol)}>{x.token_symbol}</a> : x.token_address}</strong>{x.token_symbol && isRwaTicker(x.token_symbol) ? <span className="badge trust" style={{marginLeft:6}}>RWA</span> : null} <span className="src">{x.token_address}</span>
            <div className="news-meta"><span>value ${num(x.value_usd)}</span><span>24h {num(x.balance_24h_percent_change)}</span><span>holders {x.holders_count ?? "unknown"}</span><span>{x.chain}</span></div>
          </div>
        ))}
      </div>
      <div className="notadvice">Nansen; NOT advice; NOT copy guarantee; NOT profit; NOT endorsement; honest.</div>
    </section>
  );
}
function num(v: any) { const n = Number(v); return Number.isFinite(n) ? (Math.round(n * 100) / 100).toString() : "unknown"; }
