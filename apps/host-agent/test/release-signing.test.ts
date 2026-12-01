import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { agentSignedText, generateAgentSigningKey, signAgentManifest, verifyAgentManifest } from "@clauderon/protocol";
import { describe, expect, it } from "vitest";
import { signBundleDir, verifySignedDir } from "../scripts/release-signing.mjs";

// Release signing (ADR 0014): CI signs the built bundle into signed/, and anyone can check that
// directory against the committed public key.

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const body = (pem: string) => pem.split("\n").filter((l) => l && !l.startsWith("-----")).join("");

const key = generateAgentSigningKey();

/** A built, unsigned bundle: its code carries the public key, as bundle.mjs makes it. */
async function built(publicKey = key.publicKey, seq: number | null = 1_800_000_000) {
  const dir = await mkdtemp(join(tmpdir(), "agent-dist-"));
  const bundle = `const KEY = ${JSON.stringify(publicKey)};\nconsole.log("agent");\n`;
  await writeFile(join(dir, "agent.mjs"), bundle);
  await writeFile(join(dir, "agent.json"), JSON.stringify({ version: "0.6.0+abc", sha256: sha(bundle), size: Buffer.byteLength(bundle), ...(seq === null ? {} : { seq }) }));
  return { dir, bundle };
}
const out = async () => join(await mkdtemp(join(tmpdir(), "agent-signed-")), "signed");

describe("signing the built Agent bundle (ADR 0014)", () => {
  it("signs a built bundle into a directory that verifies against the public key", async () => {
    const { dir, bundle } = await built();
    const outDir = await out();
    const signed = await signBundleDir({ distDir: dir, outDir, privateKeyPem: key.privateKey, publicKeyPem: key.publicKey });
    expect(signed.ok).toBe(true);
    expect(await readFile(join(outDir, "agent.mjs"), "utf8")).toBe(bundle);
    const manifest = JSON.parse(await readFile(join(outDir, "agent.json"), "utf8"));
    expect(manifest).toMatchObject({ version: "0.6.0+abc", seq: 1_800_000_000, sha256: sha(bundle) });
    expect(typeof manifest.signature).toBe("string");
    expect(await verifySignedDir(outDir, key.publicKey)).toMatchObject({ ok: true });
  });

  it("refuses to sign with a key that is not the committed public key's pair", async () => {
    const { dir } = await built();
    const other = generateAgentSigningKey();
    const signed = await signBundleDir({ distDir: dir, outDir: await out(), privateKeyPem: other.privateKey, publicKeyPem: key.publicKey });
    expect(signed).toEqual({ ok: false, reason: "the signing key is neither signing/agent-signing.pub's pair nor its previous key's" });
  });

  it("refuses to sign a bundle that was built without the public key, or without a build number", async () => {
    const other = generateAgentSigningKey();
    const noKey = await built(other.publicKey);
    expect(await signBundleDir({ distDir: noKey.dir, outDir: await out(), privateKeyPem: key.privateKey, publicKeyPem: key.publicKey })).toEqual({
      ok: false,
      reason: "the bundle was not built with signing/agent-signing.pub (build it again)",
    });
    const noSeq = await built(key.publicKey, null);
    expect(await signBundleDir({ distDir: noSeq.dir, outDir: await out(), privateKeyPem: key.privateKey, publicKeyPem: key.publicKey })).toEqual({
      ok: false,
      reason: "the manifest has no build number (seq)",
    });
  });

  it("refuses a bundle that no longer matches its manifest", async () => {
    const { dir } = await built();
    await writeFile(join(dir, "agent.mjs"), "changed after the build");
    const signed = await signBundleDir({ distDir: dir, outDir: await out(), privateKeyPem: key.privateKey, publicKeyPem: key.publicKey });
    expect(signed.ok).toBe(false);
  });

  it("verification fails when the signed bundle or manifest was changed, or the signature is missing", async () => {
    const { dir } = await built();
    const outDir = await out();
    await signBundleDir({ distDir: dir, outDir, privateKeyPem: key.privateKey, publicKeyPem: key.publicKey });
    const good = JSON.parse(await readFile(join(outDir, "agent.json"), "utf8"));

    await writeFile(join(outDir, "agent.json"), JSON.stringify({ ...good, seq: good.seq + 1 }));
    expect(await verifySignedDir(outDir, key.publicKey)).toEqual({ ok: false, reason: "the signature is not valid" });

    const { signature: _signature, ...unsigned } = good;
    await writeFile(join(outDir, "agent.json"), JSON.stringify(unsigned));
    expect(await verifySignedDir(outDir, key.publicKey)).toEqual({ ok: false, reason: "the signature is not valid" });

    await writeFile(join(outDir, "agent.json"), JSON.stringify(good));
    const original = await readFile(join(outDir, "agent.mjs"), "utf8");
    await writeFile(join(outDir, "agent.mjs"), `${original}// extra\n`);
    expect(await verifySignedDir(outDir, key.publicKey)).toMatchObject({ ok: false });
  });

  it("verification fails for another team's public key, and for a directory with nothing in it", async () => {
    const { dir } = await built();
    const outDir = await out();
    await signBundleDir({ distDir: dir, outDir, privateKeyPem: key.privateKey, publicKeyPem: key.publicKey });
    expect(await verifySignedDir(outDir, generateAgentSigningKey().publicKey)).toMatchObject({ ok: false });
    const empty = join(await mkdtemp(join(tmpdir(), "agent-none-")), "x");
    await mkdir(empty);
    expect(await verifySignedDir(empty, key.publicKey)).toMatchObject({ ok: false });
    expect(body(key.publicKey).length).toBeGreaterThan(20);
  });
});

