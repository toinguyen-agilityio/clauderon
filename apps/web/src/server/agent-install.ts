import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { AGENT_SIGNING_DOMAIN, isLocalWebUrl, type AgentManifest } from "@clauderon/protocol";

// One-line Agent install (ADR 0007): the script downloads the Agent's own
// Node 22 from nodejs.org (checked against its SHA-256) and the Agent bundle
// from this web app, checks the bundle's signature against the team's public
// key (ADR 0014), checks the tools Runs need and says how to install any
// that is missing (it installs none, and never uses sudo), pairs unless the
// Machine is still paired, installs the service and runs the doctor. Running
// it again updates everything and replaces an old install (a clone run with tsx).

/** What an installer checks the Agent bundle's signature with (ADR 0014). */
export type InstallSigning = {
  /**
   * The team's public key (PEM), and the previous one while the key is being rotated, since the
   * release that rotates it is signed by the old key (ADR 0014). Empty when this web app has none.
   */
  publicKeys: readonly string[];
  /** Accept a bundle without a signature: only for a web app on localhost, which serves a dev build. */
  allowUnsigned: boolean;
};

export type InstallInput = {
  webUrl: string;
  /** The Agent's directory under the Member's home when CLAUDERON_HOME is unset; `.clauderon` by default. */
  homeName?: string;
  /** Left out, the script has no key and takes an unsigned bundle only from a web app on localhost. */
  signing?: InstallSigning;
};

/**
 * Where an install from this web app puts the Agent: `AGENT_HOME_NAME`, else
 * `.clauderon-dev` for `next dev` and `.clauderon` otherwise. A local dev web
 * app and a deployed one then install separate Agents (and services) on one
 * computer, so trying the dev app never replaces the Agent paired with the team's.
 */
export const agentHomeName = (env: Record<string, string | undefined> = process.env) =>
  env.AGENT_HOME_NAME ?? (env.NODE_ENV === "development" ? ".clauderon-dev" : ".clauderon");

/** The Node line the Agent runs on. */
export const NODE_MAJOR = 22;

const SAFE_URL = /^https?:\/\/[A-Za-z0-9.:[\]-]+(\/[A-Za-z0-9._~/-]*)?$/;

