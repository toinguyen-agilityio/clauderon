"use server";

import { notFound } from "next/navigation";
import type { ConfirmState } from "../../../components/confirm";
import { removeGitHubToken, saveGitHubToken } from "../../../server/github-access";
import { canManageProjects, enableRepository, enableableRepositories, removeRepository } from "../../../server/projects";
import { deps, gitHubAccessDeps, requireOrg, revalidateOrg } from "../../../server/runtime";

export type EnableState = { error: string | null };
export type TokenState = { error: string | null; saved: string | null };

const ENABLE_ERRORS = {
  exists: "That repository is already enabled.",
  "not-readable": "The app's token cannot read that repository.",
  "no-branch": "Pick one of the repository's branches.",
} as const;

export async function loadRepositories() {
  const { org } = await requireOrg();
  if (!canManageProjects(org)) notFound();
  try {
    return { repositories: await enableableRepositories(deps(org.id), org), error: null };
  } catch (error) {
    return { repositories: [], error: error instanceof Error ? error.message : String(error) };
  }
}

export async function loadBranches(owner: string, repo: string): Promise<string[]> {
  const { org } = await requireOrg();
  if (!canManageProjects(org)) notFound();
  return deps(org.id).github.listBranches(owner, repo);
}

export async function enableAction(_state: EnableState, form: FormData): Promise<EnableState> {
  const { member, org } = await requireOrg();
  const [owner, repo] = String(form.get("repository") ?? "").split("/");
  const result = await enableRepository(deps(org.id), org, member, { owner: owner ?? "", repo: repo ?? "", baseBranch: String(form.get("baseBranch") ?? "") });
  if (result === "not-found") notFound();
  await revalidateOrg("/projects");
  return { error: result.ok ? null : ENABLE_ERRORS[result.reason] };
}

/** Sets or replaces the Organization's GitHub token (the Owner only, ADR 0010, ADR 0013). */
export async function saveTokenAction(_state: TokenState, form: FormData): Promise<TokenState> {
  const { member, org } = await requireOrg();
  const result = await saveGitHubToken(gitHubAccessDeps(org.id), org, member, String(form.get("token") ?? ""));
  if (result === "not-found") notFound();
  await revalidateOrg("/projects");
  await revalidateOrg("/tickets");
  return result.ok ? { error: null, saved: result.login } : { error: result.error, saved: null };
}

export async function removeTokenAction(): Promise<ConfirmState> {
  const { member, org } = await requireOrg();
  if ((await removeGitHubToken(deps(org.id), org, member)) === "not-found") notFound();
  await revalidateOrg("/projects");
  return { error: null, done: true };
}

export async function removeProjectAction(_state: ConfirmState, form: FormData): Promise<ConfirmState> {
  const { member, org } = await requireOrg();
  const projectId = String(form.get("projectId") ?? "");
  const result = await removeRepository(deps(org.id), org, member, projectId);
  if (result === "not-found") notFound();
  await revalidateOrg("/projects");
  await revalidateOrg("/tickets");
  await revalidateOrg("/runs");
  if (result.ok) return { error: null, done: true };
  if (result.reason === "not-found") return { error: null, done: true };
  const n = result.activeRuns;
  return {
    error: `It still has ${n} Active ${n === 1 ? "Run" : "Runs"}. Cancel ${n === 1 ? "it" : "them"} or wait until ${n === 1 ? "it ends" : "they end"}, then remove again.`,
    runsHref: `/tickets?project=${projectId}`,
  };
}
