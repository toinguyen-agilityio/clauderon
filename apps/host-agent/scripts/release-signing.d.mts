import type { AgentManifest } from "@clauderon/protocol";

export type SignResult = { ok: true; manifest: AgentManifest; fingerprint: string } | { ok: false; reason: string };

export function verifySignedDir(dir: string, publicKeyPem: string, previousPublicKeyPem?: string | null): Promise<SignResult>;

export function signBundleDir(opts: { distDir: string; outDir: string; privateKeyPem: string; publicKeyPem: string; previousPublicKeyPem?: string | null }): Promise<SignResult>;
