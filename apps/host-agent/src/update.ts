import { createHash } from "node:crypto";
import { rename, writeFile } from "node:fs/promises";
import { isLocalWebUrl, verifyAgentManifest, type AgentManifest } from "@clauderon/protocol";

// The Agent updating itself (ADR 0007, signed in ADR 0014): after connecting, a bundled Agent
// asks the web app which bundle it serves; when that differs and no Node is running, it checks
// the bundle's signature against the public key built into this Agent, downloads it, checks its
// SHA-256, replaces its own file and restarts. A bundle is taken only when it is signed by the
// team's key and newer than this one, so whoever controls the web app's server can neither
// serve their own code nor an old bundle with a known bug. Every Machine so runs what the
// team's CI built and signed.

export type UpdateOptions = {
  webUrl: string;
  current: string;
  /** This bundle's build number (the `seq` of its manifest), or null for a build without one. */
  currentSeq: number | null;
  /** The public key (PEM) this Agent was built with, or null for a build without one. */
  publicKey: string | null;
  /** The bundle file this Agent runs from, replaced in place. */
  target: string;
  http?: typeof fetch;
};

export type UpdateResult = { updated: false; reason: string } | { updated: true; version: string };

const sha256 = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");

/** Fetches the manifest; null when the web app serves no bundle or cannot be reached. */
export async function latestAgent(webUrl: string, http: typeof fetch = fetch): Promise<AgentManifest | null> {
  try {
    const res = await http(`${webUrl.replace(/\/$/, "")}/agent/agent.json`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    const body = (await res.json()) as Partial<AgentManifest>;
    if (typeof body.version !== "string" || typeof body.sha256 !== "string") return null;
    return {
      version: body.version,
      sha256: body.sha256,
      size: Number(body.size) || 0,
      ...(typeof body.seq === "number" ? { seq: body.seq } : {}),
      ...(typeof body.signature === "string" ? { signature: body.signature } : {}),
    };
  } catch {
    return null;
  }
}

/**
 * Why a manifest may not be installed, or null when it may: signed by the key this Agent carries
 * and newer than the running bundle. The one exception is a dev build, which carries no key: it
 * takes an unsigned bundle from a web app on localhost. An Agent that carries the team's key
 * never does, whatever address it is given, since that address comes from the Gateway.
 */
export function refuseManifest(latest: AgentManifest, opts: Pick<UpdateOptions, "webUrl" | "currentSeq" | "publicKey">): string | null {
  const unsignedDev = latest.signature === undefined && !opts.publicKey && isLocalWebUrl(opts.webUrl);
  if (!unsignedDev) {
    if (!opts.publicKey) return "this Agent has no signing key to check an update with";
    if (latest.signature === undefined) return "the update is not signed";
    if (!verifyAgentManifest(opts.publicKey, latest)) return "the update's signature is not valid";
  }
  if (latest.seq !== undefined && opts.currentSeq !== null && latest.seq <= opts.currentSeq) return "the update is not newer than this Agent";
  return null;
}

/** Downloads and installs the web app's bundle when it is another, signed, newer version. Never throws. */
export async function updateAgent(opts: UpdateOptions): Promise<UpdateResult> {
  const http = opts.http ?? fetch;
  const latest = await latestAgent(opts.webUrl, http);
  if (!latest) return { updated: false, reason: "the web app serves no Agent bundle" };
  if (latest.version === opts.current) return { updated: false, reason: "up to date" };
  // Before the download: the signature covers the hash, so nothing unsigned is fetched or kept.
  const refused = refuseManifest(latest, opts);
  if (refused) return { updated: false, reason: refused };
  try {
    const res = await http(`${opts.webUrl.replace(/\/$/, "")}/agent/agent.mjs`, { signal: AbortSignal.timeout(120_000) });
    if (!res.ok) return { updated: false, reason: `download failed (${res.status})` };
    const data = new Uint8Array(await res.arrayBuffer());
    if (sha256(data) !== latest.sha256) return { updated: false, reason: "the download does not match its SHA-256" };
    // Replace atomically: a half-written file must never be what the service starts.
    const tmp = `${opts.target}.new`;
    await writeFile(tmp, data);
    await rename(tmp, opts.target);
    return { updated: true, version: latest.version };
  } catch (error) {
    return { updated: false, reason: error instanceof Error ? error.message : String(error) };
  }
}
