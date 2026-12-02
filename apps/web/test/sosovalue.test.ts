import { describe, it, expect, vi } from "vitest";
vi.stubEnv("SOSOVALUE_API_KEY", "SECRET_SOSO_DO_NOT_LEAK");
describe("SoSoValue client (news; key server-side; no key in provenance; honest no-news; no fabricated)", () => {
  it("news shape + no key leak + provenance", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ code: 0, message: "success", data: { list: [], total: 0 } }), { status: 200, headers: { "content-type": "application/json", "X-RateLimit-Remaining-Minute": "99", "X-RateLimit-Remaining-Month": "9999" } })));
    const { sosovalue } = await import("@workspace/sources");
    const r = await sosovalue.news("page=1&page_size=1&currency=sol");
    expect(r.ok).toBe(true); expect(JSON.stringify(r)).not.toContain("SECRET_SOSO_DO_NOT_LEAK"); expect(r.rateLimitRemainingMinute).toBe(99); expect(r.rateLimitRemainingMonth).toBe(9999);
  });
  it("429 backoff then honest failure", async () => { vi.useFakeTimers(); vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ code: 402901 }), { status: 429 }))); const { sosovalue } = await import("@workspace/sources"); const p = sosovalue.news(); await vi.runAllTimersAsync(); const r = await p; expect(r.ok).toBe(false); expect(r.status).toBe(429); vi.useRealTimers(); }, 10000);
});
