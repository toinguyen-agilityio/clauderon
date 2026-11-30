"use server";

import { cloneMyDeletedFlow, restoreMyFlowVersion, type CloneFlowResult, type RestoreOutcome } from "../../../../../server/flows";
import { deps, requireOrg, revalidateOrg } from "../../../../../server/runtime";

export async function restoreVersionAction(flowId: string, versionId: string): Promise<RestoreOutcome> {
  const { member, org } = await requireOrg();
  const result = await restoreMyFlowVersion(deps(org.id), org, member, flowId, versionId);
  await revalidateOrg("/flows");
  await revalidateOrg(`/flows/${flowId}`);
  await revalidateOrg(`/flows/${flowId}/history`);
  return result;
}

export async function cloneVersionAction(flowId: string, versionId: string): Promise<CloneFlowResult> {
  const { member, org } = await requireOrg();
  const result = await cloneMyDeletedFlow(deps(org.id), org, member, flowId, versionId);
  await revalidateOrg("/flows");
  return result;
}
