"use server";

import { needsYouCount } from "../../server/runs";
import { tourFacts, type TourFacts } from "../../server/tour";
import { deps, requireOrg } from "../../server/runtime";

/** The Needs you badge, refreshed by the shell without reloading the page. */
export async function needsYouAction(): Promise<number> {
  const { org } = await requireOrg();
  return needsYouCount(deps(org.id), org);
}

/** The Member's setup, for the guided tour's prerequisite checks. */
export async function tourFactsAction(): Promise<TourFacts> {
  const { member, org } = await requireOrg();
  return tourFacts(deps(org.id), org, member);
}
