# Security review

## Trust boundaries

- The client never sees keys. The built client bundle contains no key.
- All provider calls go through a server-side proxy with an allowlist. There is no path traversal and no key parameter in a request.
- No key is sent to Near AI, and no key appears in provenance or logs.
- External sources are untrusted: rate limits, availability, integrity, staleness and label coverage can vary. When a source fails, the app shows an honest unknown or error, never a fabricated value.
- Model input is sanitised with `stripSecrets`. The synthesis prompt is constrained: sourced only, no invented numbers, not advice, not endorsed.

## Key hygiene

`.env` is gitignored. `.env.example` contains names only, no values. Keys stay on the server, are never printed, committed, logged, shared or resold. There are no rate-limit workarounds and no CoinGecko webhooks in the hackathon build.

## CoinGecko terms

See https://www.coingecko.com/en/api_terms.

- No data resale or syndication; the data is used inside our own product.
- No gambling and no ads inside the data.
- No endorsement or partnership claims, and no public statements about CoinGecko without consent.
- Required attribution and "Powered by Coingecko" are shown.
- Caching is short, at most 24 hours, with encryption and deletion. Raw data is not copied or resold.
- Not investment or financial advice; data as-is; no liability for outcomes.
- User agreement and privacy terms apply, with accuracy and volatility disclosed.
- No scam liability. Excluded countries and sanctions apply.
- Section 8 security and breach reporting are observed.

## Other providers

- **Nansen:** not advice, no copy-trade guarantee, no endorsement. Solana no-transaction lookup is reported honestly. Label coverage varies. The key is server-side; no x402 or MPP; no resale.
- **SoSoValue:** key is server-side. Free tier is 10,000 calls per month and 100 requests per minute. 429 backoff, roughly seven days of news, honest no-news, no fabrication, no endorsement.
- **Near AI:** confidential TEE. Verification checks hardware and the signed reply, not correctness. Unknown is reported honestly. No trustless-accuracy claim. No key is sent; key stays server-side.

## Access and abuse

Read-only throughout. No onchain transaction, no fund movement, no signing, no wallet requirement and no payment. No PII is required. No scam claims. Input is validated, canonical resolution stays honest, and prompts are sanitised so no secret or injection reaches the model.
