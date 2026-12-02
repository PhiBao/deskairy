import type { OwnScore } from "./types";

/** Own deterministic scoring. NOT a CoinGecko field. NOT financial advice. Unknown when inputs missing. */
export function makeOwnScore(label: string, methodology: string, factors: string[], value?: number, confidence: OwnScore["confidence"] = "unknown"): OwnScore {
  return { label, methodology, factors, value, confidence, notAdvice: true };
}

export const OWN_SCORE_LABEL = "Own score — NOT a CoinGecko field; NOT financial advice; reproducible methodology.";
