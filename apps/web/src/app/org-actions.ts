"use server";

import { redirect } from "next/navigation";
import { acceptInvitation, createMyOrg, declineInvitation } from "../server/orgs";
import { deps, requireMember } from "../server/runtime";

// Answering Invitations and creating Organizations (ADR 0013), from the switcher, the
// Welcome page and an invitation link. None needs an Organization to be open.

export type OrgFormState = { error: string | null };

/** Joins and opens the Organization; with `to: "stay"` (the switcher) it still opens it. */
export async function acceptAction(_state: OrgFormState, form: FormData): Promise<OrgFormState> {
  const member = await requireMember();
  const result = await acceptInvitation(deps(), member, String(form.get("inviteId") ?? ""));
  if (!result.ok) return { error: result.error };
  redirect(`/o/${result.slug}/tickets`);
}

/** Declines; on the Welcome page with nothing left, opens the person's own new Organization. */
export async function declineAction(_state: OrgFormState, form: FormData): Promise<OrgFormState> {
  const member = await requireMember();
  const result = await declineInvitation(deps(), member, String(form.get("inviteId") ?? ""));
  if (form.get("from") === "welcome") redirect(result.ok && result.slug ? `/o/${result.slug}/tickets` : "/welcome");
  return { error: null };
}

export async function createOrgAction(_state: OrgFormState, form: FormData): Promise<OrgFormState> {
  const member = await requireMember();
  const result = await createMyOrg(deps(), member, { name: String(form.get("name") ?? ""), slug: String(form.get("slug") ?? "").trim().toLowerCase() });
  if (!result.ok) return { error: result.error };
  redirect(`/o/${result.slug}/tickets`);
}
