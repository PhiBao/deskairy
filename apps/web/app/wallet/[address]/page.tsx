"use client";
import { useParams } from "next/navigation";
import PortfolioSection from "../../../components/PortfolioSection";

export default function WalletPage() {
  const params = useParams<{ address: string }>();
  const address = params.address;
  return (
    <section>
      <div className="tabbar"><a href="/">← News</a><a href="/portfolio">My portfolio</a></div>
      <h1 className="h1">Wallet</h1>
      <p className="sub">Solana wallet portfolio health + taste analysis. Read-only; NOT advice; NOT tax advice; NOT CoinGecko data resale.</p>
      <PortfolioSection address={address} />
    </section>
  );
}
