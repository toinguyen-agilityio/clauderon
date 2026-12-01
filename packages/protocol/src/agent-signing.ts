import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto";
import type { AgentManifest } from "./agent-dist";

// Signing the Agent bundle (ADR 0014, issue #281). The manifest and the bundle both come from
// the web app, so a hash in the manifest only proves the download matches it. A signature made
// with a key that is not on the web app's server proves who built the bundle: the Agent and the
// installers check it against a public key they carry, before they replace or install anything.

/** Binds a signature to this use, so it cannot be replayed as a signature over anything else. */
export const AGENT_SIGNING_DOMAIN = "clauderon-agent-bundle-v1";

export type SignedAgentFields = Pick<AgentManifest, "version" | "sha256" | "size"> & { seq: number };

/**
 * What is signed: the version, the build number (so an old bundle is not taken for an update),
 * the bundle's hash (so the bytes are covered) and its size.
 * The installers' verifier (`AGENT_VERIFY_JS` in the web app) builds the same text.
 */
export const agentSignedText = (m: SignedAgentFields): string => [AGENT_SIGNING_DOMAIN, m.version, String(m.seq), m.sha256, String(m.size)].join("\n");

/** A new ed25519 key pair as PEM text. Run by hand once; the private key goes in CI's secrets, never in the repository. */
export function generateAgentSigningKey(): { privateKey: string; publicKey: string } {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  return {
    privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    publicKey: publicKey.export({ type: "spki", format: "pem" }).toString(),
  };
}

/** The manifest with its signature, made with the private key (PEM). */
export function signAgentManifest(privateKeyPem: string, fields: SignedAgentFields): AgentManifest & { seq: number; signature: string } {
  const signature = sign(null, Buffer.from(agentSignedText(fields)), createPrivateKey(privateKeyPem)).toString("base64");
  return { version: fields.version, sha256: fields.sha256, size: fields.size, seq: fields.seq, signature };
}

/**
 * Whether the manifest carries a valid signature by the public key (PEM). Never throws: a missing
 * build number or signature, a malformed signature or an unreadable key all read as "not valid".
 */
export function verifyAgentManifest(publicKeyPem: string, manifest: AgentManifest): boolean {
  const { seq, signature } = manifest;
  if (typeof seq !== "number" || !Number.isInteger(seq) || typeof signature !== "string" || signature === "") return false;
  try {
    const bytes = Buffer.from(signature, "base64");
    // Buffer.from ignores characters that are not base64; a signature must survive the round trip.
    if (bytes.length === 0 || bytes.toString("base64") !== signature) return false;
    return verify(null, Buffer.from(agentSignedText({ ...manifest, seq })), createPublicKey(publicKeyPem), bytes);
  } catch {
    return false;
  }
}

/** SHA-256 of the key's DER form, in hex: what a Member can compare against the one the Machines page and the release notes show. */
export function agentKeyFingerprint(publicKeyPem: string): string {
  return createHash("sha256").update(createPublicKey(publicKeyPem).export({ type: "spki", format: "der" })).digest("hex");
}

/**
 * A web app on this computer (a dev build): the only place an unsigned Agent bundle is accepted
 * from, by the Agent when it updates and by the installers. A name like `localhost.evil.test`
 * is not one.
 */
export function isLocalWebUrl(webUrl: string): boolean {
  try {
    const host = new URL(webUrl).hostname.replace(/^\[|\]$/g, "");
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}
