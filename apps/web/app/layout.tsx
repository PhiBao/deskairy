import "./globals.css";
import type { ReactNode } from "react";
import WalletConnect from "../components/WalletConnect";

export const metadata = {
  title: "deskairy",
  description: "deskairy — CoinGecko-core verified, source-linked, confidential Solana research. From Bitcoin to tokenized stocks on Solana. News homepage. Not investment advice. Not CoinGecko endorsement.",
};

const STRIP: { sym: string; href: string; rwa?: boolean }[] = [
  { sym: "SOL", href: "/token/solana" },
  { sym: "BTC", href: "/token/bitcoin" },
  { sym: "ETH", href: "/token/ethereum" },
  { sym: "AAPL", href: "/tokenized/apple", rwa: true },
  { sym: "SPCX", href: "/tokenized/spacex", rwa: true },
  { sym: "NVDA", href: "/tokenized/nvidia", rwa: true },
  { sym: "TSLA", href: "/tokenized/tesla", rwa: true },
  { sym: "QQQ", href: "/tokenized/invesco-qqq-etf", rwa: true },
  { sym: "GLD", href: "/tokenized/spdr-gold-shares", rwa: true },
  { sym: "USDC", href: "/token/usd-coin" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet" />
      </head>
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <a href="/" className="brand" aria-label="deskairy home">
              <span className="brand-mark"><img src="/icon.svg" alt="" width="20" height="20" /></span>
              <span>deskairy<span className="brand-sub" style={{ display: "block" }}>Verified Solana research</span></span>
            </a>
            <nav className="nav" aria-label="Primary">
              <a href="/">News</a>
              <a href="/smart-money">Smart money</a>
              <a href="/watchlist">Watchlist</a>
              <a href="/portfolio">Portfolio</a>
              <WalletConnect />
            </nav>
          </div>
          <div className="ticker-strip" aria-label="Quick analyze tickers">
            <div className="ticker-strip-inner">
              <span className="strip-label">Bitcoin → tokenized stocks on Solana</span>
              {STRIP.map(t => (
                <a key={t.sym} className="ticker-chip" href={t.href}>{t.sym}{t.rwa ? <span className="rwa-tag">RWA</span> : null}</a>
              ))}
            </div>
          </div>
        </header>
        <main className="main">{children}</main>
        <footer className="footer">
          <div className="footer-grid">
          <div>
          <div className="attr"><strong>Powered by Coingecko</strong> · Data by Coingecko API · attribution per CoinGecko guide · <strong>not endorsed</strong></div>
          <div className="disclaimer">
            Not investment advice. Not an offer or solicitation. Data is “as is”; no guarantee of accuracy, completeness, timeliness, or outcome.
            Any score/label shown is our own reproducible calculation, NOT a CoinGecko/Nansen/SoSoValue field. Verification checks hardware/signatures, NOT model correctness.
            No scam guarantee; no profit; no copy-trade guarantee. CoinGecko data is not resold. Not affiliated with or endorsed by CoinGecko. Nansen/SoSoValue/Near terms apply. Solana-perp links are link-only; no execution. Risk discipline: strict stop-loss; no averaging-down; sizing; NOT advice. CoinGecko localization (zh) shown on token pages where provided; honest unknown.
          </div>
          </div>
          <div>
            <div className="attr"><strong>Sources &amp; attribution</strong></div>
            <div className="footer-links">
              <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer noopener">CoinGecko API</a>
              <a href="https://docs.nansen.ai" target="_blank" rel="noreferrer noopener">Nansen API</a>
              <a href="https://m.sosovalue.com/developer/docs/guide" target="_blank" rel="noreferrer noopener">SoSoValue API</a>
              <a href="https://docs.near.ai/cloud/verification" target="_blank" rel="noreferrer noopener">Near AI verification</a>
              <a href="https://solana.com" target="_blank" rel="noreferrer noopener">Solana</a>
            </div>
            <div className="attr" style={{ marginTop: 14 }}><strong>deskairy</strong></div>
            <div className="footer-links">
              <a href="/">News</a><a href="/smart-money">Smart money</a><a href="/watchlist">Watchlist</a><a href="/portfolio">Portfolio</a>
            </div>
            <div className="src" style={{ marginTop: 10 }}>From Bitcoin to tokenized stocks — build on Solana with data that covers the long tail.</div>
          </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
