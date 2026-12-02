import { describe, it, expect, vi } from "vitest";

// no real key; no network. Verify shape + no key in provenance + key server-side only.
vi.stubEnv("COINGECKO_API_KEY", "SECRET_TEST_KEY_DO_NOT_LEAK");

describe("CoinGecko client (core; key server-side; no key in provenance; no webhooks; no resale)", () => {
  it("provenance request has no key", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    const { coingecko } = await import("@workspace/sources");
    const r = await coingecko.ping();
    expect(r.ok).toBe(true);
    const provJson = JSON.stringify(r.provenance);
    expect(provJson).not.toContain("SECRET_TEST_KEY_DO_NOT_LEAK");
    expect(provJson).not.toContain("x-cg-pro-api-key");
    // key WAS sent server-side in headers
    const call = (fetchMock.mock.calls[0] as any[]); expect(JSON.stringify(call[1]?.headers || {})).toContain("x-cg-pro-api-key");
  });
  it("errors honest", async () => { vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 }))); const { coingecko } = await import("@workspace/sources"); const r = await coingecko.ping(); expect(r.ok).toBe(false); expect(r.status).toBe(500); });
});
