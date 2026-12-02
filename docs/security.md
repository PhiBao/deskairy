# Security review (AGENTS §16 + FOUNDER §23 + CoinGecko ToS)

## Trust boundaries
- Client never sees keys; **no key in client bundle** (verified build output scan). **server-side proxy `/api/*` allowlist; no traversal; no key params; no key to Near; no key in provenance/logs.** 
- External sources untrusted: rate-limit, availability, data-integrity, staleness, label-coverage; **no fabricated fallback; honest unknown; no silent failure.** 
- LLM input sanitized `stripSecrets`; **no keys sent to Near;** constrained synthesis; no invented; not advice; not endorsed. 

## Key hygiene
`.env` gitignored; `.env.example` no values; keys server-side; not printed; not committed; not logged; **no reselling key; no sharing; no rate-limit workarounds; no CoinGecko webhooks-in-hackathon.** CoinGecko hackathon Analyst key own-project; not resale. 

## CoinGecko ToS (https://www.coingecko.com/en/api_terms)
- **no data resale/syndication;** own product; **no gambling;** no ads-in-data; **no endorsement/partnership claims; no public claims re CoinGecko w/o consent;** **attribution + Powered by Coingecko;** §6 caching short ≤24h encrypted delete; no copying raw; **not investment advice; not financial advice; data as-is; no liability;** user agreement + privacy; disclaim; disclose accuracy/volatility; **no scam liability;** excluded countries/sanctions; §8 security + breach reporting. 
- **no-webhooks-in-hackathon** (would otherwise be CoinGecko feature). 

## Nansen
not advice; not copy guarantee; not endorsement; **Solana no-txn-lookup;** label coverage variance; credits; `apikey` server-side; no x402/MPP; no resale. 

## SoSoValue
`x-soso-api-key` server-side; **Free 10k/mo + 100RPM; 429 backoff; ~7d news; honest no-news; no fabricated; no endorsement.** 

## Near-AI
confidential TEE; **verification hardware + signed reply NOT truth; no key sent; `unknown` honest; no trustless-accuracy;** E2EE; key server-side. 

## Auth / abuse / input
read-only; **no onchain txn; no fund movement; no signing; no wallet requirement; no payment;** no PII requirement; **no scam claims;** input validated; canonical honest; no injection into LLM (strip); no secrets in prompts. 

## Failure
honest `unknown`; partial-source; stale; `null value_usd`; no-news; no-perp; no advice; no fabricated; retries/backoff; no key leaks. 

## Known risks (honest)
multi-source reliability; rate-limits; ToS caching; verification≠correctness; perp availability; label coverage; tokenized reference; not advice; **founder must verify sanctions/excluded + real-person + live + video + no key committed before Gate 3.** 
