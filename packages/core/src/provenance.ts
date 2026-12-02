import type { Provenance, Disclaimer, Source } from "./types";
import { POWERED_BY, DATA_BY } from "./canonical";

/** Strip any accidental secrets from a URL before recording provenance. */
export function sanitizeUrl(url: string): string {
  try {
    const u = new URL(url);
    for (const k of ["x-cg-pro-api-key", "x-soso-api-key", "apikey", "api_key", "key", "Authorization", "token"]) u.searchParams.delete(k);
    u.username = ""; u.password = "";
    return u.toString();
  } catch { return url; }
}

export function prov(source: Source, request: string, sourceLink?: string, responseRef?: string): Provenance {
  return { source, request: sanitizeUrl(request), retrievedAt: new Date().toISOString(), sourceLink, responseRef };
}

export const DEFAULT_DISCLAIMER: Disclaimer = {
  notAdvice: "Not investment advice. Not an offer or solicitation. Data is 'as is'; no guarantee of accuracy, completeness, timeliness, or outcome. You are solely responsible for your decisions; CoinGecko bears no liability for financial decisions or outcomes.",
  notEndorsed: "Not endorsed, sponsored, or affiliated with CoinGecko. 'Powered by Coingecko' is required attribution, not endorsement. No claim that CoinGecko recommends this app.",
  dataAsIs: "External data provided 'as is'; sources have rate limits, gaps, staleness, and label coverage variance; verification checks hardware/signatures, NOT model correctness; Nansen/SoSoValue/Near terms apply.",
  ownScoring: "Any score, label, or premium shown is OUR OWN reproducible calculation, NOT a CoinGecko/Nansen/SoSoValue field, NOT financial advice.",
  poweredBy: POWERED_BY,
  dataBy: DATA_BY,
  noResale: "CoinGecko data is not resold or re-distributed; outputs are our computed analysis. CoinGecko API data attributed; no access to the API is sold.",
};
