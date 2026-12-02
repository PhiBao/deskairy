"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function WalletPage() {
  const params = useParams<{ address: string }>(); const address = params.address;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void (async () => { try { const r = await fetch(`/api/wallet/${encodeURIComponent(address)}`); setD(await r.json()); } finally { setLoading(false); } })(); }, [address]);
  if (loading) return <div className="card">Loading CoinGecko + Nansen wallet…</div>;
  if (!d) return <div className="card">Could not load; not fabricated.</div>;
  const balances = Array.isArray(d.balances?.data) ? d.balances.data : Array.isArray(d.balances) ? d.balances : (d.balances?.balances || []);
  return (
    <section>
      <div className="tabbar"><a href="/">← News</a></div>
      <h1 className="h1">Wallet</h1><p className="sub src">{address}</p>
      <div className="card"><div className="section-title">CoinGecko holdings + PnL (Solana; read-only; NOT advice; NOT tax; `null value_usd` honest)</div>
        <div className="kv"><b>holdings</b><span className="num">{balances.length}</span></div>
        <div className="kv"><b>realized PnL USD</b><span className="num">{num(d.pnl?.realized_pnl_usd ?? d.pnl?.realized_pnl)}</span></div>
        <div className="kv"><b>unrealized PnL USD</b><span className="num">{num(d.pnl?.unrealized_pnl_usd ?? d.pnl?.unrealized_pnl)}</span></div>
        <div className="kv"><b>transfers</b><span className="num">{d.transfersCount ?? "unknown"}</span></div>
        <div className="kv"><b>trades</b><span className="num">{d.tradesCount ?? "unknown"}</span></div>
      </div>
      <div className="card"><div className="section-title">Nansen labels</div><pre className="src">{JSON.stringify(d.nansenLabels ?? null, null, 1)?.slice(0, 1200)}</pre></div>
      <div className="src">{d.unvaluedNote}</div><div className="notadvice">{d.disclaimer?.notAdvice} NOT tax advice. NOT CoinGecko data resale.</div>
    </section>
  );
}
function num(v: any) { const n = Number(v); return Number.isFinite(n) ? n : "unknown"; }
