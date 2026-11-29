"use server";

import { notFound } from "next/navigation";
import { cancelRunAs, retryAs } from "../../../../server/runs";
import { deps, requireOrg, revalidateOrg } from "../../../../server/runtime";

export type CancelFormState = { error: string | null };

/** Cancel (RUN-8): any Member, any Active Run. */
export async function cancelRunAction(_state: CancelFormState, form: FormData): Promise<CancelFormState> {
  const { member, org } = await requireOrg();
  const runId = String(form.get("runId") ?? "");
  const result = await cancelRunAs(deps(org.id), org, member, runId);
  if (result === "not-found") notFound();
  await revalidateOrg(`/runs/${runId}`);
  await revalidateOrg("/runs");
  await revalidateOrg("/machines", "layout");
  return { error: result.ok ? null : "This Run has already ended." };
}

export type RetryFormState = { error: string | null };

/** Retry from a Node (RUN-7): any Member, a Failed or Interrupted Run. */
export async function retryRunAction(_state: RetryFormState, form: FormData): Promise<RetryFormState> {
  const { member, org } = await requireOrg();
  const runId = String(form.get("runId") ?? "");
  const result = await retryAs(deps(org.id), org, member, runId, String(form.get("nodeId") ?? ""), String(form.get("note") ?? ""));
  if (result === "not-found") notFound();
  await revalidateOrg(`/runs/${runId}`);
  await revalidateOrg("/runs");
  await revalidateOrg("/machines", "layout");
  return { error: result.ok ? null : result.error };
}
