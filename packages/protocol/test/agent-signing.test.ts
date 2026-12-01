import { describe, expect, it } from "vitest";
import { AGENT_SIGNING_DOMAIN, agentKeyFingerprint, agentSignedText, generateAgentSigningKey, signAgentManifest, verifyAgentManifest } from "../src/agent-signing";

// Issue #281 (spike #262, R2): the Agent bundle is signed with a key that is not on the web
// server, and the Agent and the installers check the signature before they install it.

const bundle = { version: "0.6.0+abc1234567", seq: 1_800_000_000, sha256: "a".repeat(64), size: 1234 };

describe("signing the Agent bundle (ADR 0014)", () => {
  it("signs the version, build number, hash and size under a fixed domain", () => {
    expect(agentSignedText(bundle)).toBe(`${AGENT_SIGNING_DOMAIN}\n0.6.0+abc1234567\n1800000000\n${"a".repeat(64)}\n1234`);
  });

  it("accepts a manifest signed with the matching key", () => {
    const { privateKey, publicKey } = generateAgentSigningKey();
    const signed = signAgentManifest(privateKey, bundle);
    expect(signed).toMatchObject(bundle);
    expect(typeof signed.signature).toBe("string");
    expect(verifyAgentManifest(publicKey, signed)).toBe(true);
  });

  it("rejects a missing, malformed or foreign signature", () => {
    const { privateKey, publicKey } = generateAgentSigningKey();
    const other = generateAgentSigningKey();
    const signed = signAgentManifest(privateKey, bundle);
    expect(verifyAgentManifest(publicKey, bundle)).toBe(false);
    expect(verifyAgentManifest(publicKey, { ...bundle, signature: "" })).toBe(false);
    expect(verifyAgentManifest(publicKey, { ...bundle, signature: "not base64 at all !!" })).toBe(false);
    expect(verifyAgentManifest(other.publicKey, signed)).toBe(false);
  });

  it("rejects a manifest whose signed fields were changed after signing", () => {
    const { privateKey, publicKey } = generateAgentSigningKey();
    const signed = signAgentManifest(privateKey, bundle);
    for (const change of [{ sha256: "b".repeat(64) }, { version: "0.6.0+other" }, { seq: bundle.seq + 1 }, { size: 1 }]) {
      expect(verifyAgentManifest(publicKey, { ...signed, ...change })).toBe(false);
    }
  });

  it("rejects a manifest without a build number, even with a signature", () => {
    const { privateKey, publicKey } = generateAgentSigningKey();
    const signed = signAgentManifest(privateKey, bundle);
    const { seq: _seq, ...withoutSeq } = signed;
    expect(verifyAgentManifest(publicKey, withoutSeq)).toBe(false);
  });

  it("does not throw on a key that is not a key", () => {
    const { privateKey } = generateAgentSigningKey();
    const signed = signAgentManifest(privateKey, bundle);
    expect(verifyAgentManifest("", signed)).toBe(false);
    expect(verifyAgentManifest("-----BEGIN PUBLIC KEY-----\nnope\n-----END PUBLIC KEY-----", signed)).toBe(false);
  });

  it("gives a key a stable fingerprint that differs between keys", () => {
    const a = generateAgentSigningKey();
    const b = generateAgentSigningKey();
    expect(agentKeyFingerprint(a.publicKey)).toMatch(/^[0-9a-f]{64}$/);
    expect(agentKeyFingerprint(a.publicKey)).toBe(agentKeyFingerprint(a.publicKey));
    expect(agentKeyFingerprint(a.publicKey)).not.toBe(agentKeyFingerprint(b.publicKey));
  });
});
