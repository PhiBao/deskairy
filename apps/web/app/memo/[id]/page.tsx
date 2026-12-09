"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import VerifyStrip from "../../../components/VerifyStrip";

function exportMemo(d: any) {
  try {
    const body = `${String(d.memoMarkdown || "")}\n\n---\n${d.attribution || ""}\n${d.disclaimer?.notAdvice || ""}\nSources: ${((d.evidenceSources || []) as string[]).join("; ")}\n`; 
    const blob = new Blob([body], { type: "text/markdown" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "deskairy-memo.md"; a.click(); URL.revokeObjectURL(url);
  } catch {}
}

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
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={() => { try { void navigator.clipboard?.writeText(window.location.href); } catch {} }}>Copy share link</button>
        <button onClick={() => exportMemo(d)}>Export memo (.md)</button>
        {!d.llmOk && d.llmError ? <span className="badge warn">LLM error: {String(d.llmError).slice(0, 160)}</span> : null}
      </div>
      <div className="card">
        <div className="section-title">Verification status — hardware + signed reply, NOT truth</div>
        <VerifyStrip verification={d.verification} />
      </div>
      <div className="src">{d.attribution}</div>
      <div className="notadvice">{d.disclaimer?.notAdvice}</div>
    </section>
  );
}
