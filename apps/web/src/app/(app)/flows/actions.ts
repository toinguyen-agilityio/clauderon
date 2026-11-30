"use server";

import { cloneMyFlow, createMyFlow, deleteMyFlow, exportMyFlow, importMyFlow, type CreateFlowResult, type ExportFlowResult, type ImportFlowResult } from "../../../server/flows";
import { deps, requireOrg, revalidateOrg } from "../../../server/runtime";
import { flowStartChoices, flowStartDialog, startFromInput, type StartFromInput, type StartResult } from "../../../server/start";
import type { InputType } from "@clauderon/core";

export type FlowFormState = { error: string | null; notice: string | null; /** The Flow a clone just made, so the row can link to it. */ openFlowId: string | null };

export async function flowActionAction(_state: FlowFormState, form: FormData): Promise<FlowFormState> {
  const { member, org } = await requireOrg();
  const flowId = String(form.get("flowId") ?? "");
  const action = String(form.get("action"));
  if (action === "clone") {
    const result = await cloneMyFlow(deps(org.id), org, member, flowId);
    await revalidateOrg("/flows");
    return result.ok ? { error: null, notice: `Created ${result.name}.`, openFlowId: result.flowId } : { error: result.error, notice: null, openFlowId: null };
  }
  if (action === "delete") {
    const result = await deleteMyFlow(deps(org.id), org, member, flowId);
    await revalidateOrg("/flows");
    return result.ok ? { error: null, notice: "Flow deleted.", openFlowId: null } : { error: result.error, notice: null, openFlowId: null };
  }
  return { error: "Unknown action.", notice: null, openFlowId: null };
}

/** Creates an empty Flow for the editor to open; the Member places its Input Node there. */
export async function createFlowAction(name: string): Promise<CreateFlowResult> {
  const { member, org } = await requireOrg();
  const result = await createMyFlow(deps(org.id), org, member, name);
  await revalidateOrg("/flows");
  return result;
}

/** The file for one Flow; the browser turns it into a download. */
export async function exportFlowAction(flowId: string): Promise<ExportFlowResult> {
  const { org } = await requireOrg();
  return exportMyFlow(deps(org.id), org, flowId);
}

/** Creates a Flow of the Member's own from the text of a Flow file. */
export async function importFlowAction(text: string): Promise<ImportFlowResult> {
  const { member, org } = await requireOrg();
  const result = await importMyFlow(deps(org.id), org, member, text);
  await revalidateOrg("/flows");
  await revalidateOrg("/flows/library");
  return result;
}

export async function loadFlowStartAction(flowId: string) {
  const { org } = await requireOrg();
  return flowStartDialog(deps(org.id), org, flowId);
}

export async function loadFlowStartChoicesAction(projectId: string, type: InputType) {
  const { org } = await requireOrg();
  try {
    return { ok: true as const, choices: await flowStartChoices(deps(org.id), org, projectId, type) };
  } catch {
    return { ok: false as const, error: "Could not reach GitHub. Try again." };
  }
}

export async function startFromInputAction(input: StartFromInput): Promise<StartResult> {
  const { member, org } = await requireOrg();
  const result = await startFromInput(deps(org.id), org, member, input);
  await revalidateOrg("/runs");
  return result;
}
