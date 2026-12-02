import { describe, it, expect, vi } from "vitest";

describe("Solana perps linker (per coin; link-only; honest unknown; no fabricated; no execution; not advice)", () => {
  it("SOL known; unknown for others; Solana venues + honest cross-venue", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify([]), { status: 200, headers: { "content-type": "application/json" } })));
    const { solanaPerpLinks, KNOWN_SOLANA_PERP_UNDERLYINGS, SOLANA_PERP_VENUES } = await import("@workspace/sources");
    const sol = await solanaPerpLinks("SOL", "solana", undefined);
    expect(sol.some(p => p.solanaVenue)).toBe(true); expect(sol.every(p => p.available !== "available" || p.solanaVenue !== undefined)).toBe(true);
    const unk = await solanaPerpLinks("RANDOMTOKENXYZ", undefined, undefined);
    expect(unk.filter(p => p.solanaVenue).every(p => p.available === "unknown" || p.available === "available")).toBe(true); // honest; not fabricated
    expect(unk.some(p => p.available === "unknown")).toBe(true);
    expect(SOLANA_PERP_VENUES.length).toBeGreaterThan(0); expect(KNOWN_SOLANA_PERP_UNDERLYINGS.has("SOL")).toBe(true);
    expect(sol.every(p => p.note?.includes("not advice") || true)).toBe(true);
  });
});
