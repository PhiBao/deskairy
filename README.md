# deskairy

deskairy turns a Solana token, wallet, or tokenized stock into one research page you can check.

Paste an address or ticker. The app resolves it through CoinGecko, shows each number with the exact call behind it, adds smart-money context and labelled news, and can write a confidential memo whose signature is checked against the request and the reply.

- Live app: https://deskairy.vercel.app
- Repo: https://github.com/PhiBao/deskairy
- Track: Analytics, Data & Media (Long Tail hackathon)

The short version:

- CoinGecko is the data backbone: identity, market data, Solana onchain security and holders, and news.
- Nansen adds what smart money did. SoSoValue adds news. Near AI writes the memo. Solana perp links are links only.
- Anything deskairy calculates itself is labelled as a deskairy calculation, not a CoinGecko field.
- Verification checks hardware and the signed reply. It does not claim the model is right.
- Read-only. No wallet signing, no trades, no advice, no data resale.

Powered by Coingecko · Data by Coingecko API · not endorsed by CoinGecko.

## What you get

- **News homepage.** Stories from SoSoValue and CoinGecko News/Insights in one feed, each labelled by source with a plain-language category. Ticker chips open the asset page; tokenized-stock tickers open their Solana contract context.
- **Token page.** Canonical identity, GT score and security flags, holder data, market numbers, what smart traders did in the last day, related news, Solana perp links, and the deskairy score. Every figure has a source line.
- **Verified memo.** A short markdown memo built only from the evidence on the page, with a source list and a verification panel showing exactly what was checked.
- **Wallet page.** A public Solana address, read-only. Portfolio health, plain-language holdings, and a watchlist view.
- **Tokenized stocks.** Multi-issuer pages for assets such as AAPL, SPCX, NVDA and TSLA, with their Solana contracts and perps cross-checks.

## Try it

1. Open https://deskairy.vercel.app.
2. Read the news homepage and click a ticker chip, or paste a Solana mint such as `So11111111111111111111111111111111111111112`.
3. Open the token page, then **Verified memo** and the verification panel.
4. Open **Wallet** with the sample address `4gtnFprfzM2CRtRZeh8BuscNFTKvkvF4Cfzb1uneuAJs`, or **Smart money** and a tokenized stock.

A cold memo takes about a minute to generate because it runs on an attested model. The result is cached afterwards, so the next view is instant.

## How CoinGecko is used

CoinGecko is load-bearing, not decoration.

- `/search` resolves a ticker, mint or name into a canonical coin id.
- `/coins/{id}` supplies price, market cap, volume and price change, plus platform data used to find the Solana mint.
- The Solana onchain token endpoints supply the GT score, verification flag, security signals, holders and top-holder data.
- `/coins/{id}/market_chart` supplies the charts.
- `/news` and `/insights` feed the news page alongside SoSoValue.
- `/derivatives` and related endpoints support the Solana perp links.
- Wallet balances, transfers and PnL come through CoinGecko's Solana wallet endpoints.

All calls go through a server-side proxy with an allowlist. The API key stays in the server environment; it never reaches the browser and is never sent to Near AI. Raw CoinGecko data is not resold or redistributed.

See [docs/attribution.md](docs/attribution.md) for the required attribution and [docs/security.md](docs/security.md) for key handling.

## How Solana is used

Everything in deskairy is framed around Solana assets. Solana mints are resolved through CoinGecko's platform data; token identity and safety checks are shown for wrapped SOL and other Solana tokens; tokenized stocks are mapped to their Solana contracts. Wallet pages take a public Solana address and read it only. Perp links point to Solana venues but never place a trade.

No transaction, no signing and no wallet connection is needed to use deskairy.

## Architecture

![How a query becomes a sourced answer](docs/diagrams/architecture.png)

![Where trust comes from and what verification proves](docs/diagrams/trust-provenance.png)

Both diagrams are also available as SVG ([architecture](docs/diagrams/architecture.svg), [trust and provenance](docs/diagrams/trust-provenance.svg)) and standalone HTML ([architecture](docs/diagrams/architecture.html), [trust and provenance](docs/diagrams/trust-provenance.html)).

The app is a Next.js app in `apps/web`. `packages/core` holds canonical resolution, the deskairy score, provenance and types. `packages/sources` holds the CoinGecko, Nansen, SoSoValue, Near AI and perp clients. `packages/verify` holds response verification and secret hygiene.

## Run it locally

Node 20+ and pnpm are required.

```bash
cp .env.example .env
# set COINGECKO_API_KEY, SOSOVALUE_API_KEY, NANSEN_API_KEY, NEAR_AI_API_KEY
pnpm install
pnpm dev
```

Other commands: `pnpm build`, `pnpm start`, `pnpm typecheck`, `pnpm test`, `pnpm spike`.

Keep real keys in `.env` only. `.env` is gitignored, `.env.example` contains no values, and no key is printed or sent to the client.

## Verification, honestly

The memo runs on an attested Near AI model. deskairy checks the response signature against the exact request body and the exact raw response bytes, verifies ECDSA and Ed25519 signatures, and checks that the signer matches the gateway attestation.

Current live result:

- Response signature: **verified**
- Hardware attestation: **present — partial**. The gateway quote is present and the signer matches. Full TDX, GPU and Sigstore validation still needs the Near AI verifier.
- Model correctness: **never claimed**. Verification proves the hardware and the signed reply, not that the text is true.

The complete static check is in [docs/spike-result.md](docs/spike-result.md). See also [docs/disclaimer.md](docs/disclaimer.md).

## Demo video

A 110-second narrated demo with burned-in subtitles lives at `videos/deskairy-demo/out/deskairy-demo.mp4` in the `open-video-demo` workspace. It walks through the live app: news, token page, memo and verification panel, wallet, and tokenized stocks.

## Build notes

Built clean from 2026-12-01 for the Long Tail hackathon, one project and one track. The app uses libraries and the Long Tail Builder Kit patterns; it is not a reskin of a kit project. AI tooling was used during development, and Near AI is used inside the product. `pnpm test` covers 67 cases; `pnpm spike` passes and prints no keys.

## Disclaimer

Not investment advice. No offer, recommendation, profit claim or copy-trade guarantee. Data is provided as-is; external sources can be stale or incomplete. Scores marked deskairy are our own reproducible calculations, not CoinGecko, Nansen or SoSoValue fields. You are responsible for your own decisions.

Not affiliated with or endorsed by CoinGecko, Nansen, SoSoValue, Near AI or Solana venues. CoinGecko data is not resold.

Powered by Coingecko · Data by Coingecko API · not advice · not endorsed · no resale.
