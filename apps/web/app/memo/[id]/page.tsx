"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function MemoPage() {
  const params = useParams<{ id: string }>(); const id = params.id;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void (async () => { try { const r = await fetch(`/api/memo/${encodeURIComponent(id)}`); setD(await r.json()); } finally { setLoading(false); } })(); }, [id]);
  if (loading) return <div className="card">Resolving sourced evidence + confidential Near-AI synthesis…</div>;
  if (!d) return <div className="card">Could not load; not fabricated.</div>;
  return (
    <section>
      <div className="tabbar"><a href="/">← News</a><a href={`/token/${id}`}>Token</a></div>
      <h1 className="h1">Verified memo</h1>
      <p className="sub">Sourced · confidential (Near-AI TEE) · no invented numbers · own scoring labelled · <span className="badge notadvice">NOT advice</span> <span className="badge unknown">NOT CoinGecko endorsement</span></p>
      <div className="card"><div className="prose">{d.memoMarkdown}</div></div>
      <div className="card">
        <div className="section-title">Sources</div>
        {(d.evidenceSources || []).map((s: string, i: number) => <div className="src" key={i}>• {s}</div>)}
        {(d.evidenceSources || []).length === 0 ? <div className="src">No sourced evidence; NOT fabricated.</div> : null}
      </div>
      <div className="card">
        <div className="section-title">Verify panel — hardware + signed reply, NOT truth</div>
        <div className="kv"><b>attestation</b><span>{d.verification?.attestationVerified}</span></div>
        <div className="kv"><b>TLS bound</b><span>{d.verification?.tlsBound}</span></div>
        <div className="kv"><b>response signature</b><span>{d.verification?.responseSignatureVerified}</span></div>
        <div className="kv"><b>signer</b><span>{d.verification?.signer}</span></div>
        <div className="kv"><b>confidential</b><span>{String(d.verification?.confidential)}</span></div>
        <div className="notadvice">{d.verification?.details?.note}</div>
      </div>
      <div className="src">{d.attribution}</div>
      <div className="notadvice">{d.disclaimer?.notAdvice}</div>
    </section>
  );
}
