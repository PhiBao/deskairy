"use client";
import { useEffect, useState } from "react";

const KEY = "deskairy.watchlist";
type Kind = "token" | "wallet" | "tokenized";
interface Item { id: string; kind: Kind; note?: string }

function encodeItems(items: Item[]): string {
  try { return btoa(unescape(encodeURIComponent(JSON.stringify(items)))); } catch { return ""; }
}
function decodeItems(s: string): Item[] | null {
  try { const v = JSON.parse(decodeURIComponent(escape(atob(s)))); return Array.isArray(v) ? v.filter(x => x && typeof x.id === "string") : null; } catch { return null; }
}
function hrefFor(it: Item): string {
  return it.kind === "wallet" ? `/wallet/${it.id}` : it.kind === "tokenized" ? `/tokenized/${encodeURIComponent(it.id)}` : `/token/${it.id}`;
}

export default function WatchlistPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [input, setInput] = useState("");
  const [kindChoice, setKindChoice] = useState<Kind>("token");
  const [shared, setShared] = useState<Item[] | null>(null);
  const [sharedMsg, setSharedMsg] = useState("");

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const enc = sp.get("items");
      if (enc) { const dec = decodeItems(enc); if (dec) { setShared(dec); return; } }
      setItems(JSON.parse(localStorage.getItem(KEY) || "[]"));
    } catch { setItems([]); }
  }, []);

  function persist(next: Item[]) { setItems(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ } }
  function add() {
    const v = input.trim(); if (!v) return;
    persist([...items, { id: v, kind: kindChoice }]); setInput("");
  }
  function remove(id: string, fromShared = false) {
    if (fromShared && shared) { setShared(shared.filter(i => i.id !== id)); return; }
    persist(items.filter(i => i.id !== id));
  }
  function saveShared() { if (!shared) return; persist([...items, ...shared.filter(s => !items.some(i => i.id === s.id && i.kind === s.kind))]); setShared(null); setSharedMsg("Saved shared watchlist to yours (local)."); }
  function copyShareLink(list: Item[]) {
    try { const url = `${window.location.origin}/watchlist?items=${encodeURIComponent(encodeItems(list))}`; void navigator.clipboard?.writeText(url); setSharedMsg("Share link copied."); }
    catch { setSharedMsg("Copy failed; link format: /watchlist?items=<encoded>"); }
  }

  const list = shared ?? items;
  return (
    <section>
      <h1 className="h1">Watchlist</h1>
      <p className="sub">Your own saved items (local browser storage; nothing sent anywhere; NOT CoinGecko data resale; NOT advice). Shareable via link — viewer copy is read-only until saved.</p>
      {sharedMsg ? <div className="badge unknown" style={{ marginBottom: 8 }}>{sharedMsg}</div> : null}
      {shared ? (
        <div className="card"><strong>Shared watchlist (read-only copy).</strong> <button onClick={saveShared}>Save to mine</button> <span className="src">Nothing was saved automatically.</span></div>
      ) : null}
      <div className="searchbar">
        <select value={kindChoice} onChange={e => setKindChoice(e.target.value as Kind)} aria-label="Watchlist item kind" style={{ padding: "10px", borderRadius: 10, border: "1px solid var(--line)" }}>
          <option value="token">Token (mint)</option>
          <option value="wallet">Wallet</option>
          <option value="tokenized">Tokenized (RWA id)</option>
        </select>
        <input value={input} onChange={e => setInput(e.target.value)} placeholder="Solana mint / tokenized id / wallet" aria-label="Add to watchlist" />
        <button onClick={add}>Add</button>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <button onClick={() => copyShareLink(list)}>Copy share link</button>
      </div>
      <div className="news">
        {list.length === 0 ? <div className="card">Empty. Add a Solana token or wallet.</div> : null}
        {list.map((it, i) => (
          <div className="news-item" key={i}>
            <a href={hrefFor(it)}>{it.id}</a> <span className="badge">{it.kind}</span>
            <button onClick={() => remove(it.id, !!shared)} aria-label={`Remove ${it.id}`} style={{ marginLeft: 8 }}>Remove</button>
          </div>
        ))}
      </div>
      <div className="notadvice">Local only (shared copy until “Save to mine”); not advice; not resale.</div>
    </section>
  );
}
