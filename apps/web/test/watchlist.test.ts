import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs"; import { join } from "node:path";
describe("watchlist (local only; not resale; not advice; honest empty)", () => {
  const s = readFileSync(join(__dirname, "../app/watchlist/page.tsx"), "utf8");
  it("localStorage; no server; no resale; honest", () => { expect(s).toMatch(/localStorage/); expect(s).toMatch(/not advice/i); expect(s).toMatch(/not.*resale|not CoinGecko data resale/i); expect(s).toMatch(/Empty/); });
});
