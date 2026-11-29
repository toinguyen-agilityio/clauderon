"use server";

import { ORG_ROLES, type OrgRole } from "@clauderon/core";
import type { ConfirmState } from "../../../components/confirm";
import { copyInviteLink, inviteSomeone, removeSomeone, revokeInvitation, setRole, type InviteOutcome } from "../../../server/orgs";
import { pageWebUrl, requireOrg, revalidateOrg } from "../../../server/runtime";

// The Members page (ADR 0013): Invitations, Roles, removing Members.

const roleOf = (value: FormDataEntryValue | null): OrgRole => (ORG_ROLES.includes(value as OrgRole) ? (value as OrgRole) : "member");

export type InviteState = { result: InviteOutcome | null };

export async function inviteAction(_state: InviteState, form: FormData): Promise<InviteState> {
  const { member, org, deps } = await requireOrg();
  const result = await inviteSomeone(deps, org, member, await pageWebUrl(), String(form.get("email") ?? ""), roleOf(form.get("role")));
  if (result.ok) await revalidateOrg("/members");
  return { result };
}

/** A fresh link for an Invitation; copying makes the earlier link stop working. */
export async function copyLinkAction(inviteId: string): Promise<{ ok: true; link: string } | { ok: false; error: string }> {
  const { member, org, deps } = await requireOrg();
  return copyInviteLink(deps, org, member, await pageWebUrl(), inviteId);
}

export async function revokeAction(_state: ConfirmState, form: FormData): Promise<ConfirmState> {
  const { member, org, deps } = await requireOrg();
  await revokeInvitation(deps, org, member, String(form.get("inviteId") ?? ""));
  await revalidateOrg("/members");
  return { error: null, done: true };
}

export async function roleAction(memberId: string, role: string): Promise<{ error: string | null }> {
  const { member, org, deps } = await requireOrg();
  const result = await setRole(deps, org, member, memberId, roleOf(role));
  await revalidateOrg("/members");
  return { error: result.ok ? null : result.error };
}

export async function removeAction(_state: ConfirmState, form: FormData): Promise<ConfirmState> {
  const { member, org, deps } = await requireOrg();
  const memberId = String(form.get("memberId") ?? "");
  const result = await removeSomeone(deps, org, member, memberId);
  await revalidateOrg("/members");
  return result.ok ? { error: null, done: true } : { error: result.error, runsHref: `/runs` };
}
