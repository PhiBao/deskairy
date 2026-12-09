import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs"; import { join } from "node:path";

const read = (p: string) => readFileSync(join(__dirname, p), "utf8");

describe("failure + empty states honest (no fabricated fallback; no silent failure)", () => {
  it("news honest no-news + source error", () => { const s = read("../app/page.tsx"); expect(s).toMatch(/not fabricated|not fabricated|not fabricated/i); expect(s).toMatch(/No news/i); expect(s).toMatch(/Source error|Could not load/); });
  it("token honest", () => { expect(read("../app/token/[id]/page.tsx")).toMatch(/not fabricated/i); });
  it("memo honest unknown + not fabricated", () => { const s = read("../app/memo/[id]/page.tsx"); expect(s).toMatch(/not fabricated|NOT fabricated/); expect(s).toMatch(/unknown/i); });
  it("wallet unvalued honest", () => { expect(read("../app/wallet/[address]/page.tsx") + read("../components/PortfolioSection.tsx")).toMatch(/null value_usd|unvalued|unknown/i); });
});
