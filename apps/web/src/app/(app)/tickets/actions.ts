"use server";

import { revalidatePath } from "next/cache";
import { syncAllProjects } from "../../../server/projects";
import { deps, requireOrg } from "../../../server/runtime";
import { startDialog, startRuns, type StartInput, type StartResult } from "../../../server/start";

export async function loadStartDialog(ticketIds: string[]) {
  const { member, org } = await requireOrg();
  return startDialog(deps(org.id), org, member, ticketIds);
}

export async function startAction(input: StartInput): Promise<StartResult> {
  const { member, org } = await requireOrg();
  const result = await startRuns(deps(org.id), org, member, input);
  revalidatePath("/tickets");
  return result;
}

/** Pulls GitHub for the Projects not synced in the last minute; true when any Project was synced. */
export async function syncTicketsAction(): Promise<boolean> {
  const { org } = await requireOrg();
  return syncAllProjects(deps(org.id), org);
}
