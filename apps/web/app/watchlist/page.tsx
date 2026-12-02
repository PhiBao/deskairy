"use client";
import { useEffect, useState } from "react";

const KEY = "deskairy.watchlist";
interface Item { id: string; kind: "token" | "wallet" | "tokenized"; note?: string; }

export default function WatchlistPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [input, setInput] = useState("");
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { setItems([]); } }, []);
  function persist(next: Item[]) { setItems(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ } }
  function add() { const v = input.trim(); if (!v) return; const kind: Item["kind"] = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v) ? "token" : "tokenized"; persist([...items, { id: v, kind }]); setInput(""); }
  function remove(id: string) { persist(items.filter(i => i.id !== id)); }

  return (
    <section>
      <h1 className="h1">Watchlist</h1>
      <p className="sub">Your own saved items (local browser storage; nothing sent anywhere; NOT CoinGecko data resale; NOT advice).</p>
      <div className="searchbar"><input value={input} onChange={e => setInput(e.target.value)} placeholder="Solana mint / tokenized id / wallet" aria-label="Add to watchlist" /><button onClick={add}>Add</button></div>
      <div className="news">
        {items.length === 0 ? <div className="card">Empty. Add a Solana token or wallet.</div> : null}
        {items.map((it, i) => (
          <div className="news-item" key={i}>
            <a href={it.kind === "wallet" ? `/wallet/${it.id}` : it.kind === "tokenized" ? `/tokenized/${encodeURIComponent(it.id)}` : `/token/${it.id}`}>{it.id}</a> <span className="badge">{it.kind}</span>
            <button onClick={() => remove(it.id)} aria-label={`Remove ${it.id}`} style={{ marginLeft: 8 }}>Remove</button>
          </div>
        ))}
      </div>
      <div className="notadvice">Local only; not advice; not resale.</div>
    </section>
  );
}