const SAFE_HOME_NAME = /^\.?[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Only values that need no quoting go into a script anyone runs with `| sh`. */
export function checkInstallInput(input: InstallInput): { webUrl: string; homeName: string } {
  const webUrl = input.webUrl.replace(/\/$/, "");
  if (!SAFE_URL.test(webUrl)) throw new Error(`unsafe web URL ${JSON.stringify(input.webUrl)}`);
  const homeName = input.homeName ?? ".clauderon";
  if (!SAFE_HOME_NAME.test(homeName)) throw new Error(`unsafe Agent home ${JSON.stringify(input.homeName)}`);
  return { webUrl, homeName };
}

const PUBLIC_KEY_PEM = /^-----BEGIN PUBLIC KEY-----\n[A-Za-z0-9+/=\n]+\n-----END PUBLIC KEY-----\n?$/;

/**
 * What the script checks the bundle with. The keys go into a script anyone runs with `| sh`, so
 * each must be exactly a PEM public key: nothing else can be there to end the text early or run.
 * `publicKey` is all of them, one after the other. Without a key, only a web app on localhost may
 * serve an unsigned bundle.
 */
export function checkInstallSigning(input: InstallInput): { publicKey: string; allowUnsigned: boolean } {
  const { webUrl } = checkInstallInput(input);
  const signing = input.signing ?? { publicKeys: [], allowUnsigned: isLocalWebUrl(webUrl) };
  if (signing.allowUnsigned && !isLocalWebUrl(webUrl)) throw new Error("an unsigned Agent is accepted only from a web app on localhost");
  const keys = signing.publicKeys.map((key) => key.replace(/\r\n/g, "\n").trim()).filter((key) => key !== "");
  if (keys.some((key) => !PUBLIC_KEY_PEM.test(key))) throw new Error("the Agent signing key is not a PEM public key");
  return { publicKey: keys.join("\n"), allowUnsigned: signing.allowUnsigned };
}

/**
 * Checks a downloaded Agent bundle the way the Agent checks an update (ADR 0014): run with the
 * Agent's own Node as `node verify.cjs <agent.json> <agent.mjs> <public key file> <1 to accept an
 * unsigned bundle> [<fingerprint to pin>]`. It checks the SHA-256 and size, then the ed25519
 * signature over the text `agentSignedText` makes (the same lines, so a bundle signed there
 * verifies here), and prints which key signed it. Exit 1 with the reason on stderr means: do not
 * install.
 *
 * The script and its key come from this web app, so they cannot vouch for it: a Member who has the
 * key's fingerprint from somewhere else (the release notes) sets CLAUDERON_AGENT_KEY_FINGERPRINT,
 * and the installer then takes only a bundle signed by that key, and never an unsigned one.
 */
export const AGENT_VERIFY_JS = `const fs = require("fs");
const crypto = require("crypto");
const [manifestPath, bundlePath, keyPath, allowUnsigned, pinnedArg] = process.argv.slice(2);
const fail = (message) => { console.error(message); process.exit(1); };
const pinned = (pinnedArg || "").trim().toLowerCase();
if (pinned !== "" && !/^[0-9a-f]{64}$/.test(pinned)) fail("CLAUDERON_AGENT_KEY_FINGERPRINT must be the key's 64 hex digits");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const bundle = fs.readFileSync(bundlePath);
if (crypto.createHash("sha256").update(bundle).digest("hex") !== manifest.sha256) fail("the Agent download does not match its SHA-256");
if (typeof manifest.signature !== "string" || manifest.signature === "") {
  if (pinned !== "") fail("the Agent is not signed, but you pinned the key " + pinned);
  if (allowUnsigned === "1") { console.log("Agent " + manifest.version + " is an unsigned dev build"); process.exit(0); }
  fail("the Agent is not signed");
}
let key = "";
try { key = fs.readFileSync(keyPath, "utf8"); } catch (error) { key = ""; }
if (key.trim() === "") fail("this web app has no Agent signing key to check the download with");
const END = "-----END PUBLIC KEY-----";
const keys = [];
for (const part of key.split(END)) {
  if (part.trim() === "") continue;
  try { keys.push(crypto.createPublicKey(part.trim() + "\\n" + END + "\\n")); } catch (error) { fail("the Agent signing key is not valid"); }
}
const text = ["${AGENT_SIGNING_DOMAIN}", manifest.version, String(manifest.seq), manifest.sha256, String(manifest.size)].join("\\n");
let signedBy = null;
try {
  const signature = Buffer.from(manifest.signature, "base64");
  const fine = Number.isInteger(manifest.seq) && manifest.size === bundle.length && signature.toString("base64") === manifest.signature;
  if (fine) signedBy = keys.find((publicKey) => crypto.verify(null, Buffer.from(text), publicKey, signature)) || null;
} catch (error) { signedBy = null; }
if (!signedBy) fail("the Agent's signature is not valid");
const fingerprint = crypto.createHash("sha256").update(signedBy.export({ type: "spki", format: "der" })).digest("hex");
if (pinned !== "" && pinned !== fingerprint) fail("the Agent is signed by key " + fingerprint + ", not the key you pinned (" + pinned + ")");
console.log("Agent " + manifest.version + " is signed by key " + fingerprint + (pinned !== "" ? ", the one you pinned" : ""));
`;

/** What the Machines page shows for macOS and Linux. */
export const installCommandSh = (webUrl: string) => `curl -fsSL ${webUrl}/agent/install.sh | sh`;
/** What the Machines page shows for Windows (PowerShell). */
export const installCommandPs1 = (webUrl: string) => `irm ${webUrl}/agent/install.ps1 | iex`;

/** The Agent's directory: the web app runs from apps/web (`pnpm --filter`) or from the repository root (`next dev apps/web`). */
const agentDirs = () => [resolve(process.cwd(), "..", "host-agent"), resolve(process.cwd(), "apps", "host-agent")];

/**
 * Where the bundle to serve is: the signed one CI made for the release (`signed/`, ADR 0014),
 * else a local build (`dist/`, from `pnpm --filter @clauderon/host-agent build`, which Agents
 * and installers take only from a web app on localhost). `AGENT_BUNDLE_DIR` overrides it.
 */
export function agentBundleDir(): string {
  if (process.env.AGENT_BUNDLE_DIR) return process.env.AGENT_BUNDLE_DIR;
  const candidates = ["signed", "dist"].flatMap((name) => agentDirs().map((dir) => join(dir, name)));
  return candidates.find((dir) => existsSync(join(dir, "agent.json"))) ?? candidates[0]!;
}

/**
 * The team's public key (`signing/agent-signing.pub`, ADR 0014), then the previous one
 * (`agent-signing.previous.pub`) while the key is being rotated. Empty when the repository has none.
 */
export async function agentPublicKeys(): Promise<string[]> {
  const keys: string[] = [];
  for (const name of ["agent-signing.pub", "agent-signing.previous.pub"]) {
    for (const dir of agentDirs()) {
      const key = await readFile(join(dir, "signing", name), "utf8").catch(() => null);
      if (key?.trim()) {
        keys.push(key);
        break;
      }
    }
  }
  return keys;
}

/** What the install scripts served by this web app check the bundle with. */
export async function installSigning(webUrl: string): Promise<InstallSigning> {
  return { publicKeys: await agentPublicKeys(), allowUnsigned: isLocalWebUrl(webUrl) };
}

/** The bundle's manifest, or null when the Agent was not built. */
export async function agentManifest(dir = agentBundleDir()): Promise<AgentManifest | null> {
  try {
    return JSON.parse(await readFile(join(dir, "agent.json"), "utf8")) as AgentManifest;
  } catch {
    return null;
  }
}

/** The bundle itself, or null when the Agent was not built. */
export async function agentBundle(dir = agentBundleDir()): Promise<Buffer | null> {
  return readFile(join(dir, "agent.mjs")).catch(() => null);
}

/**
 * macOS and Linux. Prompts read from /dev/tty: under `curl | sh` stdin is the
 * script itself. `CLAUDERON_SKIP_PAIR` and `CLAUDERON_SKIP_SERVICE` are for
 * the smoke test in CI.
 */
export function installSh(input: InstallInput): string {
  const { webUrl, homeName } = checkInstallInput(input);
  const { publicKey, allowUnsigned } = checkInstallSigning(input);
  return `#!/bin/sh
# Clauderon Agent installer for ${webUrl}
# Pairs this computer as your Machine and runs the Agent whenever you are logged in.
# Installs into ~/${homeName} only: its own Node, the Agent, no sudo.
set -eu

WEB_URL='${webUrl}'
NODE_MAJOR=${NODE_MAJOR}
HOME_DIR="\${CLAUDERON_HOME:-$HOME/${homeName}}"
export CLAUDERON_HOME="$HOME_DIR"
NODE_DIR="$HOME_DIR/node"
NODE="$NODE_DIR/bin/node"
AGENT="$HOME_DIR/agent/agent.mjs"

say() { printf '\\033[1m==>\\033[0m %s\\n' "$*"; }
warn() { printf '\\033[33mwarning:\\033[0m %s\\n' "$*" >&2; }
die() { printf '\\033[31merror:\\033[0m %s\\n' "$*" >&2; exit 1; }
has() { command -v "$1" >/dev/null 2>&1; }
sha256() { if has sha256sum; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi; }

case "$(uname -s)" in
  Darwin) OS=darwin ;;
  Linux) OS=linux ;;
  *) die "this script is for macOS and Linux; on Windows run the PowerShell command from the Machines page" ;;
esac
case "$(uname -m)" in
  x86_64 | amd64) ARCH=x64 ;;
  arm64 | aarch64) ARCH=arm64 ;;
  *) die "no Agent build for this processor ($(uname -m))" ;;
esac

# How to install a missing tool on this system: shown, never run.
fix() {
  case "$1:$OS" in
    git:darwin) echo "xcode-select --install   (or: brew install git)" ;;
    git:linux) echo "sudo apt install git   (or your distribution's package manager)" ;;
    gh:darwin) echo "brew install gh" ;;
    gh:linux) echo "see https://github.com/cli/cli/blob/trunk/docs/install_linux.md" ;;
    claude:*) echo "curl -fsSL https://claude.ai/install.sh | bash" ;;
  esac
}
need() { has "$1" || die "$1 is missing. Install it, then run this again: $(fix "$1")"; }

has curl || die "curl is missing"
has tar || die "tar is missing"
has shasum || has sha256sum || die "shasum or sha256sum is missing"
need git
need gh
has claude || warn "Claude Code is missing; Runs need it. Install it: $(fix claude)"

mkdir -p "$HOME_DIR"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# The Agent's own Node: a Node from nvm or Homebrew may move or change under the service.
if [ -x "$NODE" ] && "$NODE" -e "process.exit(Number(process.versions.node.split('.')[0]) === $NODE_MAJOR ? 0 : 1)" 2>/dev/null; then
  say "Node $("$NODE" -v) is in $NODE_DIR"
else
  BASE="https://nodejs.org/dist/latest-v$NODE_MAJOR.x"
  say "Downloading Node $NODE_MAJOR for $OS-$ARCH"
  curl -fsSL "$BASE/SHASUMS256.txt" -o "$TMP/SHASUMS256.txt"
  FILE=$(awk -v want="-$OS-$ARCH.tar.gz" '$2 ~ /^node-v[0-9.]+/ && substr($2, length($2) - length(want) + 1) == want { print $2; exit }' "$TMP/SHASUMS256.txt")
  [ -n "$FILE" ] || die "nodejs.org has no Node $NODE_MAJOR for $OS-$ARCH"
  EXPECTED=$(awk -v f="$FILE" '$2 == f { print $1 }' "$TMP/SHASUMS256.txt")
  curl -fSL --progress-bar "$BASE/$FILE" -o "$TMP/$FILE"
  [ "$(sha256 "$TMP/$FILE")" = "$EXPECTED" ] || die "the Node download does not match its SHA-256; run this again"
  rm -rf "$NODE_DIR.new"
  mkdir -p "$NODE_DIR.new"
  tar -xzf "$TMP/$FILE" -C "$NODE_DIR.new" --strip-components=1
  rm -rf "$NODE_DIR"
  mv "$NODE_DIR.new" "$NODE_DIR"
  say "Node $("$NODE" -v) installed in $NODE_DIR"
fi

say "Downloading the Agent from $WEB_URL"
mkdir -p "$HOME_DIR/agent"
curl -fsSL "$WEB_URL/agent/agent.json" -o "$TMP/agent.json" || die "$WEB_URL serves no Agent; is the address right and reachable from here?"
curl -fsSL "$WEB_URL/agent/agent.mjs" -o "$TMP/agent.mjs"
# The hash alone only proves the download matches the manifest, and both come from this web app. The
# signature proves the team's CI built it (ADR 0014): checked with the Agent's own Node, before anything is installed.
cat > "$TMP/verify.cjs" <<'CLAUDERON_VERIFY_JS'
${AGENT_VERIFY_JS}CLAUDERON_VERIFY_JS
${
  publicKey
    ? `cat > "$TMP/agent.pub" <<'CLAUDERON_PUBLIC_KEY'
${publicKey}
CLAUDERON_PUBLIC_KEY`
    : `: > "$TMP/agent.pub"`
}
VERIFIED=$("$NODE" "$TMP/verify.cjs" "$TMP/agent.json" "$TMP/agent.mjs" "$TMP/agent.pub" ${allowUnsigned ? 1 : 0} "\${CLAUDERON_AGENT_KEY_FINGERPRINT:-}") || die "the Agent download was not accepted, so nothing was installed; run this again"
mv "$TMP/agent.mjs" "$AGENT"
say "$VERIFIED"

if [ -z "\${CLAUDERON_SKIP_PAIR:-}" ]; then
  if ! gh auth status >/dev/null 2>&1; then
    say "Log in to GitHub (Runs push and open pull requests as you)"
    gh auth login --web --git-protocol https </dev/tty
  fi
  say "Pairing (your browser opens; press Approve)"
  "$NODE" "$AGENT" pair "$WEB_URL" --no-start --if-needed </dev/tty
fi

if [ -z "\${CLAUDERON_SKIP_SERVICE:-}" ]; then
  say "Running the Agent whenever you are logged in"
  "$NODE" "$AGENT" install-service
  # The old install: a clone of the repository run with tsx.
  if [ -d "$HOME_DIR/app/.git" ]; then
    say "Removing the old install in $HOME_DIR/app"
    rm -rf "$HOME_DIR/app"
  fi
fi

say "Checking this computer"
"$NODE" "$AGENT" doctor --no-fail
say "Done. Your Machine shows on $WEB_URL/machines"
`;
}

/** Windows, from PowerShell. The Agent runs its commands in Git Bash, which Git for Windows installs. */
export function installPs1(input: InstallInput): string {
  const { webUrl, homeName } = checkInstallInput(input);
  const { publicKey, allowUnsigned } = checkInstallSigning(input);
  return `# Clauderon Agent installer for ${webUrl}
# Pairs this computer as your Machine and runs the Agent whenever you are logged in.
# Installs into ~\\${homeName} only: its own Node, the Agent, no administrator rights.
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$WebUrl = '${webUrl}'
$NodeMajor = ${NODE_MAJOR}
$HomeDir = if ($env:CLAUDERON_HOME) { $env:CLAUDERON_HOME } else { Join-Path $HOME "${homeName}" }
$env:CLAUDERON_HOME = $HomeDir
$NodeDir = Join-Path $HomeDir "node"
$Node = Join-Path $NodeDir "node.exe"
$AgentDir = Join-Path $HomeDir "agent"
$Agent = Join-Path $AgentDir "agent.mjs"

function Say($text) { Write-Host "==> $text" -ForegroundColor Cyan }
function Warn($text) { Write-Host "warning: $text" -ForegroundColor Yellow }
function Has($command) { [bool](Get-Command $command -ErrorAction SilentlyContinue) }
function Need($command, $fix) { if (-not (Has $command)) { throw "$command is missing. Install it, then run this again: $fix" } }
function Check($what) { if ($LASTEXITCODE -ne 0) { throw "$what failed" } }
# .NET directly, not Get-FileHash or Expand-Archive: Windows PowerShell started from PowerShell 7
# inherits a module path where those cmdlets fail to load.
function Sha256($path) {
  $stream = [IO.File]::OpenRead($path)
  try { ([BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($stream)) -replace "-", "").ToLower() } finally { $stream.Dispose() }
}
Add-Type -AssemblyName System.IO.Compression.FileSystem

$Arch = switch ($env:PROCESSOR_ARCHITECTURE) { "AMD64" { "x64" } "ARM64" { "arm64" } default { throw "no Agent build for this processor ($env:PROCESSOR_ARCHITECTURE)" } }

Need git "winget install --id Git.Git -e   (Git for Windows, which also installs Git Bash)"
Need gh "winget install --id GitHub.cli -e"
if (-not (Has claude)) { Warn "Claude Code is missing; Runs need it. Install it: irm https://claude.ai/install.ps1 | iex" }

New-Item -ItemType Directory -Force -Path $HomeDir, $AgentDir | Out-Null
$Tmp = Join-Path ([IO.Path]::GetTempPath()) ("clauderon-" + [Guid]::NewGuid())
New-Item -ItemType Directory -Force -Path $Tmp | Out-Null
try {
  # The Agent's own Node: one from nvm-windows or an installer may move or change under the service.
  $current = if (Test-Path $Node) { & $Node -e "process.exit(Number(process.versions.node.split('.')[0]) === $NodeMajor ? 0 : 1)"; $LASTEXITCODE -eq 0 } else { $false }
  if ($current) {
    Say "Node $(& $Node -v) is in $NodeDir"
  } else {
    $Base = "https://nodejs.org/dist/latest-v$NodeMajor.x"
    Say "Downloading Node $NodeMajor for win-$Arch"
    $Sums = (Invoke-WebRequest -UseBasicParsing "$Base/SHASUMS256.txt").Content -split "\`n"
    $Line = $Sums | Where-Object { $_ -match "^([0-9a-f]{64})\\s+(node-v[0-9.]+-win-$Arch\\.zip)$" } | Select-Object -First 1
    if (-not $Line) { throw "nodejs.org has no Node $NodeMajor for win-$Arch" }
    $Expected, $File = $Line -split "\\s+"
    Invoke-WebRequest -UseBasicParsing "$Base/$File" -OutFile (Join-Path $Tmp $File)
    if ((Sha256 (Join-Path $Tmp $File)) -ne $Expected) { throw "the Node download does not match its SHA-256; run this again" }
    [IO.Compression.ZipFile]::ExtractToDirectory((Join-Path $Tmp $File), (Join-Path $Tmp "node"))
    if (Test-Path $NodeDir) { Remove-Item -Recurse -Force $NodeDir }
    Move-Item (Join-Path (Join-Path $Tmp "node") ($File -replace "\\.zip$", "")) $NodeDir
    Say "Node $(& $Node -v) installed in $NodeDir"
  }

  Say "Downloading the Agent from $WebUrl"
  try { Invoke-WebRequest -UseBasicParsing "$WebUrl/agent/agent.json" -OutFile (Join-Path $Tmp "agent.json") } catch { throw "$WebUrl serves no Agent; is the address right and reachable from here?" }
  Invoke-WebRequest -UseBasicParsing "$WebUrl/agent/agent.mjs" -OutFile (Join-Path $Tmp "agent.mjs")
  # The hash alone only proves the download matches the manifest, and both come from this web app. The
  # signature proves the team's CI built it (ADR 0014): checked with the Agent's own Node, before anything is installed.
  $Utf8 = New-Object Text.UTF8Encoding $false
  [IO.File]::WriteAllText((Join-Path $Tmp "verify.cjs"), @'
${AGENT_VERIFY_JS}'@, $Utf8)
  [IO.File]::WriteAllText((Join-Path $Tmp "agent.pub"), ${publicKey ? `@'\n${publicKey}\n'@` : `""`}, $Utf8)
  $Verified = & $Node (Join-Path $Tmp "verify.cjs") (Join-Path $Tmp "agent.json") (Join-Path $Tmp "agent.mjs") (Join-Path $Tmp "agent.pub") ${allowUnsigned ? 1 : 0} "$env:CLAUDERON_AGENT_KEY_FINGERPRINT"
  if ($LASTEXITCODE -ne 0) { throw "the Agent download was not accepted, so nothing was installed; run this again" }
  Move-Item -Force (Join-Path $Tmp "agent.mjs") $Agent
  Say "$Verified"
} finally {
  Remove-Item -Recurse -Force $Tmp -ErrorAction SilentlyContinue
}

if (-not $env:CLAUDERON_SKIP_PAIR) {
  # gh writes its status to stderr; under "Stop" Windows PowerShell 5.1 turns that into a terminating error.
  $PrevEap = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  gh auth status *> $null
  $GhLoggedIn = ($LASTEXITCODE -eq 0)
  $ErrorActionPreference = $PrevEap
  if (-not $GhLoggedIn) {
    Say "Log in to GitHub (Runs push and open pull requests as you)"
    gh auth login --web --git-protocol https; Check "gh auth login"
  }
  Say "Pairing (your browser opens; press Approve)"
  & $Node $Agent pair $WebUrl --no-start --if-needed; Check "pair"
}

if (-not $env:CLAUDERON_SKIP_SERVICE) {
  Say "Running the Agent whenever you are logged in"
  & $Node $Agent install-service; Check "install-service"
  # The old install: a clone of the repository run with tsx.
  $OldApp = Join-Path $HomeDir "app"
  if (Test-Path (Join-Path $OldApp ".git")) {
    Say "Removing the old install in $OldApp"
    Remove-Item -Recurse -Force $OldApp
  }
}

Say "Checking this computer"
& $Node $Agent doctor --no-fail
Say "Done. Your Machine shows on $WebUrl/machines"
`;
}
