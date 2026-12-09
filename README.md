# deskairy

**deskairy — CoinGecko-core verified, source-linked, confidential Solana research.** Paste a Solana token, wallet, tokenized asset, or narrative; get **one reproducible, source-linked, confidential intel package** — CoinGecko identity + trust + market + onchain + tokenized + your real exposure/PnL, fused with **Nansen** smart-money + labels + flows and **SoSoValue** news + narrative + ETF/RWA + macro + perp, synthesized by an LLM on **Near AI** inside a TEE with hardware-signed attestation + reproducible provenance. Every number traceable; **own scoring labelled; no fabrication; no investment advice; no data resale**. **News homepage filtered to Solana-linked tokens. Solana-perps link per coin.**

**Powered by Coingecko · Data by Coingecko API · NOT investment advice · NOT CoinGecko endorsement · NOT data resale.**

- **Live app:** https://deskairy.vercel.app (Vercel; server-side proxy; no key in client; keys in project env, never in repo).
- **Try it in 60 seconds:**
  1. `cp .env.example .env` then set `COINGECKO_API_KEY`, `SOSOVALUE_API_KEY`, `NANSEN_API_KEY`, `NEAR_AI_API_KEY` (server-side; **never commit real values**; never expose to client).
  2. `pnpm install && pnpm build && pnpm start` → open `http://localhost:3000`.
  3. On **News homepage**, read live SoSoValue news; **paste a Solana token** (e.g. `So11111111111111111111111111111111111111112`) → **verified token view**; open **Verified memo**; check **Verify panel**; open **Wallet**; open **Smart money**; **Solana-perps** chip per coin. 
- **Live:** https://deskairy.vercel.app · **Proof:** see [docs/spike-result.md](docs/spike-result.md) (read-only spike `pnpm spike` `PASS=true`); provenance per field; exact API calls; own scoring labelled NOT CoinGecko; verification **hardware + signed reply, NOT truth**; `pnpm test` (46 tests). No fabricated; no key in client; no resale.

---

## Product
- **What:** complete read-only **CoinGecko-core verified Solana research desk** + **news homepage** + **verified confidential memo** + **Solana-perps per coin**. 
- **Who:** specific **Solana active trader / researcher / treasury / analyst**; long-tail + tokenized; not just top-100; not "someone new to crypto" consumer app. 
- **Problem:** fragmented sources; scams/look-alikes; `null value_usd`; CEX-vs-DEX premium; fake volume; holder concentration; mint/freeze; tokenized multi-issuer + dividend/split + scaled-amount; self-reported PnL; noisy news; unverified AI; no Solana-perp context; privacy. 
- **Value:** one complete verified + sourced + **confidential** package; every number→call; own scoring labelled; not advice; not resale; attributed. 
- **Why now / key insight:** CoinGecko long-tail + tokenized + onchain + wallet + insights + `/rwas/*` + megafilter + history incl dead; Nansen Smart Money + Solana TGM; SoSoValue news + ETF/RWA + v3-perps + 10k/100RPM; Near-AI confidential TEE + verification; Solana perps mature + tokenized stocks on Solana. **Trust = provenance + confidentiality + no fabrication + own-labelled scoring, not "AI."** 

## User experience
- **Primary workflow:** News homepage / paste token / paste wallet / tokenized → canonical-resolve → **Token + Wallet + Tokenized + Smart-money + News + Perps + Verified memo + Verify panel.** read-only; no txn required. 
- **Activation:** verified intel card + sourced memo + proof. **Retention:** news homepage + watchlist + history. **Sharing:** shareable verified memo + attribution. **Memorable:** **Verify panel** + **news homepage** + **Solana-perps chip.** 

## Innovation
- **Genuinely novel + what enables it:** complete **verified + reproducible + CONFIDENTIAL + hardware-attested + sourced** multi-source synthesis + own-labelled scoring + **not advice + not resale + not endorsed** + news-filtered-to-token + per-coin Solana-perps + tokenized + smart-money + CoinGecko-core in one complete app. **Not "uses AI."** 
- **Not a thin wrapper:** multi-endpoint + own workflow + verification + complete screens + proof. 

