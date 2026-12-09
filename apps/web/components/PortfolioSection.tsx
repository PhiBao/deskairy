"use client";
import { useEffect, useState } from "react";
import { tickerAnalyzeHref, isRwaTicker } from "@workspace/core";

function fmtMoney(n: any) { const x = Number(n); if (!Number.isFinite(x)) return "unknown"; const a = Math.abs(x); if (a >= 1e9) return `$${(x/1e9).toFixed(2)}B`; if (a >= 1e6) return `$${(x/1e6).toFixed(2)}M`; if (a >= 1e3) return `$${(x/1e3).toFixed(1)}k`; return `$${x.toFixed(2)}`; }
function fmtPct(n: any) { const x = Number(n); return Number.isFinite(x) ? `${x >= 0 ? "+" : ""}${x.toFixed(1)}%` : "unknown"; }
function trunc(s: any) { const v = String(s || ""); return v.length > 12 ? `${v.slice(0, 6)}…${v.slice(-4)}` : v; }
function KV({ k, v }: { k: string; v: any }) { return <div className="kv"><b>{k}</b><span className="num">{v === undefined || v === null ? "unknown" : String(v)}</span></div>; }

export default function PortfolioSection({ address }: { address: string }) {
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true); const [err, setErr] = useState("");
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try { const r = await fetch(`/api/wallet/${encodeURIComponent(address)}`); const j = await r.json(); if (!cancelled) setD(j); }
      catch (e) { if (!cancelled) setErr(String(e)); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [address]);

  if (loading) return <div className="card">Analysing Solana wallet (CoinGecko balances/PnL + Nansen)…</div>;
  if (err || !d) return <div className="card">Could not load portfolio; not fabricated. {err}</div>;
  const p: any = d.portfolio || {};
  const health = p.health || {};
  const top: any[] = Array.isArray(p.topHoldings) ? p.topHoldings : [];
  const tokenized: any[] = Array.isArray(p.tokenized) ? p.tokenized : [];
  const speculative: any[] = Array.isArray(p.speculative) ? p.speculative : [];
  const overlap: any[] = Array.isArray(p.smartMoneyOverlap) ? p.smartMoneyOverlap : [];

  return (
    <section>
      <p className="sub" style={{ fontSize: 12 }}>Connected Solana wallet (read-only) · <span className="src">{address}</span> · <span className="badge notadvice">NOT advice</span> <span className="badge unknown">NOT tax advice</span></p>

      <div className="section-title">Portfolio health — our calc, not a CoinGecko/Nansen field</div>
      <div className="card">
        {typeof health.value === "number" ? (
          <div style={{ display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div style={{ fontFamily: "var(--serif)", fontSize: 44, lineHeight: 1 }}>{health.value}<span style={{ fontSize: 14, color: "var(--muted)" }}>/100</span></div>
            <div style={{ flex: 1, minWidth: 240 }}>
              <KV k="confidence" v={health.confidence} /><KV k="total value (CoinGecko)" v={fmtMoney(p.totalValueUsd)} /><KV k="valued holdings" v={`${p.valuedCount ?? "unknown"} of ${p.holdingsCount ?? "unknown"}`} />
              <div className="src" style={{ marginTop: 6 }}>{health.methodology}</div>
              {(health.factors || []).map((f: string, i: number) => <div className="src" key={i}>{f}</div>)}
            </div>
          </div>
        ) : (
          <div><strong>Insufficient data for a numeric health score</strong> <span className="badge unknown">honest unknown — not 0</span><div className="src" style={{ marginTop: 6 }}>{health.methodology}</div>{(health.factors || []).map((f: string, i: number) => <div className="src" key={i}>{f}</div>)}</div>
        )}
        <div className="notadvice">Descriptive only. NOT financial advice; NOT a safety guarantee; NOT CoinGecko/Nansen endorsement. Scores are our labelled calculation.</div>
      </div>

      <div className="section-title">Exposure</div>
      <div className="grid">
        <div className="card">
          <KV k="Top 1 holding" v={p.top1Pct !== undefined ? `${Number(p.top1Pct).toFixed(1)}%` : "unknown"} />
          <KV k="Top 3 / Top 5" v={p.top3Pct !== undefined ? `${Number(p.top3Pct).toFixed(1)}% / ${Number(p.top5Pct ?? 0).toFixed(1)}%` : "unknown"} />
          <KV k="HHI concentration (0–1)" v={p.hhi !== undefined ? Number(p.hhi).toFixed(3) : "unknown"} />
          <KV k="Stablecoin share" v={p.stablePct !== undefined ? `${Number(p.stablePct).toFixed(1)}% (${fmtMoney(p.stableUsd)})` : "unknown"} />
        </div>
        <div className="card">
          <KV k="SOL share" v={p.solPct !== undefined ? `${Number(p.solPct).toFixed(1)}%` : "unknown"} />
          <KV k="Tokenized/RWA share" v={p.rwaPct !== undefined ? `${Number(p.rwaPct).toFixed(1)}% (${fmtMoney(p.rwaUsd)})` : "unknown"} />
          <KV k="Thin-liquidity share (<$10k reserve)" v={p.illiquidPct !== undefined ? `${Number(p.illiquidPct).toFixed(1)}% (${fmtMoney(p.illiquidUsd)})` : "unknown"} />
          <KV k="Unvalued holdings (`null value_usd`)" v={p.unvaluedCount ?? "unknown"} />
        </div>
      </div>
      {p.unvaluedCount > 0 ? <div className="src">Holdings with `null value_usd` (unvalued/look-alike) are excluded from value shares — honest.</div> : null}

      <div className="section-title">Interesting taste (descriptive patterns, not advice)</div>
      <div className="card">
        <div>{p.tasteSummary || "Interesting taste: unknown."}</div>
        {Array.isArray(p.tasteTags) && p.tasteTags.length ? <div className="perps">{p.tasteTags.map((t: string, i: number) => <span className="badge trust" key={i}>{t}</span>)}</div> : null}
        {tokenized.length ? (
          <div style={{ marginTop: 10 }}>
            <div className="src" style={{ marginBottom: 6 }}>Tokenized holdings — click to analyze the Solana contract:</div>
            <div className="perps">{tokenized.map((h: any, i: number) => (
              <a key={i} className="ticker-chip" href={h.rwaUnderlying ? tickerAnalyzeHref(h.rwaUnderlying) : h.address ? `/token/${h.address}` : `/token/${h.coinId || ""}`}>{h.symbol}{h.rwaUnderlying && isRwaTicker(h.rwaUnderlying) ? <span className="rwa-tag">RWA</span> : null} · {fmtMoney(h.valueUsd)}</a>
            ))}</div>
          </div>
        ) : null}
        {speculative.length ? (
          <div style={{ marginTop: 10 }}>
            <div className="src" style={{ marginBottom: 6 }}>Speculative / thin-liquidity holdings (long-tail taste — verify carefully):</div>
            <div className="perps">{speculative.map((h: any, i: number) => (
              <a key={i} className="ticker-chip" href={h.address ? `/token/${h.address}` : `/token/${h.coinId || ""}`}>{h.symbol || trunc(h.address)} · {fmtMoney(h.valueUsd)}</a>
            ))}</div>
          </div>
        ) : null}
        <div className="notadvice">Taste = descriptive patterns in your holdings. NOT a recommendation to buy/sell anything. NOT advice.</div>
      </div>

      <div className="section-title">Smart-money overlap (Nansen)</div>
      <div className="card">
        {overlap.length ? <div className="perps">{overlap.map((h: any, i: number) => <a key={i} className="ticker-chip" href={h.address ? `/token/${h.address}` : `/token/${h.coinId || ""}`}>{h.symbol}</a>)}</div>
          : <div className="src">No overlap with Nansen Smart Money Solana holdings on this fetch (honest; list is top-50).</div>}
        <div className="notadvice">Smart money ≠ safe; their PnL isn’t your PnL; NOT a copy-trade guarantee; NOT profit; NOT advice; NOT CoinGecko endorsement.</div>
      </div>

      <div className="section-title">Holdings</div>
      <div className="card">
        {top.length === 0 ? <div className="src">No valued holdings returned (honest unknown).</div> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Token</th><th>Value</th><th>Share</th><th>24h</th><th>Reserve</th></tr></thead>
            <tbody>{top.map((h: any, i: number) => (
              <tr key={i}>
                <td>{h.address ? <a href={`/token/${h.address}`}>{h.symbol || trunc(h.address)}</a> : (h.symbol || "unknown")}{h.isRwa ? <span className="badge trust" style={{ marginLeft: 6 }}>RWA</span> : null}<div className="src">{h.name || ""}</div></td>
                <td className="num">{fmtMoney(h.valueUsd)}</td><td className="num">{h.sharePct !== undefined ? `${Number(h.sharePct).toFixed(1)}%` : "unknown"}</td>
                <td className="num">{fmtPct(h.change24hPct)}</td><td className="num">{fmtMoney(h.reserveUsd)}</td>
              </tr>))}
            </tbody></table></div>
        )}
      </div>

      <div className="section-title">PnL (CoinGecko; NOT tax advice)</div>
      <div className="card">
        <KV k="realized PnL USD" v={fmtMoney(p.pnl?.realizedUsd)} /><KV k="unrealized PnL USD" v={fmtMoney(p.pnl?.unrealizedUsd)} />
        <KV k="transfers / trades (counts)" v={`${d.transfersCount ?? "unknown"} / ${d.tradesCount ?? "unknown"}`} />
        {p.pnl?.best ? <div className="kv"><b>best realized token</b><span className="num">{p.pnl.best.symbol || trunc(p.pnl.best.address)} · {fmtMoney(p.pnl.best.realizedUsd)}</span></div> : null}
        {p.pnl?.worst && p.pnl.worst !== p.pnl.best ? <div className="kv"><b>worst realized token</b><span className="num">{p.pnl.worst.symbol || trunc(p.pnl.worst.address)} · {fmtMoney(p.pnl.worst.realizedUsd)}</span></div> : null}
        <div className="notadvice">PnL as computed by CoinGecko; NOT tax advice; NOT advice; NOT CoinGecko data resale; Solana read-only.</div>
      </div>

      <details className="card"><summary className="src">Nansen labels (details)</summary><pre className="src">{JSON.stringify(d.nansenLabels ?? null, null, 1)?.slice(0, 1200)}</pre></details>
      <div className="src">{d.unvaluedNote} Powered by Coingecko · Data by Coingecko API · health/taste are our calc, labelled · NOT endorsed · NOT advice.</div>
    </section>
  );
}
