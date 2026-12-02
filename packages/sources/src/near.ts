// Near AI confidential inference. Server-side only. Bearer NEAR_AI_API_KEY. OpenAI-compatible. NO key sent in prompts. No key in client.
// verification != model correctness. Do NOT claim trustless accuracy. Honest `unknown`.
const BASE = process.env.NEAR_AI_BASE_URL || "https://cloud-api.near.ai/v1";
const KEY = () => process.env.NEAR_AI_API_KEY || "";
const MODEL = () => process.env.NEAR_AI_MODEL || "zai-org/GLM-5.1-FP8";

export interface NearChatResult {
  ok: boolean; status: number; content?: string; raw?: unknown; error?: string;
  /** honest verification status; `unknown` unless we actually verify */
  verificationHints?: { signer?: string; receiptId?: string; requestId?: string };
}

export const near = {
  base: BASE,
  async listModels(): Promise<{ ok: boolean; status: number; ids?: string[]; error?: string }> {
    try { const r = await fetch(`${BASE}/models`, { headers: { Authorization: `Bearer ${KEY()}` } }); const d: any = await r.json(); return { ok: r.ok, status: r.status, ids: (d?.data || []).map((m: any) => m.id) }; }
    catch (e) { return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e) }; }
  },
  /** Constrained synthesis. NEVER include secrets in messages. Caller supplies sourced data only. */
  async chat(systemPrompt: string, userContent: string): Promise<NearChatResult> {
    try {
      const r = await fetch(`${BASE}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${KEY()}` },
        body: JSON.stringify({ model: MODEL(), messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userContent }], temperature: 0.1, stream: false })
      });
      const raw: any = await r.json().catch(() => null);
      const content = raw?.choices?.[0]?.message?.content;
      if (!r.ok) return { ok: false, status: r.status, error: JSON.stringify(raw)?.slice(0, 400) };
      return { ok: true, status: r.status, content, raw, verificationHints: { requestId: raw?.id, signer: undefined } };
    } catch (e) { return { ok: false, status: 0, error: e instanceof Error ? e.message : String(e) }; }
  }
};