## Hackathon relevance (Long Tail; Superteam + CoinGecko; Solana)
- **Track:** **Analytics, Data & Media.** **Partner prize:** **CoinGecko-only + deep; no forced extra; no event-partner extra; NOT endorsement.** 
- **Rules honored (event + AGENTS §23):** CoinGecko API data **core**; **Solana** (onchain `solana` + canonical + tokenized + wallet; no txn required; no gambling); **clean build from 2026-12-01; one project one track; not template/launchpad/simple/thin/kit-reskin; working build; not slides.** 
- **Freshness:** existing project only w/ clearly separate new feature + README; **here: clean new build.** 
- **Judging (event):** Usefulness; CoinGecko-data-at-work; Execution; Solana; Design + 3-min story; originality + accurate + shareable. See below. 
- **Sponsor integration map (CoinGecko CORE; NOT endorsed):** 
  - `apps/web/app/api/token/[id]/route.ts` — `/search`, `/onchain/.../info`, `/onchain/simple/...token_price`, `/coins/{id}`, `/onchain/.../pools`,`top_traders`,`/derivatives`; canonical + `gt_score`+`gt_verified`+`trust_score`+security + own scoring + perps. 
  - `packages/sources/src/coingecko.ts` — full CoinGecko client (canonical; market; `market_chart(+range)`; `/onchain/*` incl `solana` + pools/megafilter/OHLCV-incl-dead/`/trades`/`top_holders`/`top_traders`; **wallet `balances`+`transfers`+`pnl`+`trades` incl Solana (Analyst+)**; **`/rwas/*` tokenized multi-issuer + reference + `rwa_id` + `/rwas/{id}/tickers` + issuers + `market_chart`**; `/news`+`/insights`+`related_coin_ids`; `/coins/categories`; `supply_breakdown`; `/derivatives(+underlyings)`). 
  - `apps/web/app/api/cg/[...path]/route.ts` + `apps/web/lib/allowlist.ts` — **server-side proxy; allowlist; key server-side; no key in client; no key to Near; no webhooks; no secrets in logs.** 
  - `apps/web/app/api/memo/[id]/route.ts` — CoinGecko evidence → **Near-AI confidential synthesis** + **verification** + **Powered by Coingecko** + not advice + not resale. 
  - `apps/web/app/api/wallet`, `.../rwa`, `.../smart-money` (Nansen + CoinGecko cross-check), `.../perps` (CoinGecko derivatives + Solana venues). 
- **Nansen** (not event partner; NOT endorsed; no forced): `packages/sources/src/nansen.ts` — `apikey`; POST; **smart-money + profiler + TGM + perp + jup-dca + funds + labels; Solana**; not advice; not copy. **SoSoValue** (not event partner): `packages/sources/src/sosovalue.ts` — news homepage + filter Solana + ETF/RWA + macro + v3 perps; `x-soso-api-key`; **Free 10k/100RPM; no key in client.** **Near-AI** (not event partner): `packages/sources/src/near.ts` + `packages/verify/src/index.ts` — confidential TEE; OpenAI-compatible; **verification; NOT trustless accuracy; no key sent.** **Solana-perps:** `packages/sources/src/solana-perps.ts`. 
- **Judging-criteria mapping:** Usefulness (real Solana user; complete); CoinGecko-at-work (deep multi-endpoint; core); Execution (build + live routes + `pnpm test` + proof + README; no fabricated; key server-side); Solana (onchain `solana` + canonical + tokenized + wallet + perps; no txn); Design+demo (3-min; intentional evidence-first; `docs/diagrams`; **not clean-modern-dashboard**); originality + accurate + shareable; **own scoring NOT CoinGecko; verification≠truth; honest.** 

## Provenance (AGENTS §12)
- **Built during hackathon (clean from 2026-12-01):** all `apps/`, `packages/`, `docs/`, README. **Reused:** libraries (Next/React/TS/pnpm/Vitest; CoinGecko public API; **CoinGecko MCP/Agent Skill referenced not required**; **Long Tail Builder Kit reference builds studied NOT reskinned**; kit auth/proxy pattern learned). **No prior project-specific code; no fabricated.** 
- **AI tools used:** developed with an AI coding agent; spec/steering/planning in `~/common/discovery/long-tail/` (AGENTS/FOUNDER + `build/`); **Near-AI used in-product** for confidential verified synthesis; **no CoinGecko data resale; no endorsement claims.** 

## Architecture
- **Diagrams (answer real questions; not decoration):**

![deskairy architecture — sources → server proxy → fusion → confidential synthesis → verify; keys server-side; read-only; verification ≠ truth](docs/diagrams/architecture.png)

![deskairy trust — every number → source; verification checks hardware + signed reply, NOT truth; own scoring not a CoinGecko field; not advice; not endorsed; no resale; Powered by Coingecko](docs/diagrams/trust-provenance.png)

