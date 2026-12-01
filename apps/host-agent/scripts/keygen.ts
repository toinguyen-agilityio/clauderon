// Makes the Agent signing key pair, once (ADR 0014), or a new one when rotating:
//
//   pnpm --filter @clauderon/host-agent keygen <where to write the private key>
//   pnpm --filter @clauderon/host-agent keygen <where to write the private key> --rotate
//
// The private key is written outside the repository (this refuses a path inside it) with
// owner-only permissions; put its text in the GitHub environment secret AGENT_SIGNING_KEY, then
// delete the file or keep it offline. The public key goes to signing/agent-signing.pub: commit it.
// With --rotate the current public key moves to signing/agent-signing.previous.pub first, so the
// release that carries the new key can still be signed with the old private key; remove the
// previous file in the release after every Machine has updated (the steps are in ADR 0014).
import { existsSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { agentKeyFingerprint, generateAgentSigningKey } from "@clauderon/protocol";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(root, "..", "..");
const die = (message: string): never => {
  console.error(`error: ${message}`);
  process.exit(1);
};

const args = process.argv.slice(2);
const rotate = args.includes("--rotate");
const target = args.find((arg) => !arg.startsWith("--"));
if (!target) die("say where to write the private key, e.g. `keygen ~/clauderon-agent-signing.key`");
const privatePath = resolve(target!);
const publicPath = join(root, "signing", "agent-signing.pub");
const previousPath = join(root, "signing", "agent-signing.previous.pub");
if (privatePath === repo || privatePath.startsWith(repo + sep)) die("write the private key outside the repository, so it cannot be committed");
if (existsSync(privatePath)) die(`${privatePath} exists; not overwriting a key`);
if (!rotate && existsSync(publicPath)) die("signing/agent-signing.pub exists: a key is already in use. To change it, run this again with --rotate (ADR 0014)");
if (rotate && !existsSync(publicPath)) die("there is no key to rotate: run this without --rotate");
if (rotate && existsSync(previousPath)) die("signing/agent-signing.previous.pub exists: a rotation is still going on. Finish it first (ADR 0014)");

const { privateKey, publicKey } = generateAgentSigningKey();
await mkdir(dirname(privatePath), { recursive: true });
await writeFile(privatePath, privateKey, { mode: 0o600 });
await mkdir(dirname(publicPath), { recursive: true });
if (rotate) await rename(publicPath, previousPath);
await writeFile(publicPath, publicKey);
console.log(`private key: ${privatePath}  (keep it secret; add it as the secret AGENT_SIGNING_KEY of the agent-signing environment${rotate ? " only AFTER the rotation release is signed with the old one" : ""})`);
console.log(`public key:  ${publicPath}  (commit it)`);
if (rotate) console.log(`previous:    ${previousPath}  (commit it; the old private key signs the rotation release)`);
console.log(`fingerprint: ${agentKeyFingerprint(publicKey)}`);
