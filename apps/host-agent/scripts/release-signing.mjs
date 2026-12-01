// Signing the built Agent bundle on a release (ADR 0014). Used by scripts/sign.mjs and by the tests.
//
// This file uses only Node's own modules, on purpose: the CI job that signs has the signing key in
// its environment, so it installs nothing and runs nothing but this (no `pnpm install`, no
// dependency's code). That is also why it does not import @clauderon/protocol: it repeats the
// few lines that make the signed text, and a test (apps/host-agent/test/release-signing.test.ts)
// checks that what it signs verifies with protocol's `verifyAgentManifest` and the other way round.
import { createHash, createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Keep in step with AGENT_SIGNING_DOMAIN and agentSignedText in packages/protocol/src/agent-signing.ts.
const DOMAIN = "clauderon-agent-bundle-v1";
const signedText = (m) => [DOMAIN, m.version, String(m.seq), m.sha256, String(m.size)].join("\n");

const sha256 = (data) => createHash("sha256").update(data).digest("hex");

/** The key's base64 text without its header lines: what a bundle built with the key contains verbatim. */
const keyBody = (pem) =>
  pem
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("-----"))
    .join("");

/** Whether the manifest carries a valid signature by the public key. Never throws. */
function verifyManifest(publicKeyPem, manifest) {
  const { seq, signature } = manifest;
  if (typeof seq !== "number" || !Number.isInteger(seq) || typeof signature !== "string" || signature === "") return false;
  try {
    const bytes = Buffer.from(signature, "base64");
    // Buffer.from ignores characters that are not base64; a signature must survive the round trip.
    if (bytes.length === 0 || bytes.toString("base64") !== signature) return false;
    return verify(null, Buffer.from(signedText({ ...manifest, seq })), createPublicKey(publicKeyPem), bytes);
  } catch {
    return false;
  }
}

const fingerprint = (publicKeyPem) => sha256(createPublicKey(publicKeyPem).export({ type: "spki", format: "der" }));

async function readBundle(dir) {
  try {
    const manifest = JSON.parse(await readFile(join(dir, "agent.json"), "utf8"));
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
export async function verifySignedDir(dir, publicKeyPem, previousPublicKeyPem) {
  const read = await readBundle(dir);
  if ("error" in read) return { ok: false, reason: read.error };
  const { manifest, bundle } = read;
  if (sha256(bundle) !== manifest.sha256) return { ok: false, reason: "agent.mjs does not match the SHA-256 in agent.json" };
  if (bundle.length !== manifest.size) return { ok: false, reason: "agent.mjs does not match the size in agent.json" };
  const trusted = previousPublicKeyPem?.trim() ? [publicKeyPem, previousPublicKeyPem] : [publicKeyPem];
  if (!trusted.some((key) => verifyManifest(key, manifest))) return { ok: false, reason: "the signature is not valid" };
  if (!bundle.toString("utf8").includes(keyBody(publicKeyPem))) return { ok: false, reason: "the bundle does not carry the public key" };
  return { ok: true, manifest, fingerprint: fingerprint(publicKeyPem) };
}

/**
 * Signs `distDir` (the unsigned build) into `outDir`. Refuses when the private key is neither the
 * pair of the committed public key nor of the previous one (the rotation release is signed by the
 * old key and carries the new public key), when the bundle was built without the committed key (it
 * could then never check a later update), or when it has no build number.
 */
export async function signBundleDir({ distDir, outDir, privateKeyPem, publicKeyPem, previousPublicKeyPem }) {
  const read = await readBundle(distDir);
  if ("error" in read) return { ok: false, reason: read.error };
  const { manifest, bundle } = read;

  let pair;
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

  const fields = { version: manifest.version, seq: manifest.seq, sha256: manifest.sha256, size: manifest.size };
  const signature = sign(null, Buffer.from(signedText(fields)), createPrivateKey(privateKeyPem)).toString("base64");
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, "agent.mjs"), bundle);
  await writeFile(join(outDir, "agent.json"), `${JSON.stringify({ ...fields, signature }, null, 2)}\n`);
  // Check what was written, not what was meant to be.
  return verifySignedDir(outDir, publicKeyPem, previousPublicKeyPem);
}
