import { redirect } from "next/navigation";
import { Brand } from "../../components/brand";
import { InvitationCard } from "../../components/org-switcher";
import { orgForRequest } from "../../server/access";
import { defaultOrgNameFor, viewSwitcher } from "../../server/orgs";
import { deps, requireMember } from "../../server/runtime";

export const dynamic = "force-dynamic";

const COUNT = ["No team", "A team", "Two teams", "Three teams", "Four teams"];

/** First sign-in with Invitations waiting (ADR 0013): join the teams you work with, or start your own. */
export default async function WelcomePage() {
  const member = await requireMember();
  const { orgs, invitations } = await viewSwitcher(deps(), member);
  if (orgs.length > 0 || invitations.length === 0) {
    const org = await orgForRequest(deps(), member, null);
    redirect(org ? `/o/${org.slug}/tickets` : "/");
  }
  return (
    <div className="welcome">
      <header className="welcome-top">
        <Brand />
        <span className="small">Signed in as {member.email}</span>
      </header>
      <main className="welcome-col">
        <div>
          <h1>{COUNT[invitations.length] ?? `${invitations.length} teams`} invited you</h1>
          <p className="welcome-lede">Join the ones you work with. Every Run you start still happens on your own computer, under your own Claude Code and GitHub logins.</p>
        </div>
        <div className="welcome-list">
          {invitations.map((i) => (
            <InvitationCard key={i.id} invitation={i} from="welcome" />
          ))}
        </div>
        <p className="welcome-fall">
          Not for you? Decline {invitations.length === 1 ? "it" : "them all"} and Clauderon creates <b>{defaultOrgNameFor(member)}</b>, where you&apos;re the Owner and can start on your own.
        </p>
      </main>
    </div>
  );
}
