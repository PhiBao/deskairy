import type { Verification } from "@workspace/core";

export interface StripItem { label: string; status: string; tone: "ok" | "pending" | "never" }

/** Honest strip: real statuses only. Verification checks hardware + signed reply, NOT model correctness. */
export function verificationStrip(v: Verification | undefined): StripItem[] {
  if (!v) return [{ label: "Confidential transport (Near-AI TEE)", status: "configured", tone: "ok" }, { label: "Hardware attestation", status: "pending SDK verification", tone: "pending" }, { label: "Response signature", status: "pending SDK verification", tone: "pending" }, { label: "Model correctness", status: "never claimed", tone: "never" }];
  const pending = (s: string) => s === "verified" ? "verified" : s === "failed" ? "failed" : s === "partial" ? "present — partial (see note)" : "pending SDK verification";
  return [
    { label: "Confidential transport (Near-AI TEE)", status: v.confidential ? "configured" : "unknown", tone: v.confidential ? "ok" : "pending" },
    { label: "Hardware attestation", status: pending(v.attestationVerified), tone: (v.attestationVerified === "verified" || v.attestationVerified === "partial") ? "ok" : "pending" },
    { label: "Response signature", status: pending(v.responseSignatureVerified), tone: v.responseSignatureVerified === "verified" ? "ok" : "pending" },
    { label: "TLS binding", status: pending(v.tlsBound), tone: v.tlsBound === "verified" ? "ok" : "pending" },
    { label: "Signer", status: v.signer && v.signer !== "unknown" ? v.signer : "unknown", tone: "pending" },
    { label: "Model correctness", status: "never claimed — verification ≠ truth", tone: "never" },
  ];
}

export default function VerifyStrip({ verification }: { verification?: Verification }) {
  const items = verificationStrip(verification);
  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {items.map((it) => (
          <span key={it.label} className={`badge ${it.tone === "ok" ? "trust" : it.tone === "never" ? "warn" : "unknown"}`} title={it.label}>
            {it.label}: {it.status}
          </span>
        ))}
      </div>
      <div className="src" style={{ marginTop: 8 }}>
        Verification checks protected hardware + TLS binding + signed record (provider_tee / gateway) + image provenance — <strong>not model correctness</strong>. Real checks need the Near AI Inference SDK /{" "}
        <a href={verification?.verificationCenterUrl || "https://app.near.ai/verification"} target="_blank" rel="noreferrer noopener">Verification Center</a>. No keys were sent to the model.
      </div>
    </div>
  );
}
