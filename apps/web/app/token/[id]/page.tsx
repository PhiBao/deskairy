"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function TokenPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true); const [err, setErr] = useState("");
  useEffect(() => { void (async () => { try { const r = await fetch(`/api/token/${encodeURIComponent(id)}`); setD(await r.json()); } catch (e) { setErr(String(e)); } finally { setLoading(false); } })(); }, [id]);

  if (loading) return <div className="card">Resolving canonical identity + CoinGecko + Nansen…</div>;
  if (err || !d) return <div className="card">Could not load; not fabricated. {err}</div>;

  const md = d.market || {}; const price = md.current_price?.usd ?? d.onchainPrice?.token_prices ? Object.values(d.onchainPrice.token_prices)[0] : undefined;
  return (
    <section>
      <div className="tabbar"><a href="/">← News</a><a href={`/memo/${id}`}>Verified memo</a>{d.solanaMint ? <a href={`/wallet/${d.solanaMint}`}>Wallet</a> : null}</div>
      <h1 className="h1">{d.name || d.symbol || id}</h1>
      <p className="sub">{d.symbol} {d.solanaMint ? <span className="src">{d.solanaMint}</span> : null}</p>

      <div className="grid">
        <div className="card">
          <div className="section-title">CoinGecko trust (attributed; NOT our scoring)</div>
          <KV k="GT score" v={d.coinGeckoTrust?.gtScore} /><KV k="GT verified" v={yn(d.coinGeckoTrust?.gtVerified)} />
          <KV k="Venue trust score" v={d.coinGeckoTrust?.trustScore} /><KV k="honeypot" v={String(d.coinGeckoTrust?.isHoneypot ?? "unknown")} />
          <KV k="mint authority revoked" v={yn(d.coinGeckoTrust?.mintAuthorityRevoked)} /><KV k="freeze authority revoked" v={yn(d.coinGeckoTrust?.freezeAuthorityRevoked)} />
          <KV k="top10 holders %" v={d.coinGeckoTrust?.top10HoldersPct} /><KV k="source" v="CoinGecko" />
        </div>
        <div className="card">
          <div className="section-title">Market</div>
          <KV k="price USD" v={num(price ?? md.current_price?.usd)} /><KV k="24h %" v={num(md.price_change_percentage_24h)} />
          <KV k="market cap" v={num(md.market_cap?.usd)} /><KV k="volume 24h" v={num(md.total_volume?.usd)} />
          <KV k="smart money count" v={d.smartMoneyCount} />
        </div>
      </div>

      <div className="card">
        <div className="section-title">Own score — NOT a CoinGecko field; NOT advice</div>
        <KV k="value (0-100, our calc)" v={d.ownScore?.value ?? "unknown"} /><KV k="confidence" v={d.ownScore?.confidence} />
        <div className="src">{d.ownScore?.methodology}</div>
        {(d.ownScore?.factors || []).map((f: string, i: number) => <div className="src" key={i}>{f}</div>)}
      </div>

      <div className="card">
        <div className="section-title">Solana perps — per coin (link-only; no execution; honest; not advice)</div>
        <div className="perps">
          {(d.solanaPerps || []).map((p: any, i: number) => (
            <span className="badge" key={i} title={p.note}>
              {p.venue}{p.solanaVenue ? "" : " (cross-venue)"}:{" "}
              {p.marketUrl ? <a href={p.marketUrl} target="_blank" rel="noreferrer noopener">market</a> : <a href={p.searchUrl} target="_blank" rel="noreferrer noopener">search</a>}
              {" "}<span className="badge unknown">{p.available}</span>
              {typeof p.fundingRate === "number" ? ` funding ${p.fundingRate}` : ""}{typeof p.openInterestUsd === "number" ? ` OI $${p.openInterestUsd}` : ""}
            </span>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="section-title">Verification (Near AI)</div>
        <KV k="attestation" v={d.verification?.attestationVerified} /><KV k="response signature" v={d.verification?.responseSignatureVerified} /><KV k="confidential" v={yn(d.verification?.confidential)} />
        <div className="src">{d.verification?.details?.note} <a href={d.verification?.verificationCenterUrl} target="_blank" rel="noreferrer noopener">Verification Center</a></div>
      </div>

      <div className="src">Powered by Coingecko · Data by Coingecko API · own scoring NOT CoinGecko field · NOT advice · NOT endorsed · honest unknown.</div>
    </section>
  );
}
function KV({ k, v }: { k: string; v: any }) { return <div className="kv"><b>{k}</b><span className="num">{v === undefined || v === null ? "unknown" : String(v)}</span></div>; }
function num(v: any) { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
function yn(v: any) { return v === true ? "yes" : v === false ? "no" : "unknown"; }
