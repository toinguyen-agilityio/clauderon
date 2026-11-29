"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { deleteMyOrg, removeSomeone, renameMyOrg } from "../../../server/orgs";
import { requireOrg } from "../../../server/runtime";

// Organization settings (ADR 0013): rename, leave, delete.

export type SettingsState = { error: string | null; saved?: boolean };

export async function renameAction(_state: SettingsState, form: FormData): Promise<SettingsState> {
  const { member, org, deps } = await requireOrg();
  const result = await renameMyOrg(deps, org, member, { name: String(form.get("name") ?? ""), slug: String(form.get("slug") ?? "").trim().toLowerCase() });
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  // A new address: the old one no longer opens this Organization.
  if (result.slug !== org.slug) redirect(`/o/${result.slug}/settings`);
  return { error: null, saved: true };
}

export async function leaveAction(_state: SettingsState): Promise<SettingsState> {
  const { member, org, deps } = await requireOrg();
  const result = await removeSomeone(deps, org, member, member.id);
  if (!result.ok) return { error: result.error };
  redirect("/");
}

export async function deleteAction(_state: SettingsState, form: FormData): Promise<SettingsState> {
  const { member, org, deps } = await requireOrg();
  const result = await deleteMyOrg(deps, org, member, String(form.get("confirm") ?? ""));
  if (!result.ok) return { error: result.error };
  redirect("/");
}
