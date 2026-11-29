"use server";

import { revalidatePath } from "next/cache";
import { deps, requireOrg } from "../../../server/runtime";
import { pullRequestStartDialog, startFromPullRequests, type StartPullRequestsInput, type StartResult } from "../../../server/start";

export async function loadPullRequestStartDialog(count: number) {
  const { member, org } = await requireOrg();
  return pullRequestStartDialog(deps(org.id), org, member, count);
}

export async function startPullRequestsAction(input: StartPullRequestsInput): Promise<StartResult> {
  const { member, org } = await requireOrg();
  const result = await startFromPullRequests(deps(org.id), org, member, input);
  revalidatePath("/pull-requests");
  return result;
}
