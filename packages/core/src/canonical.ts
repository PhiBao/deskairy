import type { CanonicalAsset } from "./types";

/** Solana base58 mint/wallet heuristic. NOT a security check. */
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export const SOLANA_NATIVE_ADDRESS = "11111111111111111111111111111111";
export const WRAPPED_SOL_ADDRESS = "So11111111111111111111111111111111111111112";

export function looksLikeSolanaAddress(s: string): boolean {
  return BASE58.test(s.trim());
}

export type InputKind = "solana_mint" | "solana_wallet" | "tokenized" | "narrative" | "unknown";

/** We cannot always distinguish mint vs wallet from shape; canonical-resolve downstream. */
export function classifyInput(raw: string): { kind: InputKind; value: string } {
  const v = raw.trim();
  if (!v) return { kind: "unknown", value: v };
  if (looksLikeSolanaAddress(v)) return { kind: "solana_mint", value: v }; // refine via CoinGecko+Nansen later
  return { kind: "narrative", value: v };
}

export function emptyCanonical(): CanonicalAsset { return {}; }

export const POWERED_BY = "Powered by Coingecko";
export const DATA_BY = "Data by Coingecko API";
