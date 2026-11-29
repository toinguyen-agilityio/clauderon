import type { Clock } from "@clauderon/core";
import {
  ensureLandingOrg,
  isOperator,
  landingOrg,
  loadSession,
  membershipBySlug,
  setLastOrg,
  signIn,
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

const context = (m: OrgMembership): OrgContext => ({ id: m.org.id, slug: m.org.slug, name: m.org.name, role: m.role });

/**
 * The Organization a request works in (ADR 0013): the one its address names, which the Member
 * must be in (else null), or without one the Organization they worked in last. Someone in none
 * gets one of their own, unless Invitations wait for them (null: the Welcome page offers them).
 */
export async function orgForRequest(deps: Pick<AccessDeps, "db" | "operators">, member: Pick<Member, "id" | "email" | "name">, slug: string | null): Promise<OrgContext | null> {
  if (slug) {
    const found = await membershipBySlug(deps.db, member.id, slug);
    if (!found) return null;
    await setLastOrg(deps.db, member.id, found.org.id);
    return context(found);
  }
  const landing = (await landingOrg(deps.db, member.id)) ?? ((await ensureLandingOrg(deps.db, member, isOperator(member.email, deps.operators))) && (await landingOrg(deps.db, member.id)));
  return landing ? context(landing) : null;
}
