import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs"; import { join } from "node:path";
const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
const home = readFileSync(join(__dirname, "../app/page.tsx"), "utf8");

describe("a11y + responsive + honest states", () => {
  it("responsive", () => expect(css).toMatch(/@media/));
  it("aria-label on inputs", () => expect(home).toMatch(/aria-label/));
  it("no outline removal", () => expect(css).not.toMatch(/outline\s*:\s*none/));
  it("lang + title", () => { const l = readFileSync(join(__dirname, "../app/layout.tsx"), "utf8"); expect(l).toMatch(/lang="en"/); expect(l).toMatch(/title/); });
});
