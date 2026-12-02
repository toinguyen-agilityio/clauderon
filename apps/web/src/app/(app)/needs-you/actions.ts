"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import type { HumanAction } from "@clauderon/db";
import { answersFromForm, pendingFromForm } from "../../../server/grill-answers";
import { respondAs } from "../../../server/runs";
import { deps, requireOrg, revalidateOrg } from "../../../server/runtime";

export type RespondFormState = { error: string | null; done: boolean };

/**
 * Approve, Reject or Answer (spec M3 §2, §3, MEM-2) from Needs you or the Run
 * page: any Member. Grill answers arrive as `answer:<id>` and `other:<id>` fields,
 * a question left still open as `pending:<id>`.
 */
export async function respondAction(_state: RespondFormState, form: FormData): Promise<RespondFormState> {
  const { member, org } = await requireOrg();
  const requestId = String(form.get("requestId") ?? "");
  const runId = String(form.get("runId") ?? "");
  const decision = String(form.get("decision") ?? "");
  let action: HumanAction;
  if (decision === "approve") {
    // Approve with edits: each edited input arrives as `edit:<name>`.
    const edits = Object.fromEntries([...form.entries()].flatMap(([key, value]) => (key.startsWith("edit:") && typeof value === "string" ? [[key.slice(5), value]] : [])));
    action = Object.keys(edits).length > 0 ? { decision: "approve", edits } : { decision: "approve" };
  }
  else if (decision === "reject") action = { decision: "reject", feedback: String(form.get("feedback") ?? "") };
  else if (decision === "answer") action = { decision: "answer", answers: answersFromForm(form), pending: pendingFromForm(form) };
  else return { error: "Pick Approve, Reject or Answer.", done: false };

  const result = await respondAs(deps(org.id), org, member, requestId, action);
  if (result === "not-found") notFound();
  await revalidateOrg("/needs-you");
  if (/^[0-9a-f-]{36}$/i.test(runId)) await revalidateOrg(`/runs/${runId}`);
  revalidatePath("/", "layout");
  return result.ok ? { error: null, done: true } : { error: result.error, done: false };
}
