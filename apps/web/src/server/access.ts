import type { Clock } from "@clauderon/core";
import {
  addAllowlistEntry,
  isOperator,
  joinLegacyOrg,
  loadSession,
  membershipsOf,
  signIn,
  type AddResult,
  type Db,
  type Member,
  type Publish,
} from "@clauderon/db";
import type { OrgContext } from "./deps";

// The app's access rules as plain functions over the database, so tests drive
// them directly (spec "test seam") and pages, actions and routes stay thin.

export const SESSION_COOKIES = ["__Secure-authjs.session-token", "authjs.session-token"] as const;

export type AccessDeps = { db: Db; operators: readonly string[]; clock: Clock; publish: Publish };

export type GoogleSignIn = { email?: string | null; email_verified?: boolean | null; name?: string | null; picture?: string | null };

/** The Auth.js signIn callback: allowed, or the reason to show access denied. */
export async function checkGoogleSignIn(
  deps: Pick<AccessDeps, "db" | "operators" | "clock">,
  profile: GoogleSignIn | undefined,
): Promise<{ ok: true } | { ok: false; email: string | null }> {
  if (!profile?.email) return { ok: false, email: null };
  const result = await signIn(
    deps.db,
    { email: profile.email, emailVerified: profile.email_verified === true, name: profile.name ?? null, picture: profile.picture ?? null },
    deps.operators,
    deps.clock.now(),
  );
  return result.ok ? { ok: true } : { ok: false, email: profile.email };
}

/** The signed-in Member for a request's cookies, re-checking the allowlist. */
export async function memberFromCookies(deps: Pick<AccessDeps, "db" | "operators" | "clock">, read: (name: string) => string | undefined) {
  for (const name of SESSION_COOKIES) {
    const token = read(name);
    if (token) return loadSession(deps.db, token, deps.operators, deps.clock.now());
  }
  return null;
}

/** Adding an email is the Operator's (MEM-4); removing one is `removeMember`, which also removes the Machine. */
export async function addToAllowlist(deps: AccessDeps, actor: Member, email: string): Promise<AddResult | "not-found"> {
  if (!isOperator(actor.email, deps.operators)) return "not-found";
  return addAllowlistEntry(deps.db, actor.email, email, deps.operators);
}

/**
 * The Organization a signed-in Member works in (ADR 0013): their first one. Until open
 * sign-in (plan C), someone with none yet, such as a session opened before the migration,
 * joins the oldest Organization (an Operator as its Owner) on the spot.
 */
export async function currentOrg(deps: Pick<AccessDeps, "db" | "operators">, member: Pick<Member, "id" | "email">): Promise<OrgContext> {
  let [first] = await membershipsOf(deps.db, member.id);
  if (!first) {
    await joinLegacyOrg(deps.db, member.id, isOperator(member.email, deps.operators) ? "owner" : "member");
    [first] = await membershipsOf(deps.db, member.id);
  }
  return { id: first!.org.id, slug: first!.org.slug, name: first!.org.name, role: first!.role };
}
