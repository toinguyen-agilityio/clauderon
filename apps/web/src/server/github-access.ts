import { can } from "@clauderon/core";
import { getGitHubAccess, removeGitHubAccess, setGitHubAccess, type Db } from "@clauderon/db";
import type { AppDeps, OrgContext, Viewer } from "./deps";
import { GitHubError } from "./github";
import { forgetSyncAttempts, syncAllProjects } from "./projects";
import { seal, unseal } from "./secret-box";

// Each Organization's GitHub token (PRJ-2, ADR 0010, ADR 0013): only its Owner sets,
// replaces or removes it, on the Projects page. It is stored sealed and never shown
// again; the page shows its GitHub login and last four characters.

export type GitHubAccessDeps = AppDeps & {
  /** Seals the stored token (`SESSION_SECRET`). */
  sessionSecret: string;
  /** The GitHub login of a token; throws when GitHub refuses it. */
  gitHubLogin: (token: string) => Promise<string>;
};

/** Only the Owner sets, replaces or removes the token; Admins see whether one is set. */
export const canManageGitHubToken = (org: OrgContext) => can(org.role, "manage-github-token");

export type GitHubAccessView = { login: string; last4: string; setByEmail: string; setAt: Date } | null;

export async function viewGitHubAccess(deps: AppDeps, org: OrgContext): Promise<GitHubAccessView> {
  const access = await getGitHubAccess(deps.db, org.id);
  return access && { login: access.login, last4: access.tokenLast4, setByEmail: access.setByEmail, setAt: access.setAt };
}

/** The token every GitHub read of an Organization uses; throws a message the pages show when it is missing or unreadable. */
export async function appGitHubToken(db: Db, orgId: string, sessionSecret: string): Promise<string> {
  const access = await getGitHubAccess(db, orgId);
  if (!access) throw new GitHubError("GitHub: no token is set. The organization's Owner adds one on the Projects page.", 0);
  const token = unseal(access.tokenSealed, sessionSecret);
  if (!token) throw new GitHubError("GitHub: the saved token cannot be read since SESSION_SECRET changed. The organization's Owner sets it again on the Projects page.", 0);
  return token;
}

export type SaveTokenResult = { ok: true; login: string } | { ok: false; error: string };

/** Checks a token with GitHub, then stores it sealed in place of the Organization's old one. */
export async function saveGitHubToken(deps: GitHubAccessDeps, org: OrgContext, viewer: Viewer, input: string): Promise<SaveTokenResult | "not-found"> {
  if (!canManageGitHubToken(org)) return "not-found";
  const token = input.trim();
  if (!token) return { ok: false, error: "Paste a token." };
  if (/\s/.test(token)) return { ok: false, error: "A token has no spaces or line breaks." };
  let login: string;
  try {
    login = await deps.gitHubLogin(token);
  } catch (error) {
    if (error instanceof GitHubError && error.status === 401) return { ok: false, error: "GitHub refused that token: it is invalid, expired or revoked." };
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
  await setGitHubAccess(deps.db, org.id, viewer.email, { tokenSealed: seal(token, deps.sessionSecret), tokenLast4: token.slice(-4), login }, deps.clock.now());
  // Read every Project again now: a Project that failed under the old token (or none) keeps
  // showing "Could not read from GitHub" until a read succeeds, which used to wait for a
  // Tickets visit. A read that still fails here is a real problem with the new token.
  forgetSyncAttempts();
  await syncAllProjects(deps, org);
  return { ok: true, login };
}

export async function removeGitHubToken(deps: AppDeps, org: OrgContext, viewer: Viewer): Promise<boolean | "not-found"> {
  if (!canManageGitHubToken(org)) return "not-found";
  return removeGitHubAccess(deps.db, org.id, viewer.email);
}
