import { describe, it, expect, vi } from "vitest";
vi.stubEnv("NANSEN_API_KEY", "SECRET_NANSEN_DO_NOT_LEAK");
describe("Nansen client (`apikey` server-side; POST; Solana; not advice; not copy; no key leak)", () => {
  it("smart money holdings shape + no key leak + provenance", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200, headers: { "content-type": "application/json", "X-Nansen-Credits-Remaining": "100", "X-Nansen-Credits-Cost": "1" } })));
    const { nansen } = await import("@workspace/sources");
    const r = await nansen.smartMoneyHoldings({ chains: ["solana"], pagination: { page: 1, per_page: 1 } });
    expect(r.ok).toBe(true); expect(JSON.stringify(r)).not.toContain("SECRET_NANSEN_DO_NOT_LEAK"); expect(r.creditsRemaining).toBe(100); expect(r.creditsCost).toBe(1);
    const call = (r as any); expect(call).not.toHaveProperty("apikey");
  });
});
