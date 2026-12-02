"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function TokenizedPage() {
  const params = useParams<{ id: string }>(); const id = params.id;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void (async () => { try { const r = await fetch(`/api/rwa/${encodeURIComponent(id)}`); setD(await r.json()); } finally { setLoading(false); } })(); }, [id]);
  if (loading) return <div className="card">Loading tokenized asset…</div>;
  if (!d) return <div className="card">Could not load; not fabricated.</div>;
  return (
    <section>
      <div className="tabbar"><a href="/">← News</a></div>
      <h1 className="h1">Tokenized asset</h1><p className="sub">{id}</p>
      <div className="card"><div className="section-title">CoinGecko RWA</div><pre className="src">{JSON.stringify(d.rwa ?? null, null, 1)?.slice(0, 1500)}</pre></div>
      <div className="notadvice">{d.note}</div>
      <div className="notadvice">{d.disclaimer?.notAdvice}</div>
      <div className="src">Powered by Coingecko · Data by Coingecko API · NOT endorsed · NOT advice · underlying reference honest.</div>
    </section>
  );
}
