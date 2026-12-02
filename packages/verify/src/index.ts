// Near-AI verification. CRITICAL: verifies PROTECTED HARDWARE + SIGNED REPLY + NOT operator-reading.
// It does NOT verify model correctness/truth. Never claim "trustless accuracy".
// Honest `unknown` unless actually verified with Near AI Inference SDK / Verification Center.
import type { Verification } from "@workspace/core";

export const NEAR_VERIFICATION_CENTER = "https://app.near.ai/verification";

/**
 * Real verification requires NEAR AI Inference SDK checks: verify hardware evidence (Gateway + model),
 * match HTTPS to verified identity, choose verified model key, compare saved request/response bytes to signed record,
 * verify model OR gateway signature, check deployment policy + image provenance. We DO NOT fake success.
 */
export function unknownVerification(confidential = true): Verification {
  return {
    provider: "near",
    attestationVerified: "unknown",
    tlsBound: "unknown",
    responseSignatureVerified: "unknown",
    signer: "unknown",
    imageProvenance: "unknown",
    confidential,
    verifiesHardwareAndSignatureNotTruth: true,
    verificationCenterUrl: NEAR_VERIFICATION_CENTER,
    details: { note: "Not verified here; use NEAR AI Inference SDK / Verification Center. Verification != model correctness." }
  };
}

/** Sanitize text sent to the model: strip anything resembling a secret. Never send keys. */
export function stripSecrets(input: string): string {
  return input
    .replace(/x-cg-pro-api-key[:=]\s*\S+/gi, "x-cg-pro-api-key=REDACTED")
    .replace(/x-soso-api-key[:=]\s*\S+/gi, "x-soso-api-key=REDACTED")
    .replace(/\bapikey[:=]\s*\S+/gi, "apikey=REDACTED")
    .replace(/Authorization:\s*Bearer\s+\S+/gi, "Authorization: Bearer REDACTED")
    .replace(/\b(COINGECKO_API_KEY|SOSOVALUE_API_KEY|NANSEN_API_KEY|NEAR_AI_API_KEY)=\S+/gi, "$1=REDACTED")
    .replace(/sk-[A-Za-z0-9_-]{10,}/g, "REDACTED");
}
