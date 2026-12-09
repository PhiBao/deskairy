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


function renderInline(text: string) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((seg, i) => i % 2 === 1 ? <strong key={i}>{seg}</strong> : <span key={i}>{seg}</span>);
}
function MemoMarkdown({ text }: { text: string }) {
  const lines = String(text || "").split("\n");
  const out: any[] = []; let table: string[][] = []; let inCode = false; let codeBuf: string[] = [];
  const flushTable = () => {
    if (!table.length) return;
    const rows = table.filter(r => !r.every(c => /^:?-{2,}:?$/.test(c.trim())));
    if (rows.length) out.push(
      <div className="table-wrap" key={`t${out.length}`} style={{ margin: "8px 0" }}><table>
        <thead><tr>{rows[0].map((c, i) => <th key={i}>{renderInline(c.trim())}</th>)}</tr></thead>
        <tbody>{rows.slice(1).map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci}>{renderInline(c.trim())}</td>)}</tr>)}</tbody>
      </table></div>
    );
    table = [];
  };
  lines.forEach((line, i) => {
    const t = line.trim();
    if (t.startsWith("```")) { flushTable(); if (inCode) { out.push(<pre className="src" key={i}>{codeBuf.join("\n")}</pre>); codeBuf = []; inCode = false; } else inCode = true; return; }
    if (inCode) { codeBuf.push(line); return; }
    if (t.startsWith("|") && t.endsWith("|")) { table.push(t.slice(1, -1).split("|")); return; }
    flushTable();
    if (!t) return;
    if (t.startsWith("### ")) out.push(<div key={i} style={{ fontWeight: 700, marginTop: 14, marginBottom: 4 }}>{renderInline(t.slice(4))}</div>);
    else if (t.startsWith("## ")) out.push(<div key={i} style={{ fontFamily: "var(--serif)", fontSize: 19, marginTop: 18, marginBottom: 6 }}>{renderInline(t.slice(3))}</div>);
    else if (t.startsWith("# ")) out.push(<div key={i} style={{ fontFamily: "var(--serif)", fontSize: 22, marginTop: 6, marginBottom: 8 }}>{renderInline(t.slice(2))}</div>);
    else if (/^[-*]\s+/.test(t)) out.push(<div key={i} style={{ paddingLeft: 18, textIndent: -14, margin: "3px 0" }}>• {renderInline(t.replace(/^[-*]\s+/, ""))}</div>);
    else if (/^---+$/.test(t)) out.push(<hr key={i} style={{ border: 0, borderTop: "1px solid var(--line)", margin: "14px 0" }} />);
    else out.push(<p key={i} style={{ margin: "6px 0" }}>{renderInline(t)}</p>);
  });
  flushTable();
  if (inCode && codeBuf.length) out.push(<pre className="src" key="code-tail">{codeBuf.join("\n")}</pre>);
  if (!out.length) return <div className="src">No memo text returned (honest unknown).</div>;
  return <div className="prose">{out}</div>;
}

export default function MemoPage() {
  const params = useParams<{ id: string }>(); const id = params.id;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void (async () => { try { const r = await fetch(`/api/memo/${encodeURIComponent(id)}`); setD(await r.json()); } finally { setLoading(false); } })(); }, [id]);
  if (loading) return <div className="card loading">Resolving sourced evidence + confidential Near-AI synthesis…</div>;
  if (!d) return <div className="card">Could not load; not fabricated.</div>;
  return (
    <section>
      <div className="tabbar"><a href="/">← News</a><a href={`/token/${id}`}>Token</a></div>
      <h1 className="h1">Verified memo</h1>
      <p className="sub">Sourced · confidential (Near-AI TEE) · no invented numbers · own scoring labelled · <span className="badge notadvice">NOT advice</span> <span className="badge unknown">NOT CoinGecko endorsement</span></p>
      <div className="card"><MemoMarkdown text={d.memoMarkdown || ""} /></div>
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
