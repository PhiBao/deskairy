# Demo rehearsal and access check

The demo runs against the live app at https://deskairy.vercel.app. It uses public pages only: no wallet connection, no signing, no private key.

## The 110-second walkthrough

1. News homepage: two labelled sources, plain-language categories, clickable ticker chips.
2. Paste wrapped SOL (`So11111111111111111111111111111111111111112`) and open the token page: identity, safety checks, smart money, deskairy score.
3. Open the verified memo and the verification panel: signed reply verified, attestation partial, correctness never claimed.
4. Open the wallet page with `4gtnFprfzM2CRtRZeh8BuscNFTKvkvF4Cfzb1uneuAJs`, then Smart money and a tokenized stock such as SpaceX.

## Reliability checks

Live source calls with rate-limit backoff and short caches. Slow third-party calls have honest loading and error states; nothing is fabricated when a source fails. The memo takes about a minute on a cold start and is cached afterwards.

## Access check

`pnpm build` and `pnpm start` return 200 for `/`, the `/api/*` routes, `/memo`, `/wallet`, `/smart-money`, `/tokenized` and `/watchlist`. The proxy rejects unlisted paths. No key is present in the client bundle. The live deployment was checked in a browser after the last deploy; the memo panel shows `Response signature: verified` and `Hardware attestation: present — partial`.

## Video

Recorded at `videos/deskairy-demo/out/deskairy-demo.mp4` in the `open-video-demo` workspace: 110 seconds, 1920×1080, narration with burned-in subtitles, QA pass. Upload and form entry are founder-only.
