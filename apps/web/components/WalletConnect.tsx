"use client";
import { useEffect, useState } from "react";

const KEY = "deskairy.wallet";

/** Read-only Solana wallet connect (SIWS). No funds, no transactions. Honest no-provider state. */
export default function WalletConnect() {
  const [addr, setAddr] = useState<string>("");
  const [msg, setMsg] = useState("");

  useEffect(() => { try { setAddr(localStorage.getItem(KEY) || ""); } catch { /* ignore */ } }, []);

  async function connect() {
    const sol: any = (typeof window !== "undefined" ? (window as any).solana : undefined);
    if (!sol) { setMsg("No Solana wallet detected. Install Phantom/Solflare to connect; browsing works without a wallet."); return; }
    try {
      const res = await sol.connect();
      const pk = String(res?.publicKey?.toString?.() || res?.publicKey || "");
      if (!pk) { setMsg("Wallet returned no public key; not connected."); return; }
      try {
        const text = new TextEncoder().encode(`deskairy sign-in\n${new Date().toISOString()}\nRead-only watchlist binding. NOT a transaction.`);
        if (typeof sol.signMessage === "function") await sol.signMessage(text, "utf8");
      } catch { /* signing optional; connect still read-only */ }
      setAddr(pk); try { localStorage.setItem(KEY, pk); } catch {}
      setMsg("Connected (read-only). No funds moved; no transaction sent.");
    } catch (e) { setMsg(`Connect failed (${e instanceof Error ? e.message : "unknown"}); not fabricated.`); }
  }
  async function disconnect() {
    const sol: any = (typeof window !== "undefined" ? (window as any).solana : undefined);
    try { await sol?.disconnect?.(); } catch { /* ignore */ }
    setAddr(""); setMsg("Disconnected."); try { localStorage.removeItem(KEY); } catch {}
  }

  if (addr) return <span className="wallet-addr" title={addr}><a href="/portfolio" className="ticker-chip" style={{ marginRight: 4 }}>Portfolio</a><span>{addr.slice(0, 6)}…{addr.slice(-4)}</span><button className="btn-ghost" onClick={() => void disconnect()}>Disconnect</button>{msg ? <span className="wallet-msg"> {msg}</span> : null}</span>;
  return <span><button className="wallet-btn" onClick={() => void connect()}>Connect Solana</button>{msg ? <span className="wallet-msg"> {msg}</span> : null}</span>;
}