(Standalone SVG versions: [`docs/diagrams/architecture.svg`](docs/diagrams/architecture.svg), [`docs/diagrams/trust-provenance.svg`](docs/diagrams/trust-provenance.svg); interactive HTML: [`docs/diagrams/architecture.html`](docs/diagrams/architecture.html), [`docs/diagrams/trust-provenance.html`](docs/diagrams/trust-provenance.html); made with `diagram-design`.)

- **See `docs/diagrams/`.** **Backend needed** (keys + orchestration + rate-limit + verification + own scoring + optional persistence; not sophistication). **TS/Node + pnpm + React + Next.js (app router) + serverless/edge; server proxy `/api/*` allowlist; no key in client; no key to Near; no DB core.** 
- `apps/web` Next app + `app/api/*`; `apps/web/lib/allowlist`; `packages/core` canonical+own scoring+provenance+types+disclaimer; `packages/sources` coingecko/sosovalue/nansen/near/solana-perps; `packages/verify` Near verification + secret hygiene. **Data flow** in diagrams. 

## Running
- **Prereq:** Node 20+, pnpm. 
- `cp .env.example .env`; set keys server-side (`COINGECKO_API_KEY`,`SOSOVALUE_API_KEY`,`NANSEN_API_KEY`,`NEAR_AI_API_KEY`; optional `*_BASE_URL`,`NEAR_AI_MODEL`). **Never commit `.env`; no key in client; no key printed.** 
- **Dev:** `pnpm install && pnpm dev`. **Build:** `pnpm build`. **Prod:** `pnpm build && pnpm start`. **Typecheck:** `pnpm typecheck`. **Test:** `pnpm test`. **Spike:** `pnpm spike`. 
- **Deploy:** live at https://deskairy.vercel.app (Vercel project `deskairy`, rootDirectory `apps/web`); redeploy `vercel --prod` from repo root after setting production env vars (`COINGECKO_API_KEY`,`SOSOVALUE_API_KEY`,`NANSEN_API_KEY`,`NEAR_AI_API_KEY`). Local: `pnpm build && pnpm start`. **No key in client.**

## Demo
- **3-min story + mandatory ≤3-min public demo video (event) — NOT recorded; founder Gate-3 decision.** 
- **Try first:** news homepage → paste SOL wrapped `So11111111111111111111111111111111111111112` → verified token → memo → verify panel → wallet → smart-money → perps. 

## Verification (what's real / live / onchain / verifiable / mocked / simulated)
- **Real + live + externally verifiable:** live CoinGecko/Nansen/SoSoValue/Near calls; **Solana onchain data;** provenance; reproducible; **`pnpm spike` PASS;** **`pnpm test`.** 
- **Own calc:** own scoring + premium labelled NOT CoinGecko/Nansen/SoSoValue; NOT advice. 
- **Near verification = hardware + signed reply + NOT truth; `unknown` honest; NOT trustless accuracy.** 
- **NOT mocked core.** **Labeled demo fixtures only around slow third-party calls; core runs for real.** **No fabricated; no simulated profit; no onchain txn; read-only.** **NOT CoinGecko endorsement; NOT data resale.** 

## Security + reliability (see `docs/security.md`)
- **Keys server-side; no key in client; no key to Near; no key in logs; no committed keys; `.env` gitignored; `.env.example` no values.** **proxy allowlist; no traversal; no key params.** **no webhooks-in-hackathon.** **no data resale; no caching abuse (short; ≤24h; §6).** 
- **No fabricated; honest `unknown`/`null value_usd`/no-news/no-perp; no silent failure.** **Not advice + disclaimer + user agreement + privacy; CoinGecko ToS; Nansen/SoSoValue/Near terms; no scam liability; no endorsement.** **Excluded countries/sanctions.** **Failure handling + honest degradation.** **AGENTS §16 reviewed.** 

## Limitations + roadmap
- **Known:** multi-source reliability; rate-limits; CoinGecko §6 caching; verification≠correctness; Solana-perp availability honest; `null value_usd`; label coverage; tokenized reference honest; not advice; honest unknown. **No fabricated fallback.** 
- **Roadmap:** deeper Near-SDK verification; persistence/watchlist server; more Solana perp venue APIs; sponsor integrations; post-hackathon productization. 

**Powered by Coingecko · Data by Coingecko API · NOT advice · NOT endorsed · NOT resale.** 
