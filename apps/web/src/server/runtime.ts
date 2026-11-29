import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cache } from "react";
import { ORG_HEADER, orgPath } from "../org-path";
import { systemClock, type GitHubReader } from "@clauderon/core";
import { connect, notifyGatewayCommand, notifyMemberRevoked, parseOperatorEmails, type DbHandle, type Member } from "@clauderon/db";
import { SESSION_COOKIES, memberFromCookies, orgForRequest } from "./access";
import type { AppDeps, OrgContext } from "./deps";
import { appGitHubToken, type GitHubAccessDeps } from "./github-access";
import { GitHubError, gitHubApi, gitHubLogin, withCachedPullRequests } from "./github";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

// One pool per server instance, and one GitHub reader per Organization, kept across hot reloads in development.
const globalForDb = globalThis as unknown as { clauderonDb?: DbHandle; clauderonGitHub?: Map<string, GitHubReader> };

/** GitHub reads outside an Organization have no token to use. */
const noOrgGitHub = gitHubApi(() => Promise.reject(new GitHubError("GitHub: open an organization first.", 0)));

/** The app's dependencies; `orgId` picks whose GitHub token the reads use (ADR 0013). */
export function deps(orgId?: string): AppDeps {
  globalForDb.clauderonDb ??= connect(required("DATABASE_URL"));
  const { db } = globalForDb.clauderonDb;
  const readers = (globalForDb.clauderonGitHub ??= new Map());
  let github = orgId ? readers.get(orgId) : noOrgGitHub;
  if (!github) {
    github = withCachedPullRequests(gitHubApi(() => appGitHubToken(db, orgId!, sessionSecret())));
    readers.set(orgId!, github);
  }
  return {
    db,
    operators: parseOperatorEmails(process.env.OPERATOR_EMAILS),
    clock: systemClock,
    publish: notifyMemberRevoked(db),
    command: notifyGatewayCommand(db),
    github,
  };
}

/** What saving an Organization's GitHub token needs on top of `deps()`. */
export function gitHubAccessDeps(orgId: string): GitHubAccessDeps {
  return { ...deps(orgId), sessionSecret: sessionSecret(), gitHubLogin: (token) => gitHubLogin(token) };
}

/** The web app's public origin (`AUTH_URL`), or the request's own when unset. */
export function webUrl(requestOrigin: string): string {
  return (process.env.AUTH_URL ?? requestOrigin).replace(/\/$/, "");
}

/** The web app's public origin for a page being rendered. */
export async function pageWebUrl(): Promise<string> {
  const h = await headers();
  return webUrl(`${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"}`);
}

/** The Gateway's public WebSocket origin, for browser sockets. */
export function gatewayUrl(): string {
  return (process.env.GATEWAY_URL ?? "ws://localhost:4000").replace(/\/$/, "");
}

export function sessionSecret(): string {
  return required("SESSION_SECRET");
}

/** A path inside this app to return to after sign-in; anything else is dropped. */
export function safeReturnPath(path: string | undefined | null): string | null {
  return path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : null;
}

/** The signed-in Member for a page; sends anyone else to sign in. */
export async function requireMember() {
  const store = await cookies();
  const live = await memberFromCookies(deps(), (name) => store.get(name)?.value);
  if (!live) {
    const hadCookie = SESSION_COOKIES.some((name) => store.has(name));
    redirect(hadCookie ? "/session-ended" : "/sign-in");
  }
  return live.member;
}

/**
 * The signed-in Member and the Organization they work in, with dependencies bound to it
 * (ADR 0013). Until `/o/[slug]` (plan B) that is their first Organization.
 */
export const requireOrg = cache(async (): Promise<{ member: Member; org: OrgContext; deps: AppDeps }> => {
  const member = await requireMember();
  const slug = (await headers()).get(ORG_HEADER);
  const org = await orgForRequest(deps(), member, slug);
  // Not a Member there, or no such Organization: the same answer, so addresses reveal nothing.
  if (!org) notFound();
  return { member, org, deps: deps(org.id) };
});

/** `redirect` to one of the current Organization's pages, written without its /o/<slug> prefix. */
export async function orgRedirect(path: string): Promise<never> {
  const { org } = await requireOrg();
  redirect(orgPath(org.slug, path));
}

/** `revalidatePath` for one of the current Organization's pages. */
export async function revalidateOrg(path: string, type?: "page" | "layout"): Promise<void> {
  const { org } = await requireOrg();
  revalidatePath(orgPath(org.slug, path), type);
}
