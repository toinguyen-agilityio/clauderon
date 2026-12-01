// The Agent's version. A bundled Agent (scripts/bundle.mjs) reports
// `<AGENT_VERSION>+<build>`, the build being a hash of its code; one run from
// a checkout with tsx reports `<AGENT_VERSION>-dev` and never updates itself.

export const AGENT_VERSION = "0.6.0";

declare const __AGENT_BUILD__: string | undefined;
declare const __AGENT_SEQ__: number | undefined;
declare const __AGENT_PUBLIC_KEY__: string | undefined;
declare const __OPEN_PR_SCRIPT__: string | undefined;

/** The bundle's build number (seconds), which only grows: an update must be newer (ADR 0014). Null when running from source. */
export const SEQ: number | null = typeof __AGENT_SEQ__ === "number" ? __AGENT_SEQ__ : null;

/** The team's public signing key (PEM) a release build carries. Null in a local build, which takes only an unsigned bundle from localhost and carries no key an attacker could lean on. */
export const PUBLIC_KEY: string | null = typeof __AGENT_PUBLIC_KEY__ === "string" && __AGENT_PUBLIC_KEY__.trim() !== "" ? __AGENT_PUBLIC_KEY__ : null;

/** The bundle's build id, or null when running from source. */
export const BUILD: string | null = typeof __AGENT_BUILD__ === "string" ? __AGENT_BUILD__ : null;

export const VERSION = BUILD ? `${AGENT_VERSION}+${BUILD}` : `${AGENT_VERSION}-dev`;

/** `clauderon-open-pr`, embedded in the bundle; from source it is read from `bin/`. */
export const OPEN_PR_SCRIPT: string | null = typeof __OPEN_PR_SCRIPT__ === "string" ? __OPEN_PR_SCRIPT__ : null;

