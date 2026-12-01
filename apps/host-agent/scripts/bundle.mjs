// Builds the Agent as one file (ADR 0007): dist/agent.mjs and dist/agent.json with its
// version, build number and SHA-256. The build is unsigned: CI signs it with a key the web
// app's server never has (`pnpm --filter @clauderon/host-agent sign`, ADR 0014), and the web
// app serves the signed copy from signed/. Run with `pnpm --filter @clauderon/host-agent build`.
// AGENT_REQUIRE_PUBLIC_KEY=1 (CI, for a release) builds the team's public key
// (signing/agent-signing.pub) in, so the Agent can check what it is offered, and fails when there
// is none. Without it the bundle is a dev build: no key, so it takes only an unsigned bundle from
// a web app on localhost, and an attacker cannot make a dev build out of a release one.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const PLACEHOLDER = "__CLAUDERON_BUILD_PLACEHOLDER__";
const sha256 = (text) => createHash("sha256").update(text).digest("hex");

const release = Boolean(process.env.AGENT_REQUIRE_PUBLIC_KEY);
const publicKey = release ? await readFile(join(root, "signing", "agent-signing.pub"), "utf8").catch(() => "") : "";
if (release && !publicKey.trim()) {
  throw new Error("signing/agent-signing.pub is missing: generate a key pair with `pnpm --filter @clauderon/host-agent keygen` and commit the public key");
}
// Seconds since the epoch: only grows, so an Agent never takes an older bundle for an update (ADR 0014).
const seq = Number(process.env.AGENT_BUILD_SEQ ?? Math.floor(Date.now() / 1000));
if (!Number.isInteger(seq) || seq <= 0) throw new Error(`AGENT_BUILD_SEQ must be a positive integer, got ${process.env.AGENT_BUILD_SEQ}`);

const openPr = await readFile(join(root, "bin", "clauderon-open-pr"), "utf8");
const result = await build({
  entryPoints: [join(root, "src", "main.ts")],
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  write: false,
  // ws loads these optional native speedups with require() inside try/catch.
  external: ["bufferutil", "utf-8-validate"],
  // Bundled CommonJS (ws) calls require() for Node's own modules.
  banner: { js: 'import { createRequire as __clauderonRequire } from "node:module"; const require = __clauderonRequire(import.meta.url);' },
  define: {
    __AGENT_BUILD__: JSON.stringify(PLACEHOLDER),
    __AGENT_SEQ__: String(seq),
    __AGENT_PUBLIC_KEY__: JSON.stringify(publicKey),
    __OPEN_PR_SCRIPT__: JSON.stringify(openPr),
  },
  legalComments: "none",
});

// The build id is the hash of the code itself (build number included).
const text = result.outputFiles[0].text;
const buildId = sha256(text).slice(0, 10);
const bundle = text.replaceAll(PLACEHOLDER, buildId);
const versionMatch = /export const AGENT_VERSION = "([^"]+)"/.exec(await readFile(join(root, "src", "version.ts"), "utf8"));
if (!versionMatch) throw new Error("AGENT_VERSION not found in src/version.ts");
const manifest = { version: `${versionMatch[1]}+${buildId}`, sha256: sha256(bundle), size: Buffer.byteLength(bundle), seq };

await mkdir(dist, { recursive: true });
await writeFile(join(dist, "agent.mjs"), bundle);
await writeFile(join(dist, "agent.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`dist/agent.mjs ${manifest.version} (${Math.round(manifest.size / 1024)} KB), ${publicKey.trim() ? "public key built in" : "no public key: a dev build"}`);
