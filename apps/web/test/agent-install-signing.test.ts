import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateAgentSigningKey, signAgentManifest, agentKeyFingerprint } from "@clauderon/protocol";
import { describe, expect, it } from "vitest";
import { AGENT_VERIFY_JS, checkInstallSigning, installPs1, installSh, type InstallInput } from "../src/server/agent-install";

// Issue #281 (ADR 0014): the installers check the Agent bundle's signature before they install it. The
// checking code is the real one: the verifier the scripts carry, and the segment of each generated script
// that writes it and runs it.

const posix = (path: string) => path.replaceAll("\\", "/");
const key = generateAgentSigningKey();
const other = generateAgentSigningKey();
const bundle = "console.log('agent');\n";
const sha = createHash("sha256").update(bundle).digest("hex");
const fields = { version: "0.6.0+abc1234567", seq: 1_800_000_000, sha256: sha, size: Buffer.byteLength(bundle) };
const signed = signAgentManifest(key.privateKey, fields);
const { signature: _signature, ...unsigned } = signed;
const web = "https://clauderon.example.com";

/** A downloaded manifest and bundle, as the installer has them in its temp directory. */
function stage(manifest: object, body = bundle) {
  const dir = mkdtempSync(join(tmpdir(), "agent-installer-"));
  writeFileSync(join(dir, "agent.json"), JSON.stringify(manifest));
  writeFileSync(join(dir, "agent.mjs"), body);
  return dir;
}

