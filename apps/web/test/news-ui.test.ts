import { describe, it, expect } from "vitest"; import { readFileSync } from "node:fs"; import { join } from "node:path";
describe("news homepage (SoSoValue; filter Solana token; link source; not advice; not endorsed; honest)", () => {
  const s = readFileSync(join(__dirname, "../app/page.tsx"), "utf8");
  it("news homepage + filter + link + honest", () => { expect(s).toMatch(/News homepage/); expect(s).toMatch(/Solana-linked tokens/); expect(s).toMatch(/original_link|source_link/); expect(s).toMatch(/not investment advice|Not investment advice/i); expect(s).toMatch(/not CoinGecko endorsement|Not CoinGecko endorsement/i); expect(s).toMatch(/Details handled with CoinGecko \+ Nansen/); });
});
