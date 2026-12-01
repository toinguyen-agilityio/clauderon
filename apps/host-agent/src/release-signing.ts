import { createHash, createPrivateKey, createPublicKey } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { agentKeyFingerprint, signAgentManifest, verifyAgentManifest, type AgentManifest } from "@clauderon/protocol";

// Signing the built Agent bundle on a release (ADR 0014). Used by scripts/sign.ts (CI, with the
// private key from a secret) and by the tests; nothing here goes into the bundle itself.

export type SignResult = { ok: true; manifest: AgentManifest; fingerprint: string } | { ok: false; reason: string };

const sha256 = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");

/** The key's base64 text without its header lines: what a bundle built with the key contains verbatim. */
const keyBody = (pem: string) =>
  pem
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("-----"))
    .join("");

async function readBundle(dir: string): Promise<{ manifest: AgentManifest; bundle: Buffer } | { error: string }> {
  try {
    const manifest = JSON.parse(await readFile(join(dir, "agent.json"), "utf8")) as AgentManifest;
    const bundle = await readFile(join(dir, "agent.mjs"));
    return { manifest, bundle };
  } catch {
    return { error: `${dir} has no agent.mjs and agent.json` };
  }
}

/**
 * Checks a signed directory the way an Agent does, and a little more: the bundle matches its
 * manifest, the signature is by the public key (or, in the release that rotates the key, by the
 * previous one: Agents of the release before still trust only that), and the bundle carries the
 * current key, so what it will check later is what the team signs with.
 */
export async function verifySignedDir(dir: string, publicKeyPem: string, previousPublicKeyPem?: string | null): Promise<SignResult> {
  const read = await readBundle(dir);
  if ("error" in read) return { ok: false, reason: read.error };
  const { manifest, bundle } = read;
  if (sha256(bundle) !== manifest.sha256) return { ok: false, reason: "agent.mjs does not match the SHA-256 in agent.json" };
  if (bundle.length !== manifest.size) return { ok: false, reason: "agent.mjs does not match the size in agent.json" };
  const trusted = previousPublicKeyPem?.trim() ? [publicKeyPem, previousPublicKeyPem] : [publicKeyPem];
  if (!trusted.some((key) => verifyAgentManifest(key, manifest))) return { ok: false, reason: "the signature is not valid" };
  if (!bundle.toString("utf8").includes(keyBody(publicKeyPem))) return { ok: false, reason: "the bundle does not carry the public key" };
  return { ok: true, manifest, fingerprint: agentKeyFingerprint(publicKeyPem) };
}

/**
 * Signs `distDir` (the unsigned build) into `outDir`. Refuses when the private key is neither the
 * pair of the committed public key nor of the previous one (the rotation release is signed by the
 * old key and carries the new public key), when the bundle was built without the committed key (it
 * could then never check a later update), or when it has no build number.
 */
export async function signBundleDir(opts: { distDir: string; outDir: string; privateKeyPem: string; publicKeyPem: string; previousPublicKeyPem?: string | null }): Promise<SignResult> {
  const { distDir, outDir, privateKeyPem, publicKeyPem, previousPublicKeyPem } = opts;
  const read = await readBundle(distDir);
  if ("error" in read) return { ok: false, reason: read.error };
  const { manifest, bundle } = read;

  let pair: string;
  try {
    pair = createPublicKey(createPrivateKey(privateKeyPem)).export({ type: "spki", format: "pem" }).toString();
  } catch {
    return { ok: false, reason: "the signing key is not a private key" };
  }
  const known = [publicKeyPem, ...(previousPublicKeyPem?.trim() ? [previousPublicKeyPem] : [])];
  if (!known.some((key) => keyBody(key) === keyBody(pair))) return { ok: false, reason: "the signing key is neither signing/agent-signing.pub's pair nor its previous key's" };
  if (typeof manifest.seq !== "number" || !Number.isInteger(manifest.seq)) return { ok: false, reason: "the manifest has no build number (seq)" };
  if (sha256(bundle) !== manifest.sha256 || bundle.length !== manifest.size) return { ok: false, reason: "agent.mjs does not match agent.json: build it again" };
  if (!bundle.toString("utf8").includes(keyBody(publicKeyPem))) return { ok: false, reason: "the bundle was not built with signing/agent-signing.pub (build it again)" };

  const signed = signAgentManifest(privateKeyPem, { version: manifest.version, seq: manifest.seq, sha256: manifest.sha256, size: manifest.size });
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, "agent.mjs"), bundle);
  await writeFile(join(outDir, "agent.json"), `${JSON.stringify(signed, null, 2)}\n`);
  // Check what was written, not what was meant to be.
  return verifySignedDir(outDir, publicKeyPem, previousPublicKeyPem);
}
