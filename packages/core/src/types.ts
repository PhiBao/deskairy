// Core domain types. NOT CoinGecko fields. Own scoring labelled. No fabricated data.

export type Source = "coingecko" | "sosovalue" | "nansen" | "near" | "solana-perps";

export interface Provenance {
  source: Source;
  /** exact request URL (no secrets/keys) */
  request: string;
  /** exact response snippet reference; raw response stored separately; NOT re-served as resale */
  responseRef?: string;
  /** ISO-8601 UTC */
  retrievedAt: string;
  /** source link for humans */
  sourceLink?: string;
}

export interface Citation {
  /** human-readable claim */
  claim: string;
  provenance: Provenance[];
}

export interface CanonicalAsset {
  /** CoinGecko canonical id */
  coinId?: string;
  coingeckoCoinId?: string;
  /** real-world asset id (tokenized) */
  rwaId?: string;
  /** target coin id (perps pairs etc.) */
  targetCoinId?: string;
  assetPlatformId?: string;
  /** Solana mint (SPL/Token-2022) */
  solanaMint?: string;
  symbol?: string;
  name?: string;
  /** true if a Solana wrapped/native variant */
  isSolanaNative?: boolean;
  /** null value_usd => cannot value (e.g. look-alike); honest */
  unvalued?: boolean;
  /** look-alike / scam hints from CoinGecko; honest, not a verdict */
  lookAlikeHints?: string[];
}

/** Own scoring. NEVER a CoinGecko field. Labelled. Not investment advice. */
export interface OwnScoreFactor { status: "good" | "bad" | "unknown"; text: string }
export interface OwnScore {
  label: string; // e.g. "Own score (not a CoinGecko field; not financial advice)"
  methodology: string;
  value?: number; // 0-100 if computable; omit if unknown
  confidence?: "unknown" | "low" | "medium" | "high";
  factors: string[];
  factorsPlain?: OwnScoreFactor[];
  verdictLabel?: string;
  plainSummary?: string;
  notAdvice: true;
}

/** CoinGecko-computed passthrough, clearly attributed. NOT our own scoring. */
export interface CoinGeckoTrust {
  gtScore?: number;
  gtVerified?: boolean;
  gtBreakdown?: Record<string, unknown>;
  trustScore?: number;
  trustScoreRank?: number;
  isHoneypot?: boolean | "unknown";
  mintAuthorityRevoked?: boolean;
  freezeAuthorityRevoked?: boolean;
  top10HoldersPct?: number;
  holdersCount?: number;
  developerHoldingPct?: number;
  isAnomalous?: boolean;
  isNsfw?: boolean;
  /** attribution */
  source: "CoinGecko";
}

export interface NewsItem {
  id: string;
  title: string;
  /** original article link */
  originalLink?: string;
  /** SoSoValue page link */
  sourceLink?: string;
  sourceName?: string;
  /** UTC ms */
  releaseTime?: number;
  /** category code 1/2/3/4/7/13 */
  category?: string;
  language?: string;
  clusterId?: string;
  /** Solana token match (honest; may be empty) */
  solanaMatches?: { mint?: string; symbol?: string; coinId?: string; rwaId?: string }[];
  provenance: Provenance[];
}

export interface SmartMoney {
  chain: string;
  tokenAddress?: string;
  tokenSymbol?: string;
  valueUsd?: number;
  balance24hPctChange?: number;
  netflowUsd?: number;
  holdersCount?: number;
  labels?: string[];
  smartMoneyLabels?: string[];
  /** perp note: Nansen perp data is Hyperliquid; Solana-venue perps are separate */
  perpNote?: string;
  /** own label; NOT advice; NOT copy-trade guarantee */
  ownLabel?: string;
  provenance: Provenance[];
}

export interface Position {
  chain: string;
  address: string;
  balances?: { tokenAddress?: string; symbol?: string; amount?: number; valueUsd?: number; poolLiquidityUsd?: number; unvalued?: boolean }[];
  totalValueUsd?: number;
  realizedPnlUsd?: number;
  unrealizedPnlUsd?: number;
  perTokenPnl?: { tokenAddress?: string; symbol?: string; realized?: number; unrealized?: number }[];
  transfersCount?: number;
  tradesCount?: number;
  /** NOT advice; NOT tax; NOT resale */
  notAdvice: true;
  provenance: Provenance[];
}

export interface TokenizedAsset {
  rwaId?: string;
  symbol?: string;
  name?: string;
  assetType?: string; // stock/etf/commodity...
  issuers?: { id?: string; name?: string; tokenAddress?: string; chain?: string; marketCapUsd?: number }[];
  /** aggregated ONCHAIN TOKENIZED market data; NOT underlying spot unless separately verified */
  tokenizedMarketData?: Record<string, unknown>;
  /** underlying reference if verified; honest unknown */
  underlyingReference?: { symbol?: string; priceUsd?: number; source?: string; verified: boolean };
  /** premium/discount vs reference (own calc); honest unknown; NOT advice */
  premiumDiscountPct?: number;
  solanaPools?: unknown[];
  cexDexTickers?: unknown[];
  /** dividend/split + Token-2022 scaled-amount handling; honest */
  corporateActionsNote?: string;
  notAdvice: true;
  provenance: Provenance[];
}

export interface PerpLink {
  coinId?: string;
  symbol?: string;
  rwaId?: string;
  venue: string; // Jupiter / Phoenix / Drift / ... / Hyperliquid / CEX
  /** true if venue is a Solana-venue perp DEX */
  solanaVenue: boolean;
  marketUrl?: string;
  /** perp search url fallback */
  searchUrl?: string;
  contractType?: string; // perpetual
  /** verified only; honest unknown */
  fundingRate?: number;
  openInterestUsd?: number;
  nextFundingTime?: number;
  /** whether a perp market was verified to exist; honest unknown */
  available: "unknown" | "none" | "available";
  /** note: verification≠correctness; link-only; no execution; not advice */
  note?: string;
  provenance: Provenance[];
}

export interface Memo {
  title: string;
  /** sourced claims; each claim has citations */
  claims: Citation[];
  ownScore?: OwnScore;
  /** NOT advice; NOT CoinGecko endorsement */
  notAdvice: true;
  notEndorsed: true;
  attribution: string;
}

export interface Verification {
  /** Near-AI */
  provider: "near";
  /** hardware-signed evidence (attestation) */
  attestationVerified: "unknown" | "verified" | "failed" | "partial";
  /** TLS connection binding */
  tlsBound: "unknown" | "verified" | "failed";
  /** signed record vs exact request/response bytes */
  responseSignatureVerified: "unknown" | "verified" | "failed";
  /** model-side vs gateway-side signer */
  signer?: "provider_tee" | "gateway" | "unknown";
  /** deployment policy + image provenance */
  imageProvenance?: "unknown" | "verified" | "failed";
  /** confidential inference (memory encrypted; not operator-readable) */
  confidential: boolean;
  /** CRITICAL: verification != model correctness */
  verifiesHardwareAndSignatureNotTruth: true;
  verificationCenterUrl?: string;
  details?: Record<string, unknown>;
}

export interface Disclaimer {
  notAdvice: string;
  notEndorsed: string;
  dataAsIs: string;
  ownScoring: string;
  poweredBy: string; // "Powered by Coingecko"
  dataBy: string; // "Data by Coingecko API"
  noResale: string;
}
