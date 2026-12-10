# Design review

## Visual direction

The interface is a dark editorial terminal: page `#0d0d0d`, panels `#121212`, ink `#eeeeee`, gain `#2f9e63`, loss `#d25555`, funding blue `#3d8fe0`, Inter body text and a Libre Caslon display face. Buttons are sharp with a visible cursor and focus ring; panels are flat and ruled. A sticky header carries the brand mark, navigation pills and a wallet button, with a ticker strip underneath (Bitcoin → tokenized stocks on Solana). News uses human category labels, source badges and clickable ticker chips; RWA tickers open the tokenized page with their Solana contract context.

This direction was informed by a design reference (`docs/juice-design.html`) that was rebuilt in React, not copied verbatim.

## Anti-slop, accessibility and responsive review

Checked against the product brief: evidence-first "truth desk" rather than a generic dashboard; no bento grid, glassmorphism, purple AI styling or decorative motion. Hierarchy, spacing and typography carry the design. Tabular numerals and mono addresses and provenance; restrained radius; honest loading, empty, error, unknown and no-data states.

## Accessibility

Language and title are set, interactive elements have accessible names, contrast holds, focus outlines are never removed, and colour is never the only signal. Layout adapts down to mobile through `@media` rules.

## Honesty

Scores marked deskairy are our own calculations, not CoinGecko, Nansen or SoSoValue fields. Verification checks hardware and the signed reply, not model correctness. Not advice, not endorsed, no data resale. "Powered by Coingecko" and "Data by Coingecko API" appear wherever data is shown. Unknowns stay unknown.

The favicon is custom (`app/icon.svg`).
