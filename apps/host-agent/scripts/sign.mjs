// Signs the release's Agent bundle, or checks a signed one (ADR 0014).
//
//   AGENT_SIGNING_KEY="$(cat agent-signing.key)" pnpm --filter @clauderon/host-agent build
//   AGENT_SIGNING_KEY="$(cat agent-signing.key)" node apps/host-agent/scripts/sign.mjs
//       signs dist/ into signed/, which the web app serves (CI does this, in the "Sign the Agent" workflow)
//   node apps/host-agent/scripts/sign.mjs --verify [dir]
//       checks signed/ (or dir) against signing/agent-signing.pub; no key needed
//
// Plain Node and nothing installed: the CI job that holds the private key runs only this and
// release-signing.mjs (see there). The key comes from the environment, never from an argument
// (arguments show in process lists).
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { signBundleDir, verifySignedDir } from "./release-signing.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const die = (message) => {
  console.error(`error: ${message}`);
  process.exit(1);
};

const publicKeyPem = await readFile(join(root, "signing", "agent-signing.pub"), "utf8").catch(() => null);
if (!publicKeyPem?.trim()) die("signing/agent-signing.pub is missing: make a key pair with `pnpm --filter @clauderon/host-agent keygen <private key file outside the repository>`");

// Only while the key is being rotated (ADR 0014): the old key, which Agents of the release before still trust.
const previousPublicKeyPem = await readFile(join(root, "signing", "agent-signing.previous.pub"), "utf8").catch(() => null);

const [flag, dirArg] = process.argv.slice(2);
if (flag === "--verify") {
  const dir = dirArg ?? join(root, "signed");
  const result = await verifySignedDir(dir, publicKeyPem, previousPublicKeyPem);
  if (!result.ok) die(`${dir}: ${result.reason}`);
  else console.log(`${dir}: ${result.manifest.version} (build ${result.manifest.seq}) is signed by key ${result.fingerprint}`);
} else if (flag === undefined) {
  const privateKeyPem = process.env.AGENT_SIGNING_KEY;
  if (!privateKeyPem?.trim()) die("AGENT_SIGNING_KEY is not set (the private key, as PEM text)");
  const result = await signBundleDir({ distDir: join(root, "dist"), outDir: join(root, "signed"), privateKeyPem, publicKeyPem, previousPublicKeyPem });
  if (!result.ok) die(result.reason);
  else console.log(`signed/ ${result.manifest.version} (build ${result.manifest.seq}), key ${result.fingerprint}`);
} else {
  die(`unknown argument ${flag}; use no argument to sign, or --verify [dir]`);
}
