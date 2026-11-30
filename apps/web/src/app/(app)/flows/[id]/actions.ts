"use server";

import type { FlowGraphInput } from "@clauderon/db";
import { saveMyFlow, type SaveFlowOutcome } from "../../../../server/flows";
import { deps, requireOrg, revalidateOrg } from "../../../../server/runtime";

export async function saveFlowAction(flowId: string, graph: FlowGraphInput): Promise<SaveFlowOutcome> {
  const { member, org } = await requireOrg();
  const result = await saveMyFlow(deps(org.id), org, member, flowId, graph);
  await revalidateOrg("/flows");
  return result;
}
