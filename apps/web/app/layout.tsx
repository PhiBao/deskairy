import "./globals.css";
import type { ReactNode } from "react";
import WalletConnect from "../components/WalletConnect";

export const metadata = {
  title: "deskairy",
  description: "deskairy — CoinGecko-core verified, source-linked, confidential Solana research. News homepage. Not investment advice. Not CoinGecko endorsement.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <a href="/" className="brand">deskairy</a>
          <nav className="nav">
            <a href="/">News</a>
            <a href="/smart-money">Smart money</a>
            <a href="/watchlist">Watchlist</a>
            <WalletConnect />
          </nav>
        </header>
        <main className="main">{children}</main>
        <footer className="footer">
          <div className="attr"><strong>Powered by Coingecko</strong> · Data by Coingecko API · attribution per CoinGecko guide · <strong>not endorsed</strong></div>
          <div className="disclaimer">
            Not investment advice. Not an offer or solicitation. Data is “as is”; no guarantee of accuracy, completeness, timeliness, or outcome.
            Any score/label shown is our own reproducible calculation, NOT a CoinGecko/Nansen/SoSoValue field. Verification checks hardware/signatures, NOT model correctness.
            No scam guarantee; no profit; no copy-trade guarantee. CoinGecko data is not resold. Not affiliated with or endorsed by CoinGecko. Nansen/SoSoValue/Near terms apply. Solana-perp links are link-only; no execution. Risk discipline: strict stop-loss; no averaging-down; sizing; NOT advice. CoinGecko localization (zh) shown on token pages where provided; honest unknown.
          </div>
        </footer>
      </body>
    </html>
  );
}
