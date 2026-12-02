import { describe, it, expect } from "vitest"; import { readFileSync } from "node:fs"; import { join } from "node:path";
describe("tokenized screen (RWA; honest reference; not advice; attribution)", () => {
  const s = readFileSync(join(__dirname, "../app/tokenized/[id]/page.tsx"), "utf8");
  it("honest", () => { expect(s).toMatch(/NOT advice/); expect(s).toMatch(/Powered by Coingecko/); expect(s).toMatch(/underlying reference honest/i); expect(s).toMatch(/NOT endorsed/); });
});
