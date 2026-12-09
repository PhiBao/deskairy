import { describe, it, expect } from "vitest";
import { stripSecrets, unknownVerification, verifyEd25519, recoverEcdsaSigner, sha256Hex } from "@workspace/verify";

describe("Near-AI verification + secret hygiene", () => {
  it("unknown verification; verifies hardware+signature NOT truth", () => { const v = unknownVerification(); expect(v.attestationVerified).toBe("unknown"); expect(v.responseSignatureVerified).toBe("unknown"); expect(v.verifiesHardwareAndSignatureNotTruth).toBe(true); expect(v.provider).toBe("near"); });
  it("stripSecrets redacts keys + bearer + sk-", () => {
    const s = stripSecrets("x-cg-pro-api-key=AAA apikey=BBB Authorization: Bearer CCC NEAR_AI_API_KEY=DDD sk-abcdef1234567890 COINGECKO_API_KEY=EEE");
    expect(s).not.toContain("AAA"); expect(s).not.toContain("BBB"); expect(s).not.toContain("CCC"); expect(s).not.toContain("DDD"); expect(s).not.toContain("EEE"); expect(s).not.toContain("sk-abcdef"); expect(s).toContain("REDACTED");
  });
});

describe("real signature crypto helpers", () => {
  it("ed25519 sign/verify roundtrip + tamper fails", async () => {
    const crypto = await import("node:crypto");
    const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
    const spki = publicKey.export({ format: "der", type: "spki" }) as Buffer;
    const pubHex = spki.subarray(spki.length - 32).toString("hex");
    const msg = "abc123:def456";
    const sig = crypto.sign(null, Buffer.from(msg), privateKey).toString("hex");
    expect(verifyEd25519(msg, sig, pubHex)).toBe(true);
    expect(verifyEd25519(msg + "x", sig, pubHex)).toBe(false);
  });
  it("sha256Hex matches node crypto", async () => {
    const crypto = await import("node:crypto");
    expect(sha256Hex("deskairy")).toBe(crypto.createHash("sha256").update("deskairy").digest("hex"));
  });
  it("ecdsa recover signer (ethers verifyMessage)", async () => {
    const { Wallet } = await import("ethers");
    const w = new Wallet("0x" + "11".repeat(32));
    const text = "aabbcc:ddeeff";
    const sig = await w.signMessage(text);
    expect(recoverEcdsaSigner(text, sig)?.toLowerCase()).toBe(w.address.toLowerCase());
  });
});
