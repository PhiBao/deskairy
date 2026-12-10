// Near AI confidential inference. Server-side only. Bearer NEAR_AI_API_KEY. OpenAI-compatible. NO key sent in prompts. No key in client.
// Default models are ATTESTED 3p models (deepseek/deepseek-v3.2, fallback moonshotai/kimi-k2.6) so response signatures exist for verification.
// verification != model correctness. Do NOT claim trustless accuracy. Honest `unknown`.
const BASE = process.env.NEAR_AI_BASE_URL || "https://cloud-api.near.ai/v1";
const KEY = () => process.env.NEAR_AI_API_KEY || "";
const PRIMARY_MODEL = () => process.env.NEAR_AI_MODEL || "deepseek/deepseek-v3.2";
const FALLBACK_MODELS = ["moonshotai/kimi-k2.6"];

export interface NearChatResult {
  ok: boolean; status: number; content?: string; raw?: unknown; error?: string;
  chatId?: string; modelUsed?: string; requestBody?: string; responseRawText?: string;
  verificationHints?: { signer?: string; receiptId?: string; requestId?: string };
}

async function attempt(model: string, systemPrompt: string, userContent: string): Promise<NearChatResult> {
  const bodyObj = { model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userContent }], temperature: 0.1, stream: false, max_tokens: 1100 };
  const bodyStr = JSON.stringify(bodyObj);
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(`${BASE}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${KEY()}` },
        body: bodyStr,
        signal: process.env.VITEST ? undefined : AbortSignal.timeout(110000),
      });
      const rawText = await r.text().catch(() => "");
      let raw: any = null; try { raw = rawText ? JSON.parse(rawText) : null; } catch { raw = null; }
      const content = raw?.choices?.[0]?.message?.content;
      if ((r.status === 429 || r.status === 503) && i === 0) { await new Promise(res => setTimeout(res, process.env.VITEST ? 0 : 1500)); continue; }
      if (!r.ok) return { ok: false, status: r.status, error: JSON.stringify(raw)?.slice(0, 400), requestBody: bodyStr };
      // An HTTP 200 with an empty reply is a failure, not a memo. Treat it like
      // a soft overload so chat() can try the next attested model.
      if (typeof content !== "string" || !content.trim()) {
        return { ok: false, status: r.status, error: "empty reply from attested model", requestBody: bodyStr };
      }
      return { ok: true, status: r.status, content, raw, chatId: raw?.id, modelUsed: raw?.model, requestBody: bodyStr, responseRawText: rawText, verificationHints: { requestId: raw?.id, signer: undefined } };
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      if (i === 0 && name !== "AbortError" && name !== "TimeoutError") continue;
      return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e), requestBody: bodyStr };
    }
  }
  return { ok: false, status: 0, error: "unreachable", requestBody: bodyStr };
}

export const near = {
  base: BASE,
  async listModels(): Promise<{ ok: boolean; status: number; ids?: string[]; error?: string }> {
    try { const r = await fetch(`${BASE}/models`, { headers: { Authorization: `Bearer ${KEY()}` } }); const d: any = await r.json(); return { ok: r.ok, status: r.status, ids: (d?.data || []).map((m: any) => m.id) }; }
    catch (e) { return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e) }; }
  },
  /** Constrained synthesis with attested-model fallback. NEVER include secrets in messages. Exact successful request body retained for signature-hash verification. */
  async chat(systemPrompt: string, userContent: string): Promise<NearChatResult> {
    const models = Array.from(new Set([PRIMARY_MODEL(), ...FALLBACK_MODELS]));
    let last: NearChatResult | undefined;
    for (const m of models) {
      last = await attempt(m, systemPrompt, userContent);
      if (last.ok) return last;
      // Only fall through to the next attested model on rate-limit/overload; timeouts fail fast (honest) instead of stacking minutes.
      const rateLimited = last.status === 429 || last.status === 503 || /rate limit|overloaded|temporarily/i.test(last.error || "");
      if (!rateLimited) return last;
    }
    return last || { ok: false, status: 0, error: "no model attempted" };
  }
};
