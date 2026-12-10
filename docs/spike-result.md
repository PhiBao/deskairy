# T03 SPIKE result (read-only; no keys printed; no fabricated; honest unknown)

**Command:** `pnpm spike`. **Result:** `PASS=true`.

This is a read-only smoke test. The live app goes further: it verifies the Near response signature against the exact request and raw response, and shows `Response signature: verified` with `Hardware attestation: present — partial`. Full TDX/GPU/Sigstore validation is still pending the Near AI verifier, so correctness is never claimed.

**One Solana token + wallet; real calls; NOT fabricated.**

## Sources (read-only, key server-side, key NOT printed)
- **CoinGecko CORE:** `/ping` ✓; `/search` ✓; `/onchain/networks/solana/tokens/<mint>/info` ✓ (GT score 89.61; `gt_verified:true`; breakdown pool/transaction/creation/info/holders; `mint_authority:no`; `freeze_authority:no`; `is_honeypot:unknown`; `coingecko_coin_id:wrapped-solana`; `developer_holding_percentage:0`; `is_nsfw:false`); `/onchain/simple/...token_price` ✓; `/onchain/wallets/<addr>/balances?networks=solana` ✓; `/onchain/wallets/<addr>/pnl?networks=solana` ✓. 
- **Canonical:** `coinId=solana`, `coingeckoCoinId=wrapped-solana`, `solanaMint=So111…1112`, `symbol=SOL`, `name=Solana`. 
- **Own scoring:** NOT a CoinGecko field; labelled; honest confidence; `notAdvice`. 
- **Nansen:** `POST /api/v1/smart-money/holdings {chains:["solana"]}` ✓; `profiler/address/labels` ✓; `apikey` server-side; not advice; not copy guarantee; Solana no-txn-lookup honest; perp=Hyperliquid honest. 
- **SoSoValue:** `/openapi/v1/news?currency=sol` ✓ (Solana-filtered count 10); `/openapi/v1/currencies` ✓; key server-side; Free 10k/100RPM; 429 backoff; honest no-news. 
- **Near-AI:** `/v1/models` ✓ (65); `/v1/chat/completions` ✓ (confidential); **verification HONEST `unknown`; `verifiesHardwareAndSignatureNotTruth:true`; NOT claiming trustless accuracy; no key sent; no key in client.** 

## Checks (all true)
no key leakage; no fabricated perp; verification≠truth + `unknown`; not-advice disclaimer; own scoring NOT CoinGecko field; attribution `Powered by Coingecko` + `Data by Coingecko API`; no resale; no webhooks-in-hackathon; short cache ≤24h + no raw resale; no gambling; no endorsement. 

## Honest limits
- `is_honeypot:unknown` for wSOL; `top_10_holders_percentage` not always present; **Solana-venue perp `available` only for known/sourced (SOL/ETH/BTC + cross-venue); `unknown` otherwise; no fabricated; no execution.** 
- **Near verification hardware+signature NOT model correctness; `unknown` unless NEAR AI Inference SDK verifies; Verification Center.** 
- **SoSoValue Solana-token-level news not guaranteed; honest no-news; ~7d.** 

## Fallback (if spike fails)
**Option B CoinGecko-core + Near-only confidential verified memo;** or honest reduced confidence + `unknown`; or drop unverifiable source. (Spaff passed; no fallback needed.)
