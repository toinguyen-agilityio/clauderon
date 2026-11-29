import { redirect } from "next/navigation";
import { isOrgPage } from "../org-path";
import { orgForRequest } from "../server/access";
import { deps, requireMember } from "../server/runtime";

export const dynamic = "force-dynamic";

/**
 * `/` and old addresses (`/?to=/runs/1`) open the Organization the Member worked in last
 * (ADR 0013), on Tickets unless the old address named another page.
 */
export default async function Home({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const member = await requireMember();
  const { to } = await searchParams;
  const org = await orgForRequest(deps(), member, null);
  // Invitations wait and no Organization yet: the Welcome page offers them.
  if (!org) redirect("/welcome");
  redirect(`/o/${org.slug}${to && to.startsWith("/") && isOrgPage(to) ? to : "/tickets"}`);
}