describe("rotating the signing key (ADR 0014)", () => {
  // Release N is signed by the old key and carries the new public key: Agents on N-1 trust only the old
  // key, and after updating they trust only the new one. Release N+1 is then signed by the new key.
  const next = generateAgentSigningKey();

  it("signs with the previous key a bundle that carries the new public key, and checks it against both", async () => {
    const { dir } = await built(next.publicKey);
    const outDir = await out();
    const signed = await signBundleDir({ distDir: dir, outDir, privateKeyPem: key.privateKey, publicKeyPem: next.publicKey, previousPublicKeyPem: key.publicKey });
    expect(signed).toMatchObject({ ok: true });
    expect(await verifySignedDir(outDir, next.publicKey, key.publicKey)).toMatchObject({ ok: true });
    // Without the previous key on record, the same directory no longer checks out.
    expect(await verifySignedDir(outDir, next.publicKey)).toEqual({ ok: false, reason: "the signature is not valid" });
  });

  it("refuses a key that is neither the current nor the previous one", async () => {
    const { dir } = await built(next.publicKey);
    const stranger = generateAgentSigningKey();
    const signed = await signBundleDir({ distDir: dir, outDir: await out(), privateKeyPem: stranger.privateKey, publicKeyPem: next.publicKey, previousPublicKeyPem: key.publicKey });
    expect(signed).toEqual({ ok: false, reason: "the signing key is neither signing/agent-signing.pub's pair nor its previous key's" });
  });

  it("still needs the bundle to carry the current public key, not the previous one", async () => {
    const { dir } = await built(key.publicKey);
    const signed = await signBundleDir({ distDir: dir, outDir: await out(), privateKeyPem: key.privateKey, publicKeyPem: next.publicKey, previousPublicKeyPem: key.publicKey });
    expect(signed).toEqual({ ok: false, reason: "the bundle was not built with signing/agent-signing.pub (build it again)" });
  });

  it("after the rotation, signs with the new key as usual", async () => {
    const { dir } = await built(next.publicKey);
    const outDir = await out();
    expect(await signBundleDir({ distDir: dir, outDir, privateKeyPem: next.privateKey, publicKeyPem: next.publicKey })).toMatchObject({ ok: true });
  });
});

// The signing script uses only Node's own modules, so the job that holds the key installs nothing
// (it cannot import protocol). It repeats the signed text; these keep the two from drifting apart.
describe("the signing script and protocol agree on the signature (ADR 0014)", () => {
  it("signs what protocol's verifier accepts, and verifies what protocol's signer signs", async () => {
    const { dir } = await built();
    const outDir = await out();
    const signed = await signBundleDir({ distDir: dir, outDir, privateKeyPem: key.privateKey, publicKeyPem: key.publicKey });
    expect(signed.ok).toBe(true);
    const manifest = JSON.parse(await readFile(join(outDir, "agent.json"), "utf8"));
    expect(verifyAgentManifest(key.publicKey, manifest)).toBe(true);
    expect(agentSignedText(manifest)).toBe(["clauderon-agent-bundle-v1", manifest.version, String(manifest.seq), manifest.sha256, String(manifest.size)].join("\n"));

    // The other way: protocol signs the same fields over the bundle, and the script's check accepts it.
    const bundle = await readFile(join(outDir, "agent.mjs"), "utf8");
    const byProtocol = signAgentManifest(key.privateKey, { version: manifest.version, seq: manifest.seq, sha256: sha(bundle), size: Buffer.byteLength(bundle) });
    await writeFile(join(outDir, "agent.json"), JSON.stringify(byProtocol));
    expect(await verifySignedDir(outDir, key.publicKey)).toMatchObject({ ok: true });
  });
});
