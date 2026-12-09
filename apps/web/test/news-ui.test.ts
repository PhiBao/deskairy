import { describe, it, expect } from "vitest"; import { readFileSync } from "node:fs"; import { join } from "node:path";
describe("news homepage (merged SoSoValue+CoinGecko; human labels; ticker chips to analyze; honest)", () => {
  const s = readFileSync(join(__dirname, "../app/page.tsx"), "utf8");
  it("news homepage + merged sources + human labels + chips + honest", () => {
    expect(s).toMatch(/News homepage/);
    expect(s).toMatch(/SoSoValue/); expect(s).toMatch(/CoinGecko News\/Insights/);
    expect(s).toMatch(/categoryLabel/); expect(s).toMatch(/feedSource/);
    expect(s).toMatch(/tickerAnalyzeHref/); expect(s).toMatch(/isRwaTicker/);
    expect(s).toMatch(/original_link|source_link/);
    expect(s).toMatch(/not investment advice|Not investment advice/i);
    expect(s).toMatch(/not CoinGecko endorsement|Not CoinGecko endorsement/i);
    expect(s).toMatch(/Details handled with CoinGecko \+ Nansen|details handled with CoinGecko \+ Nansen/i);
    expect(s).toMatch(/tokenized stocks/);
  });
});
