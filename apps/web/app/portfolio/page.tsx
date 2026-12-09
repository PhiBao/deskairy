"use client";
import { useEffect, useState } from "react";
import PortfolioSection from "../../components/PortfolioSection";

const KEY = "deskairy.wallet";

export default function PortfolioPage() {
  const [addr, setAddr] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => { try { setAddr(localStorage.getItem(KEY) || null); } catch { setAddr(null); } setChecked(true); }, []);

  if (!checked) return <div className="card loading">Checking connected wallet…</div>;
  if (!addr) return (
    <section>
      <h1 className="h1">Portfolio</h1>
      <p className="sub">Connect your Solana wallet (read-only, top-right) to see your portfolio health and taste analysis here. Browsing works without a wallet; nothing is sent anywhere until you connect, and connecting moves no funds.</p>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>What you’ll get</div>
        <div className="src">Health score (our calc, labelled) · concentration &amp; thin-liquidity exposure · stablecoin/SOL/tokenized shares · best/worst movers &amp; PnL · smart-money overlap (Nansen) · tokenized &amp; speculative holdings linked to analyze pages. NOT advice; NOT tax advice; NOT CoinGecko data resale.</div>
        <div className="notadvice">Use the “Connect Solana” button in the header. Read-only sign-in only — no transactions, no funds moved.</div>
      </div>
    </section>
  );
  return (
    <section>
      <h1 className="h1">Portfolio</h1>
      <p className="sub">Your connected Solana wallet, analysed. Read-only; NOT advice; NOT tax advice; NOT CoinGecko data resale.</p>
      <PortfolioSection address={addr} />
    </section>
  );
}
