"use server";

import { revalidatePath } from "next/cache";
import { cloneMyDeletedFlow, restoreMyFlowVersion, type CloneFlowResult, type RestoreOutcome } from "../../../../../server/flows";
import { deps, requireOrg } from "../../../../../server/runtime";

export async function restoreVersionAction(flowId: string, versionId: string): Promise<RestoreOutcome> {
  const { member, org } = await requireOrg();
  const result = await restoreMyFlowVersion(deps(org.id), org, member, flowId, versionId);
  revalidatePath("/flows");
  revalidatePath(`/flows/${flowId}`);
  revalidatePath(`/flows/${flowId}/history`);
  return result;
}

export async function cloneVersionAction(flowId: string, versionId: string): Promise<CloneFlowResult> {
  const { member, org } = await requireOrg();
  const result = await cloneMyDeletedFlow(deps(org.id), org, member, flowId, versionId);
  revalidatePath("/flows");
  return result;
}