describe("the verifier the installers carry", () => {
  const run = (dir: string, publicKey: string | null, allowUnsigned: boolean, pinned = "") => {
    writeFileSync(join(dir, "verify.cjs"), AGENT_VERIFY_JS);
    writeFileSync(join(dir, "agent.pub"), publicKey ?? "");
    return spawnSync(process.execPath, [join(dir, "verify.cjs"), join(dir, "agent.json"), join(dir, "agent.mjs"), join(dir, "agent.pub"), allowUnsigned ? "1" : "0", pinned], { encoding: "utf8" });
  };

  it("accepts a bundle signed by the team's key, and names the key", () => {
    const result = run(stage(signed), key.publicKey, false);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Agent ${fields.version} is signed by key ${agentKeyFingerprint(key.publicKey)}`);
  });

  it("rejects a valid hash with no signature, a signature by another key, or one that no longer matches", () => {
    expect(run(stage(unsigned), key.publicKey, false)).toMatchObject({ status: 1, stderr: expect.stringContaining("not signed") });
    expect(run(stage(signAgentManifest(other.privateKey, fields)), key.publicKey, false)).toMatchObject({ status: 1, stderr: expect.stringContaining("signature is not valid") });
    // A genuine signature reused with the hash of other code.
    const evil = "console.log('evil');\n";
    const evilSha = createHash("sha256").update(evil).digest("hex");
    expect(run(stage({ ...signed, sha256: evilSha, size: Buffer.byteLength(evil) }, evil), key.publicKey, false)).toMatchObject({ status: 1, stderr: expect.stringContaining("signature is not valid") });
    // Changed fields the signature covers.
    for (const change of [{ seq: fields.seq + 1 }, { version: "0.6.0+other" }, { size: 3 }]) {
      expect(run(stage({ ...signed, ...change }), key.publicKey, false).status).toBe(1);
    }
  });

  it("rejects a download that does not match its manifest's SHA-256", () => {
    expect(run(stage(signed, "tampered"), key.publicKey, false)).toMatchObject({ status: 1, stderr: expect.stringContaining("does not match its SHA-256") });
  });

  it("rejects a signed bundle when the web app has no key, or the key is not a key", () => {
    expect(run(stage(signed), null, false)).toMatchObject({ status: 1, stderr: expect.stringContaining("no Agent signing key") });
    expect(run(stage(signed), "-----BEGIN PUBLIC KEY-----\nnope\n-----END PUBLIC KEY-----\n", false).status).toBe(1);
  });

  it("takes a bundle signed by any of the keys it is given: the current one, or the previous while the key is rotated", () => {
    const both = `${other.publicKey}${key.publicKey}`;
    expect(run(stage(signed), both, false)).toMatchObject({ status: 0, stdout: expect.stringContaining(agentKeyFingerprint(key.publicKey)) });
    expect(run(stage(signAgentManifest(other.privateKey, fields)), both, false)).toMatchObject({ status: 0, stdout: expect.stringContaining(agentKeyFingerprint(other.publicKey)) });
    const third = generateAgentSigningKey();
    expect(run(stage(signAgentManifest(third.privateKey, fields)), both, false).status).toBe(1);
  });

  it("takes an unsigned bundle only when told to (a web app on localhost), never one with a bad signature", () => {
    expect(run(stage(unsigned), null, true)).toMatchObject({ status: 0, stdout: expect.stringContaining("unsigned dev build") });
    expect(run(stage(signAgentManifest(other.privateKey, fields)), key.publicKey, true).status).toBe(1);
  });

  // The script and its key come from the web app, so a Member who has the fingerprint from the release notes can pin it.
  it("with a pinned fingerprint, takes only a bundle signed by that key", () => {
    const pin = agentKeyFingerprint(key.publicKey);
    expect(run(stage(signed), key.publicKey, false, pin)).toMatchObject({ status: 0, stdout: expect.stringContaining("the one you pinned") });
    expect(run(stage(signed), key.publicKey, false, pin.toUpperCase()).status).toBe(0);
  });

  it("with a pinned fingerprint, refuses a web app that swapped in its own key", () => {
    // A compromised web app serves its own key, its own bundle and a signature that verifies against that key.
    const pin = agentKeyFingerprint(key.publicKey);
    const attacker = signAgentManifest(other.privateKey, fields);
    expect(run(stage(attacker), other.publicKey, false).status).toBe(0);
    expect(run(stage(attacker), other.publicKey, false, pin)).toMatchObject({ status: 1, stderr: expect.stringContaining("not the key you pinned") });
  });

  it("with a pinned fingerprint, refuses an unsigned bundle even from localhost, and a pin that is not a fingerprint", () => {
    const pin = agentKeyFingerprint(key.publicKey);
    expect(run(stage(unsigned), null, true, pin)).toMatchObject({ status: 1, stderr: expect.stringContaining("not signed") });
    expect(run(stage(signed), key.publicKey, false, "abc123")).toMatchObject({ status: 1, stderr: expect.stringContaining("64 hex digits") });
  });
});

describe("the install scripts", () => {
  const withKey: InstallInput = { webUrl: web, signing: { publicKeys: [key.publicKey], allowUnsigned: false } };

  it("check the signature before they put the bundle in place", () => {
    const sh = installSh(withKey);
    expect(sh).toContain('"$NODE" "$TMP/verify.cjs"');
    expect(sh.indexOf('"$NODE" "$TMP/verify.cjs"')).toBeLessThan(sh.indexOf('mv "$TMP/agent.mjs" "$AGENT"'));
    expect(sh).toContain(key.publicKey.trim());

    const ps1 = installPs1(withKey);
    expect(ps1).toContain('(Join-Path $Tmp "verify.cjs")');
    expect(ps1.indexOf('"verify.cjs"')).toBeLessThan(ps1.indexOf('Move-Item -Force (Join-Path $Tmp "agent.mjs") $Agent'));
    expect(ps1).toContain(key.publicKey.trim());
  });

  it("accept an unsigned bundle only from a web app on localhost", () => {
    expect(installSh({ webUrl: "http://localhost:3000" })).toMatch(/agent\.pub" 1 "/);
    expect(installSh({ webUrl: web })).toMatch(/agent\.pub" 0 "/);
    expect(installSh({ webUrl: web })).not.toMatch(/agent\.pub" 1 "/);
    expect(installPs1({ webUrl: web })).toMatch(/agent\.pub"\) 0 "/);
    expect(installPs1({ webUrl: "http://127.0.0.1:3000" })).toMatch(/agent\.pub"\) 1 "/);
    expect(() => installSh({ webUrl: web, signing: { publicKeys: [], allowUnsigned: true } })).toThrow("only from a web app on localhost");
  });

  it("put only a PEM public key into a script anyone runs with | sh", () => {
    expect(checkInstallSigning(withKey).publicKey).toBe(key.publicKey.trim());
    expect(checkInstallSigning({ webUrl: web, signing: { publicKeys: [key.publicKey, other.publicKey], allowUnsigned: false } }).publicKey).toBe(`${key.publicKey.trim()}
${other.publicKey.trim()}`);
    for (const bad of ["x\nCLAUDERON_PUBLIC_KEY\nrm -rf ~", "-----BEGIN PUBLIC KEY-----\n$(touch pwned)\n-----END PUBLIC KEY-----", "'; rm -rf ~; '"]) {
      expect(() => installSh({ webUrl: web, signing: { publicKeys: [bad], allowUnsigned: false } })).toThrow("not a PEM public key");
      expect(() => installPs1({ webUrl: web, signing: { publicKeys: [bad], allowUnsigned: false } })).toThrow("not a PEM public key");
    }
  });

  /** The environment of an install, with the pin a Member sets (CLAUDERON_AGENT_KEY_FINGERPRINT) or without one. */
  const pinEnv = (pinned?: string) => {
    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env.CLAUDERON_AGENT_KEY_FINGERPRINT;
    if (pinned !== undefined) env.CLAUDERON_AGENT_KEY_FINGERPRINT = pinned;
    return env;
  };

  /** The part of install.sh that writes the verifier and the key, runs it, and installs the bundle only if it passed. */
  function runShSegment(input: InstallInput, dir: string, pinned?: string) {
    const script = installSh(input);
    const start = script.indexOf('cat > "$TMP/verify.cjs"');
    const endMarker = 'say "$VERIFIED"';
    const segment = script.slice(start, script.indexOf(endMarker, start) + endMarker.length);
    const installed = join(dir, "installed.mjs");
    const prelude = `die() { echo "error: $*" >&2; exit 1; }\nsay() { echo "$*"; }\nset -eu\nTMP="${posix(dir)}"\nNODE="${posix(process.execPath)}"\nAGENT="${posix(installed)}"\n`;
    const result = spawnSync("sh", [], { input: prelude + segment, encoding: "utf8", env: pinEnv(pinned) });
    return { ...result, installed: existsSync(installed) };
  }

  it("install.sh installs a bundle signed by the team's key", () => {
    const run = runShSegment(withKey, stage(signed));
    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
    expect(run.installed).toBe(true);
    expect(run.stdout).toContain("is signed by key");
  });

  it("install.sh installs nothing for a valid hash with no signature, a bad signature, or no key", () => {
    for (const [input, manifest] of [
      [withKey, unsigned],
      [withKey, signAgentManifest(other.privateKey, fields)],
      [{ webUrl: web }, signed],
    ] as const) {
      const run = runShSegment(input, stage(manifest));
      expect(run.status).toBe(1);
      expect(run.installed).toBe(false);
      expect(run.stderr).toContain("nothing was installed");
    }
  });

  it("install.sh on localhost installs an unsigned dev build, but not a forged one", () => {
    const local: InstallInput = { webUrl: "http://localhost:3000" };
    expect(runShSegment(local, stage(unsigned))).toMatchObject({ status: 0, installed: true });
    expect(runShSegment(local, stage(signAgentManifest(other.privateKey, fields)))).toMatchObject({ status: 1, installed: false });
  });

  it("install.sh with CLAUDERON_AGENT_KEY_FINGERPRINT set installs only a bundle signed by that key", () => {
    const pin = agentKeyFingerprint(key.publicKey);
    expect(runShSegment(withKey, stage(signed), pin)).toMatchObject({ status: 0, installed: true });
    // A web app that swapped in its own key and signed with it.
    const swapped: InstallInput = { webUrl: web, signing: { publicKeys: [other.publicKey], allowUnsigned: false } };
    const forged = runShSegment(swapped, stage(signAgentManifest(other.privateKey, fields)), pin);
    expect(forged).toMatchObject({ status: 1, installed: false });
    expect(forged.stderr).toContain("not the key you pinned");
    // Without the pin the swapped key is taken: the pin is what a Member adds to catch it.
    expect(runShSegment(swapped, stage(signAgentManifest(other.privateKey, fields)))).toMatchObject({ status: 0, installed: true });
    // A pin means signed, even from a web app on localhost.
    expect(runShSegment({ webUrl: "http://localhost:3000" }, stage(unsigned), pin)).toMatchObject({ status: 1, installed: false });
  });

  /** The same segment of install.ps1, run by Windows PowerShell. */
  function runPs1Segment(input: InstallInput, dir: string, pinned?: string) {
    const script = installPs1(input);
    const start = script.indexOf("$Utf8 = New-Object");
    const endMarker = 'Say "$Verified"';
    const segment = script.slice(start, script.indexOf(endMarker, start) + endMarker.length);
    const installed = join(dir, "installed.mjs");
    const file = join(dir, "segment.ps1");
    writeFileSync(
      file,
      `$ErrorActionPreference = "Stop"\nfunction Say($text) { Write-Output $text }\n$Tmp = '${dir}'\n$Node = '${process.execPath}'\n$Agent = '${installed}'\ntry {\n${segment}\n} catch { Write-Output "error: $($_.Exception.Message)"; exit 1 }\n`,
    );
    const result = spawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", file], { encoding: "utf8", env: pinEnv(pinned) });
    return { ...result, installed: existsSync(installed) };
  }

  it.skipIf(process.platform !== "win32")("install.ps1 does the same: installs a signed bundle, nothing for an unsigned or forged one", () => {
    const ok = runPs1Segment(withKey, stage(signed));
    expect(ok.stdout).toContain("is signed by key");
    expect(ok).toMatchObject({ status: 0, installed: true });
    for (const manifest of [unsigned, signAgentManifest(other.privateKey, fields)]) {
      const bad = runPs1Segment(withKey, stage(manifest));
      expect(bad.status).toBe(1);
      expect(bad.installed).toBe(false);
      expect(bad.stdout).toContain("nothing was installed");
    }
    expect(readFileSync(join(stage(signed), "agent.json"), "utf8")).toContain("signature");
  });

  it.skipIf(process.platform !== "win32")("install.ps1 with CLAUDERON_AGENT_KEY_FINGERPRINT set installs only a bundle signed by that key", () => {
    const pin = agentKeyFingerprint(key.publicKey);
    expect(runPs1Segment(withKey, stage(signed), pin)).toMatchObject({ status: 0, installed: true });
    const swapped: InstallInput = { webUrl: web, signing: { publicKeys: [other.publicKey], allowUnsigned: false } };
    const forged = runPs1Segment(swapped, stage(signAgentManifest(other.privateKey, fields)), pin);
    expect(forged).toMatchObject({ status: 1, installed: false });
    expect(runPs1Segment(swapped, stage(signAgentManifest(other.privateKey, fields)))).toMatchObject({ status: 0, installed: true });
  });
});
