import { describe, it, expect } from "vitest";
import { matchNewsItem, annotateNews, isSolanaCurrencySymbol } from "@workspace/core";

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
