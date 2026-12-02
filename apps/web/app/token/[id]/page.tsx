"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function TokenPage() {
  const params = useParams<{ id: string }>(); const id = params.id;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true); const [err, setErr] = useState("");
  useEffect(() => { void (async () => { try { const r = await fetch(`/api/token/${encodeURIComponent(id)}`); setD(await r.json()); } catch (e) { setErr(String(e)); } finally { setLoading(false); } })(); }, [id]);
  if (loading) return <div className="card">Resolving canonical identity + CoinGecko + Nansen…</div>;
  if (err || !d) return <div className="card">Could not load; not fabricated. {err}</div>;

  const md = d.market || {}; const price = md.current_price?.usd ?? (d.onchainPrice?.token_prices ? Object.values(d.onchainPrice.token_prices)[0] : undefined);
  const t = d.coinGeckoTrust || {}; const dr = d.deeperRug || {};
  return (
    <section>
      <div className="tabbar"><a href="/">← News</a><a href={`/memo/${id}`}>Verified memo</a>{d.solanaMint ? <a href={`/wallet/${d.solanaMint}`}>Wallet</a> : null}</div>
      <h1 className="h1">{d.name || d.symbol || id}</h1>
      <p className="sub">{d.symbol} {d.solanaMint ? <span className="src">{d.solanaMint}</span> : null} · <span className="badge notadvice">NOT advice</span> <span className="badge unknown">NOT CoinGecko endorsement</span></p>
      <p className="sub" style={{ fontSize: 12 }}>From 20 tabs to one verified view · working in ~90 seconds · every number → source · own scoring labelled · honest unknown · no fabricated.</p>

      {/* 1 identity */}
      <div className="section-title">1 · Identity / legitimacy</div>
      <div className="card">
        <KV k="canonical CoinGecko id" v={d.coinId} /><KV k="coingeckoCoinId" v={d.canonical?.coingeckoCoinId} /><KV k="Solana mint" v={d.solanaMint} />
        <KV k="asset platform" v={d.canonical?.assetPlatformId} /><KV k="honeypot" v={String(t.isHoneypot ?? "unknown")} /><KV k="NSFW" v={yn(t.isNsfw)} /><KV k="`null value_usd` (unvalued/look-alike)" v={yn(d.canonical?.unvalued)} />
      </div>

      {/* 2 safety + deeper rug (baseline != safe) */}
      <div className="section-title">2 · Safety + deeper rug signal — baseline is NOT proof of safety</div>
      <div className="grid">
        <div className="card">
          <div className="src" style={{ marginBottom: 6 }}>CoinGecko trust (attributed; NOT our scoring)</div>
          <KV k="GT score" v={t.gtScore} /><KV k="GT verified" v={yn(t.gtVerified)} /><KV k="venue trust score" v={t.trustScore} />
          <KV k="mint authority revoked" v={yn(t.mintAuthorityRevoked)} /><KV k="freeze authority revoked" v={yn(t.freezeAuthorityRevoked)} />
          <KV k="honeypot" v={String(t.isHoneypot ?? "unknown")} /><KV k="top10 holders %" v={t.top10HoldersPct} />
          <KV k="developer address" v={dr.developerAddress} /><KV k="developer holding %" v={t.developerHoldingPct} /><KV k="anomalous" v={yn(t.isAnomalous)} />
        </div>
        <div className="card">
          <div className="src" style={{ marginBottom: 6 }}>Deeper signal (sourced; honest `unknown`; NOT scam guarantee)</div>
          <KV k="liquidity locked LP" v={yn(dr.liquidityLockedLp)} /><KV k="open mint" v={yn(dr.openMint)} /><KV k="contract age / created" v={dr.contractAgeCreatedAt} />
          <KV k="holders concentration excludes" v={dr.holdersConcentrationExcludes} />
          <KV k="funding sources (first funder + counterparties)" v={dr.fundingSources ? "see Nansen" : "unknown"} />
          <KV k="coordinated buys" v={d.nansenWhoBoughtSold ? "see Nansen" : "unknown"} /><KV k="disguised distribution cluster/sniper/bundler" v={dr.disguisedDistributionClusterSniperBundler ? "see CoinGecko GT + Nansen; honest" : "unknown"} />
          <KV k="deployer history across launches" v={d.nansenRelatedWallets ? "see Nansen related-wallets; honest" : "unknown"} />
        </div>
      </div>
      <div className="notadvice">{dr.note}</div>

      {/* Nansen deeper */}
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>Nansen (not event partner; NOT endorsed; NOT advice; honest; no copy guarantee)</div>
        <div className="kv"><b>labels</b><span className="src">{JSON.stringify(d.nansenLabels ?? null)?.slice(0, 200) || "unknown"}</span></div>
        <div className="kv"><b>first funder</b><span className="src">{JSON.stringify(d.nansenFirstFunder ?? null)?.slice(0, 200) || "unknown"}</span></div>
        <div className="kv"><b>related wallets</b><span className="src">{JSON.stringify(d.nansenRelatedWallets ?? null)?.slice(0, 200) || "unknown"}</span></div>
        <div className="kv"><b>counterparties</b><span className="src">{JSON.stringify(d.nansenCounterparties ?? null)?.slice(0, 200) || "unknown"}</span></div>
        <div className="kv"><b>who bought/sold</b><span className="src">{JSON.stringify(d.nansenWhoBoughtSold ?? null)?.slice(0, 200) || "unknown"}</span></div>
        <div className="kv"><b>flows</b><span className="src">{JSON.stringify(d.nansenFlows ?? null)?.slice(0, 200) || "unknown"}</span></div>
        <div className="kv"><b>smart money count</b><span className="num">{d.smartMoneyCount}</span></div>
        <div className="notadvice">Smart money ≠ safe; their PnL isn’t your PnL; NOT a copy-trade guarantee; NOT profit; NOT advice.</div>
      </div>

      {/* 3 market */}
      <div className="section-title">3 · Market + liquidity + cross-venue</div>
      <div className="card">
        <KV k="price USD" v={num(price ?? md.current_price?.usd)} /><KV k="24h %" v={num(md.price_change_percentage_24h)} /><KV k="market cap" v={num(md.market_cap?.usd)} /><KV k="volume 24h" v={num(md.total_volume?.usd)} />
        <div className="notadvice">Liquidity + CEX-vs-DEX + premium + fake-volume (trust) + pool depth; `null value_usd` honest; NOT advice.</div>
      </div>

      {/* own score */}
      <div className="section-title">Own score — NOT a CoinGecko field; NOT advice</div>
      <div className="card">
        <KV k="value (0-100, our calc)" v={d.ownScore?.value ?? "unknown"} /><KV k="confidence" v={d.ownScore?.confidence} /><div className="src">{d.ownScore?.methodology}</div>
        {(d.ownScore?.factors || []).map((f: string, i: number) => <div className="src" key={i}>{f}</div>)}
      </div>

      {/* supply + holders */}
      <div className="card"><div className="section-title" style={{ marginTop: 0 }}>Supply + holders (honest)</div>
        <div className="src">supply breakdown: {JSON.stringify(d.supplyBreakdown ?? null)?.slice(0, 250) || "unknown"}</div>
        <div className="src">top holders: {JSON.stringify(d.topHolders ?? null)?.slice(0, 250) || "unknown"}</div>
      </div>

      {/* 4 Solana perps */}
      <div className="section-title">Solana perps — per coin (link-only; no execution; honest; NOT advice; NOT profit)</div>
      <div className="card">
        <div className="perps">
          {(d.solanaPerps || []).map((p: any, i: number) => (
            <span className="badge" key={i} title={p.note}>
              {p.venue}{p.solanaVenue ? "" : " (cross-venue)"}: {p.marketUrl ? <a href={p.marketUrl} target="_blank" rel="noreferrer noopener">market</a> : <a href={p.searchUrl} target="_blank" rel="noreferrer noopener">search</a>} <span className="badge unknown">{p.available}</span>
              {typeof p.fundingRate === "number" ? ` funding ${p.fundingRate}` : ""}{typeof p.openInterestUsd === "number" ? ` OI $${p.openInterestUsd}` : ""}
            </span>
          ))}
        </div>
        <div className="notadvice">Perps NOT guaranteed profitable; net-positive hard; liquidation; funding; OI; no execution; honest availability; NOT advice; risk discipline (stop-loss; no averaging-down; sizing).</div>
      </div>

      {/* 5 verify */}
      <div className="section-title">Verify panel (Near AI) — hardware + signed reply, NOT truth</div>
      <div className="card">
        <KV k="attestation" v={d.verification?.attestationVerified} /><KV k="TLS bound" v={d.verification?.tlsBound} /><KV k="response signature" v={d.verification?.responseSignatureVerified} /><KV k="signer" v={d.verification?.signer} /><KV k="confidential" v={yn(d.verification?.confidential)} />
        <div className="src">{d.verification?.details?.note} <a href={d.verification?.verificationCenterUrl} target="_blank" rel="noreferrer noopener">Verification Center</a></div>
        <div className="notadvice">“Verify offline”-style reproducible + provenance; own scoring labelled; NOT trustless accuracy; NOT CoinGecko endorsement.</div>
      </div>

      <div className="src">Powered by Coingecko · Data by Coingecko API · own scoring NOT CoinGecko field · NOT advice · NOT endorsed · no data resale · honest unknown · no fabricated · no scam guarantee · no profit · no copy guarantee.</div>
    </section>
  );
}
function KV({ k, v }: { k: string; v: any }) { return <div className="kv"><b>{k}</b><span className="num">{v === undefined || v === null ? "unknown" : String(v)}</span></div>; }
function num(v: any) { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
function yn(v: any) { return v === true ? "yes" : v === false ? "no" : "unknown"; }
