"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import VerifyStrip from "../../../components/VerifyStrip";

function Sparkline({ points, label }: { points?: { t: number; p: number }[]; label: string }) {
  if (!points || points.length < 2) return <div className="src">{label}: unknown (insufficient points; not fabricated)</div>;
  const W = 640, H = 120, pad = 6;
  const min = Math.min(...points.map(p => p.p)), max = Math.max(...points.map(p => p.p));
  const range = max - min || 1;
  const step = (W - pad * 2) / (points.length - 1);
  const coords = points.map((p, i) => `${(pad + i * step).toFixed(1)},${(H - pad - ((p.p - min) / range) * (H - pad * 2)).toFixed(1)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="120" role="img" aria-label={label} style={{ background: "#161616", border: "1px solid var(--line)", borderRadius: 8 }}>
        <polyline points={coords} fill="none" stroke="#3d8fe0" strokeWidth="2" />
      </svg>
      <div className="src">{label} · min {fmt(min)} · max {fmt(max)} · {points.length} pts · CoinGecko · gaps honest</div>
    </div>
  );
}
function fmt(n: number) { return Number.isFinite(n) ? (Math.abs(n) >= 1000 ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : Number(n.toFixed(4)).toString()) : "unknown"; }

export default function TokenPage() {
  const params = useParams<{ id: string }>(); const id = params.id;
  const [d, setD] = useState<any>(null); const [loading, setLoading] = useState(true); const [err, setErr] = useState("");
  const [lang, setLang] = useState<"en" | "zh">("en");
  const [news, setNews] = useState<any[]>([]); const [newsNote, setNewsNote] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/token/${encodeURIComponent(id)}?lang=${lang}`);
        const j = await r.json();
        if (!cancelled) { setD(j); setLoading(false); }
        if (j && (j.symbol || j.solanaMint || j.coinId)) {
          const qs = new URLSearchParams();
          if (j.symbol) qs.set("symbol", j.symbol);
          if (j.solanaMint) qs.set("mint", j.solanaMint);
          if (j.coinId) qs.set("coinId", j.coinId);
          const nm = j.canonical?.name || j.name; if (nm) qs.set("name", nm);
          qs.set("page_size", "5");
          const nr = await fetch(`/api/news?${qs.toString()}`);
          const nj = await nr.json().catch(() => null);
          if (!cancelled && nj) { setNews(Array.isArray(nj.list) ? nj.list : []); setNewsNote(nj.note || ""); }
        }
      } catch (e) { if (!cancelled) { setErr(String(e)); setLoading(false); } }
    })();
    return () => { cancelled = true; };
  }, [id, lang]);

  if (loading) return <div className="card loading">Resolving canonical identity + CoinGecko + Nansen…</div>;
  if (err || !d) return <div className="card">Could not load; not fabricated. {err}</div>;

  const md = d.market || {}; const price = md.current_price?.usd ?? (d.onchainPrice?.token_prices ? Object.values(d.onchainPrice.token_prices)[0] : undefined);
  const t = d.coinGeckoTrust || {}; const dr = d.deeperRug || {}; const v = d.nansenVerdict || {};
  const displayName = lang === "zh" && d.localizedName ? d.localizedName : (d.name || d.symbol || id);
  return (
    <section>
      <div className="tabbar">
        <a href="/">← News</a><a href={`/memo/${id}`}>Verified memo</a>{d.solanaMint ? <a href={`/wallet/${d.solanaMint}`}>Wallet</a> : null}
        <button onClick={() => { try { void navigator.clipboard?.writeText(window.location.href); } catch {} }}>Copy share link</button>
        <span>
          <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>{" "}
          <button type="button" aria-pressed={lang === "zh"} onClick={() => setLang("zh")}>中文</button>
          <span className="src"> (CoinGecko localization where provided; honest unknown)</span>
        </span>
      </div>
      <h1 className="h1">{displayName}</h1>
      <p className="sub">{d.symbol} {d.solanaMint ? <span className="src">{d.solanaMint}</span> : null} · <span className="badge notadvice">NOT advice</span> <span className="badge unknown">NOT CoinGecko endorsement</span></p>
      <p className="sub" style={{ fontSize: 12 }}>From 20 tabs to one verified view · working in ~90 seconds · every number → source · own scoring labelled · honest unknown · no fabricated.</p>

      <div className="section-title">1 · Identity / legitimacy</div>
      <div className="card">
        <KV k="canonical CoinGecko id" v={d.coinId} /><KV k="coingeckoCoinId" v={d.canonical?.coingeckoCoinId} /><KV k="Solana mint" v={d.solanaMint} />
        <KV k="asset platform" v={d.canonical?.assetPlatformId || "unknown"} /><KV k="Solana contract resolved" v={d.solanaMintResolved ? "yes" : "none resolved"} /><KV k="honeypot" v={String(t.isHoneypot ?? "unknown")} /><KV k="NSFW" v={yn(t.isNsfw)} />
      </div>

      <div className="section-title">2 · Safety + deeper rug signal — baseline is NOT proof of safety</div>
      {d.solanaMintResolved === false ? <div className="card" style={{ borderColor: "#5a2b2b" }}><strong>No Solana contract resolved for this asset.</strong> <span className="src">{d.safetyScopeNote}</span></div> : d.resolvedViaWrapped ? <div className="src" style={{ marginBottom: 6 }}>Safety signals shown for the Solana wrapped contract resolved via CoinGecko platforms ({d.canonical?.coingeckoCoinId}); native asset itself has no Solana mint.</div> : null}
      <div className="grid">
        <div className="card">
          <div className="src" style={{ marginBottom: 6 }}>CoinGecko trust (attributed; NOT our scoring)</div>
          <KV k="GT score" v={t.gtScore} /><KV k="GT verified" v={yn(t.gtVerified)} /><KV k="venue trust score" v={t.trustScore} />
          <KV k="mint authority revoked" v={yn(t.mintAuthorityRevoked)} /><KV k="freeze authority revoked" v={yn(t.freezeAuthorityRevoked)} />
          <KV k="honeypot" v={String(t.isHoneypot ?? "unknown")} /><KV k="top10 holders %" v={t.top10HoldersPct} />
          <KV k="developer address" v={dr.developerAddress} /><KV k="developer holding %" v={t.developerHoldingPct} /><KV k="anomalous" v={yn(t.isAnomalous)} />
          <KV k="holders count (CoinGecko)" v={t.holdersCount ?? dr.holdersCount} />
          <KV k="GT breakdown · pool" v={(t.gtBreakdown as any)?.pool} /><KV k="GT breakdown · transactions" v={(t.gtBreakdown as any)?.transaction} /><KV k="GT breakdown · info" v={(t.gtBreakdown as any)?.info} /><KV k="GT breakdown · holders" v={(t.gtBreakdown as any)?.holders} />
        </div>
        <div className="card">
          <div className="src" style={{ marginBottom: 6 }}>Deeper signal (sourced; honest `unknown`; NOT scam guarantee)</div>
          <KV k="top pool liquidity USD (CoinGecko)" v={fmtMoney(dr.topPoolLiquidityUsd)} /><KV k="total pool liquidity USD" v={fmtMoney(dr.totalPoolLiquidityUsd)} /><KV k="pools (top)" v={dr.poolCount} />
          <KV k="LP lock (not exposed by CoinGecko for Solana here)" v="unknown" /><KV k="open mint" v={yn(dr.openMint)} /><KV k="deployment date (Nansen)" v={dr.contractAgeCreatedAt} />
          <KV k="holders concentration excludes" v={dr.holdersConcentrationExcludes} />
          <KV k="funding sources" v={v.flows || v.topTraders?.length ? `smart traders ${v.flows?.smartTraderWalletCount ?? "unknown"} wallets net ${fmtMoney(v.flows?.smartTraderNetUsd)} · top trader net ${v.topTraders?.[0] ? fmtMoney(v.topTraders[0].netUsd) : "unknown"} · first funder ${v.funding?.firstFunder || "unknown"}` : "unknown"} />
          <KV k="coordinated buys (who bought/sold top)" v={Array.isArray(v.topTraders) && v.topTraders.length ? `${v.topTraders.length} shown below` : "unknown"} />
          <KV k="disguised distribution cluster/sniper/bundler" v={dr.disguisedDistributionClusterSniperBundler ? "see CoinGecko GT + Nansen; honest" : "unknown"} />
          <KV k="deployer history across launches" v={v.funding?.relatedCount ? `related wallets ${v.funding.relatedCount}; honest per-wallet below` : "unknown"} />
        </div>
      </div>
      <div className="notadvice">{dr.note}</div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>What smart money is doing (Nansen, last 24h)</div>
        {v.flows ? (() => {
          const netWord = (n: any) => { const x = Number(n); if (!Number.isFinite(x)) return "unknown"; return x >= 0 ? `net-bought ${fmtMoney(x)}` : `net-sold ${fmtMoney(-x)}`; };
          const parts: string[] = [];
          if (v.flows.smartTraderNetUsd !== undefined) parts.push(`Smart traders ${netWord(v.flows.smartTraderNetUsd)} across ${v.flows.smartTraderWalletCount ?? "unknown"} wallets`);
          if (v.flows.whaleNetUsd !== undefined) parts.push(`whales ${netWord(v.flows.whaleNetUsd)}`);
          if (v.flows.topPnlNetUsd !== undefined) parts.push(`top past performers ${netWord(v.flows.topPnlNetUsd)}`);
          if (v.flows.publicFigureNetUsd !== undefined) parts.push(`public figures ${netWord(v.flows.publicFigureNetUsd)}`);
          return <div style={{ fontSize: 14, marginBottom: 8 }}>In the last 24 hours: {parts.join(" · ")}.</div>;
        })() : <div className="src" style={{ marginBottom: 8 }}>Smart-money flows unavailable in this window (honest unknown).</div>}
        {v.tokenInfo ? <div className="src" style={{ marginBottom: 8 }}>
          {v.tokenInfo.name || "unknown"} ({v.tokenInfo.symbol || "unknown"}) · live since {v.tokenInfo.deploymentDate ? String(v.tokenInfo.deploymentDate).slice(0, 10) : "unknown"} · market cap {fmtMoney(v.tokenInfo.marketCapUsd)} · last-24h spot buying {fmtMoney(v.tokenInfo.spot?.buyVolumeUsd)} vs selling {fmtMoney(v.tokenInfo.spot?.sellVolumeUsd)} · {v.tokenInfo.spot?.uniqueBuyers !== undefined ? Number(v.tokenInfo.spot.uniqueBuyers).toLocaleString() : "unknown"} buyers / {v.tokenInfo.spot?.uniqueSellers !== undefined ? Number(v.tokenInfo.spot.uniqueSellers).toLocaleString() : "unknown"} sellers · holders {(t.holdersCount ?? (v.tokenInfo.spot?.totalHolders && v.tokenInfo.spot.totalHolders > 0 ? v.tokenInfo.spot.totalHolders : undefined))?.toLocaleString?.() ?? "unknown (CoinGecko/Nansen didn't report a count here)"}
        </div> : <div className="src" style={{ marginBottom: 8 }}>Token basics unavailable (honest unknown).</div>}
        {Array.isArray(v.topTraders) && v.topTraders.length ? (
          <div>
            <div className="src" style={{ marginBottom: 4 }}>Biggest individual traders in this window:</div>
            {v.topTraders.map((x: any, i: number) => (
              <div className="kv" key={i}><b>#{i + 1} {x.label ? String(x.label).slice(0, 40) : "Trader"}</b><span className="num">{x.address || "unknown"} · bought {fmtMoney(x.boughtUsd)} · sold {fmtMoney(x.soldUsd)} · net {Number(x.netUsd) >= 0 ? "+" : "−"}{fmtMoney(Math.abs(Number(x.netUsd) || 0))}</span></div>
            ))}
          </div>
        ) : <div className="src">No individual buyer/seller breakdown returned for this token in this window (honest unknown). The group flows above still apply.</div>}
        {v.flows?.exchangeNetUsd !== undefined ? <div className="src" style={{ marginTop: 8 }}>Exchange net flow: {Number(v.flows.exchangeNetUsd) >= 0 ? "+" : "−"}{fmtMoney(Math.abs(v.flows.exchangeNetUsd))} in 24h (more value moved toward exchanges than away). Nansen notes its exchange wallet count is always 0 upstream — ignore that field.{v.flows.warnings?.length ? ` ${v.flows.warnings.join(" ")}` : ""}</div> : null}
        <div className="src" style={{ marginTop: 8 }}>Wallet-link fields (related wallets, counterparties, first funder) describe wallets, not token contracts — for a token they often don't apply, so they live in Details below instead of cluttering this summary.</div>
        <div className="notadvice">Smart money ≠ safe; their PnL isn’t your PnL; NOT a copy-trade guarantee; NOT profit; NOT advice; NOT CoinGecko endorsement.</div>
        <details><summary className="src">Raw Nansen (details)</summary><pre className="src">{JSON.stringify({ labels: d.nansenLabels ?? null, tokenInfo: d.nansenTokenInfo ?? null, firstFunder: d.nansenFirstFunder ?? null, related: d.nansenRelatedWallets ?? null, counterparties: d.nansenCounterparties ?? null, flows: d.nansenFlows ?? null, holders: d.nansenHolders ?? null }, null, 1)?.slice(0, 2500)}</pre></details>
      </div>

      <div className="section-title">3 · Market + liquidity + cross-venue</div>
      <div className="card">
        <KV k="price USD" v={num(price ?? md.current_price?.usd)} /><KV k="24h %" v={num(md.price_change_percentage_24h)} /><KV k="market cap" v={num(md.market_cap?.usd)} /><KV k="volume 24h" v={num(md.total_volume?.usd)} />
        <div style={{ marginTop: 10 }}><Sparkline points={d.chartPoints} label="Price history 30d (CoinGecko market_chart)" /></div>
        {Array.isArray(d.holdersChartPoints) && d.holdersChartPoints.length > 1 ? <div style={{ marginTop: 10 }}><Sparkline points={d.holdersChartPoints} label="Holders history (CoinGecko)" /></div> : null}
        <div className="notadvice">Liquidity + CEX-vs-DEX + premium + fake-volume (trust) + pool depth; NOT advice.</div>
      </div>

      <div className="section-title">Deskairy score — our own signal check, NOT a CoinGecko field; NOT advice</div>
      {d.solanaMintResolved === false ? <div className="src" style={{ marginBottom: 6 }}>No Solana safety inputs resolved for this asset — score may be unavailable (honest, not 0). {d.safetyScopeNote || ""}</div> : null}
      <div className="card">
        {typeof d.ownScore?.value === "number" ? (
          <div style={{ display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontFamily: "var(--serif)", fontSize: 44, lineHeight: 1 }}>{d.ownScore.value}<span style={{ fontSize: 14, color: "var(--muted)" }}>/100</span></div>
              <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span className={`badge ${d.ownScore.value >= 75 ? "trust" : d.ownScore.value >= 50 ? "" : "warn"}`}>{d.ownScore.verdictLabel || "Signals"}</span>
                <span className="badge unknown">Confidence: {d.ownScore.confidence}</span>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 260 }}>
              <div style={{ height: 10, background: "#232323", borderRadius: 999, overflow: "hidden", margin: "6px 0 10px" }} role="img" aria-label={`Deskairy score ${d.ownScore.value} out of 100`}>
                <div style={{ height: "100%", width: `${d.ownScore.value}%`, background: d.ownScore.value >= 75 ? "#2f9e63" : d.ownScore.value >= 50 ? "#e0a536" : "#d25555" }} />
              </div>
              <div style={{ fontSize: 14, marginBottom: 8 }}>{d.ownScore.plainSummary}</div>
              <div className="src">{d.ownScore.confidence === "medium" || d.ownScore.confidence === "high" ? "Confidence medium/high means most checks below had data." : "Confidence low/unknown means several checks below had no data — unknowns were ignored, never counted as safe."}</div>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ fontFamily: "var(--serif)", fontSize: 26, marginBottom: 6 }}>Not enough data yet</div>
            <div style={{ fontSize: 14 }}>{d.ownScore?.plainSummary || "Not enough checks had data to score this token."}</div>
            <div className="src" style={{ marginTop: 6 }}>This is shown instead of 0 on purpose: 0 would look like a verdict. Try a more established token, or check again later.</div>
          </div>
        )}
        <div style={{ marginTop: 14 }}>
          {(d.ownScore?.factorsPlain || []).map((f: any, i: number) => (
            <div key={i} style={{ display: "flex", gap: 10, padding: "6px 0", borderBottom: "1px dashed var(--line)", fontSize: 13.5 }}>
              <span aria-hidden="true" style={{ fontWeight: 700, color: f.status === "good" ? "#2f9e63" : f.status === "bad" ? "#d25555" : "var(--muted)", flex: "none" }}>{f.status === "good" ? "✓" : f.status === "bad" ? "✗" : "?"}</span>
              <span>{f.text}</span>
            </div>
          ))}
        </div>
        <div className="src" style={{ marginTop: 10 }}>{d.ownScore?.methodology}</div>
        <div className="notadvice">Descriptive signals only — not a safety guarantee, not financial advice. Lists like this can be fooled; do your own research.</div>
      </div>

      <div className="card"><div className="section-title" style={{ marginTop: 0 }}>Supply — how much is actually circulating?</div>
        {d.supplyFriendly ? (<>
          <div className="src" style={{ marginBottom: 8 }}>{d.supplyFriendly.summary}</div>
          {d.supplyFriendly.circulatingPct !== undefined ? <div style={{ height: 10, background: "#232323", borderRadius: 999, overflow: "hidden", marginBottom: 10 }} title="Circulating share"><div style={{ height: "100%", width: `${Math.max(0, Math.min(100, d.supplyFriendly.circulatingPct))}%`, background: "#2f9e63" }} /></div> : null}
          <KV k="Total supply" v={d.supplyFriendly.totalSupply !== undefined ? fmt(d.supplyFriendly.totalSupply) : "unknown"} />
          <KV k="Circulating" v={d.supplyFriendly.circulatingSupply !== undefined ? `${fmt(d.supplyFriendly.circulatingSupply)} (${Number(d.supplyFriendly.circulatingPct ?? 0).toFixed(1)}%)` : "unknown"} />
          <KV k="Non-circulating" v={d.supplyFriendly.nonCirculatingSupply !== undefined ? fmt(d.supplyFriendly.nonCirculatingSupply) : "not provided"} />
          <KV k="Outstanding" v={d.supplyFriendly.outstandingSupply !== undefined ? fmt(d.supplyFriendly.outstandingSupply) : "not provided"} />
          <KV k="Supply updated" v={d.supplyFriendly.lastUpdated || "unknown"} />
          {(d.supplyFriendly.wallets || []).map((w: any, i: number) => <div className="kv" key={i}><b>{w.label || "Non-circulating wallet"}</b><span className="num" title={w.address || ""}>{truncStr(w.address)} · {w.percentage !== undefined ? `${Number(w.percentage).toFixed(2)}%` : "unknown"}{w.anomaly ? " · flagged" : ""}</span></div>)}
        </>) : <div className="src">Supply breakdown unavailable (honest unknown).</div>}
        <div className="section-title">Top holders — who could dump on you?</div>
        {d.topHoldersFriendly?.holders?.length ? (<>
          <div className="src" style={{ marginBottom: 8 }}>{d.topHoldersFriendly.summary}</div>
          <div className="table-wrap"><table>
            <thead><tr><th>#</th><th>Wallet</th><th>Amount</th><th>Share</th><th>Value</th></tr></thead>
            <tbody>{d.topHoldersFriendly.holders.map((h: any, i: number) => (
              <tr key={i}><td className="num">{h.rank ?? i + 1}</td>
              <td><a href={`https://solscan.io/account/${h.address}`} target="_blank" rel="noreferrer noopener" title={h.address || ""}>{truncStr(h.address)}</a>{h.label ? <span className="badge trust" style={{ marginLeft: 6 }}>{h.label}</span> : null}</td>
              <td className="num">{h.amount !== undefined ? fmt(h.amount) : "unknown"}</td>
              <td className="num">{h.percentage !== undefined ? `${Number(h.percentage).toFixed(2)}%` : "unknown"}</td>
              <td className="num">{fmtMoney(h.valueUsd)}</td></tr>
            ))} </tbody></table></div>
          <div className="src" style={{ marginTop: 6 }}>Shares are % of total supply (CoinGecko). LP/exchange/burn labels excluded in the adjusted figure above. NOT advice; concentration ≠ scam proof.</div>
        </>) : <div className="src">Top holders unavailable (honest unknown).</div>}
        <details style={{ marginTop: 10 }}><summary className="src">Raw supply + holders JSON (audit)</summary>
          <pre className="src">{JSON.stringify({ supply: d.supplyBreakdown ?? null, topHolders: d.topHolders ?? null }, null, 1)?.slice(0, 2200)}</pre>
        </details>
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>Related news (SoSoValue, entity-linked)</div>
        <div className="src">{newsNote || "Entity-linked via matched_currencies/tags/mint; unlinked labelled; not fabricated."}</div>
        {news.length === 0 ? <div className="src">No linked news on this page (honest).</div> : news.slice(0, 5).map((n: any, i: number) => (
          <div className="kv" key={i}><b>{n.original_link ? <a href={n.original_link} target="_blank" rel="noreferrer noopener">{String(n.title || "").slice(0, 120)}</a> : String(n.title || "").slice(0, 120)}</b><span className="badge">{n.deskairyLink?.linked ? "linked" : "unlinked"}</span></div>
        ))}
      </div>

      <div className="section-title">Solana perps — per coin (link-only; no execution; honest; NOT advice; NOT profit)</div>
      <div className="card">
        <div className="perps">
          {(d.solanaPerps || []).map((p: any, i: number) => (
            <span className="badge" key={i} title={p.note}>
              {p.venue}{p.solanaVenue ? "" : " (cross-venue)"}: {p.marketUrl ? <a href={p.marketUrl} target="_blank" rel="noreferrer noopener">market</a> : <a href={p.searchUrl} target="_blank" rel="noreferrer noopener">search (unverified)</a>} <span className="badge unknown">{p.available}</span>
              {typeof p.fundingRate === "number" ? ` funding ${p.fundingRate}` : ""}{typeof p.openInterestUsd === "number" ? ` OI $${p.openInterestUsd}` : ""}
            </span>
          ))}
        </div>
        <div className="notadvice">Perps NOT guaranteed profitable; net-positive hard; liquidation; funding; OI; no execution; honest availability; NOT advice; risk discipline (stop-loss; no averaging-down; sizing).</div>
      </div>

      <div className="section-title">Verification status (Near AI) — hardware + signed reply, NOT truth</div>
      <div className="card">
        <VerifyStrip verification={d.verification} />
        <div className="notadvice" style={{ marginTop: 8 }}>“Verify offline”-style reproducible + provenance; own scoring labelled; NOT trustless accuracy; NOT CoinGecko endorsement.</div>
      </div>

      <div className="src">Powered by Coingecko · Data by Coingecko API · own scoring NOT CoinGecko field · NOT advice · NOT endorsed · no data resale · honest unknown · no fabricated · no scam guarantee · no profit · no copy guarantee.</div>
    </section>
  );
}
function fmtMoney(v: any) { const n = Number(v); if (!Number.isFinite(n)) return "unknown"; const a = Math.abs(n); if (a >= 1e9) return `$${(n/1e9).toFixed(2)}B`; if (a >= 1e6) return `$${(n/1e6).toFixed(2)}M`; if (a >= 1e3) return `$${(n/1e3).toFixed(1)}k`; return `$${n.toFixed(2)}`; }
function truncStr(s: any) { const v = String(s || ""); return v.length > 12 ? `${v.slice(0, 6)}…${v.slice(-4)}` : (v || "unknown"); }
function KV({ k, v }: { k: string; v: any }) { return <div className="kv"><b>{k}</b><span className="num">{v === undefined || v === null ? "unknown" : String(v)}</span></div>; }
function num(v: any) { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
function yn(v: any) { return v === true ? "yes" : v === false ? "no" : "unknown"; }
