import type { Clock } from "@clauderon/core";
import {
  addAllowlistEntry,
  isOperator,
  joinLegacyOrg,
  landingOrg,
  loadSession,
  membershipBySlug,
  setLastOrg,
  signIn,
  type AddResult,
  type Db,
  type Member,
  type OrgMembership,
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

const context = (m: OrgMembership): OrgContext => ({ id: m.org.id, slug: m.org.slug, name: m.org.name, role: m.role });

/**
 * The Organization a request works in (ADR 0013): the one its address names, which the Member
 * must be in (else null), or without one the Organization they worked in last. Until open
 * sign-in (plan C), someone with none yet, such as a session opened before the migration,
 * joins the oldest Organization (an Operator as its Owner) on the spot.
 */
export async function orgForRequest(deps: Pick<AccessDeps, "db" | "operators">, member: Pick<Member, "id" | "email">, slug: string | null): Promise<OrgContext | null> {
  if (slug) {
    const found = await membershipBySlug(deps.db, member.id, slug);
    if (!found) return null;
    await setLastOrg(deps.db, member.id, found.org.id);
    return context(found);
  }
  let landing = await landingOrg(deps.db, member.id);
  if (!landing) {
    await joinLegacyOrg(deps.db, member.id, isOperator(member.email, deps.operators) ? "owner" : "member");
    landing = await landingOrg(deps.db, member.id);
  }
  return landing && context(landing);
}

/** The Organization a request without an address works in: the last one worked in. */
export async function currentOrg(deps: Pick<AccessDeps, "db" | "operators">, member: Pick<Member, "id" | "email">): Promise<OrgContext> {
  return (await orgForRequest(deps, member, null))!;
}
