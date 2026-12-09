import { describe, it, expect } from "vitest";
import { matchNewsItem, annotateNews, isSolanaCurrencySymbol, stripHtml } from "@workspace/core";

describe("entity-linked news (matched_currencies/tags/mint; no regex; honest unlinked)", () => {
  it("links by matched_currencies symbol", () => {
    const r = matchNewsItem({ matched_currencies: [{ symbol: "SOL", currency_id: "1" }], title: "x" }, { symbol: "SOL" });
    expect(r.linked).toBe(true); expect(r.reasons.join(" ")).toMatch(/matched_currencies/);
  });
  it("does NOT link generic sol substring (solution/absolute)", () => {
    const r = matchNewsItem({ title: "absolute solution", content: "", matched_currencies: null, tags: [] }, { symbol: "SOL" });
    expect(r.linked).toBe(false);
  });
  it("links by exact mint in content", () => {
    const mint = "So11111111111111111111111111111111111111112";
    const r = matchNewsItem({ title: "t", content: `see ${mint} now` }, { mint });
    expect(r.linked).toBe(true);
  });
  it("annotate solanaLinked via matched symbol set", () => {
    const a: any = annotateNews({ matched_currencies: [{ symbol: "SOL" }] }, {});
    expect(a.deskairyLink.solanaLinked).toBe(true);
    expect(isSolanaCurrencySymbol("sol")).toBe(true);
    expect(isSolanaCurrencySymbol("BTC")).toBe(false);
  });
});

import { categoryLabel, extractTickers, tickerAnalyzeHref, isRwaTicker } from "@workspace/core";
describe("human labels + ticker chips (RWA analyze links)", () => {
  it("category labels are words, never raw numbers", () => {
    expect(categoryLabel(1)).toBe("News"); expect(categoryLabel(2)).toBe("Research");
    expect(categoryLabel(13)).toBe("Crypto stocks"); expect(categoryLabel(99)).toBe("News");
    expect(categoryLabel(1, "coingecko")).toBe("CoinGecko News");
    for (const c of [1,2,3,4,5,7,13]) expect(categoryLabel(c)).not.toMatch(/^\d+$/);
  });
  it("extracts tickers from matched_currencies + cashtags + known RWA in title", () => {
    const t = extractTickers({ matched_currencies: [{ symbol: "SOL" }], tags: ["nvda"], title: "AAPL and SPCX move, $TSLA up" });
    expect(t).toContain("SOL"); expect(t).toContain("AAPL"); expect(t).toContain("SPCX"); expect(t).toContain("TSLA");
  });
  it("RWA tickers link to tokenized analyze page; crypto to token page", () => {
    expect(tickerAnalyzeHref("SPCX")).toBe("/tokenized/spacex");
    expect(tickerAnalyzeHref("AAPL")).toBe("/tokenized/apple");
    expect(tickerAnalyzeHref("SOL")).toBe("/token/solana");
    expect(isRwaTicker("NVDA")).toBe(true); expect(isRwaTicker("SOL")).toBe(false);
  });
});

describe("unified linking: title-known-symbol + name + cashtag (same signals as chips)", () => {
  it("strips html before matching (SoSoValue span titles)", () => {
    const item = { title: '<span style="color:#F00">Solana</span> backs Tether pilot', matched_currencies: null, tags: [] };
    expect(matchNewsItem(item, { symbol: "SOL", name: "Solana" }).linked).toBe(true);
    expect(matchNewsItem(item, { symbol: "SOL", name: "Solana" }).reasons.join(" ")).toMatch(/name/);
  });
  it("cashtag + whole-word symbol link; plain substring does not", () => {
    expect(matchNewsItem({ title: "Analysts love $SOL now" }, { symbol: "SOL" }).linked).toBe(true);
    expect(matchNewsItem({ title: "absolute solution deployed" }, { symbol: "SOL" }).linked).toBe(false);
  });
  it("related_coin_ids links CoinGecko news by coinId", () => {
    expect(matchNewsItem({ title: "x", related_coin_ids: ["solana"] }, { coinId: "solana" }).linked).toBe(true);
  });
  it("stripHtml decodes + collapses", () => {
    expect(stripHtml('<span style="color:#F00">Solana</span> &amp; more')).toBe("Solana & more");
  });
});
