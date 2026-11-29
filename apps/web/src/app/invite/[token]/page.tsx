import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "../../../components/brand";
import { InvitationCard } from "../../../components/org-switcher";
import { memberFromCookies } from "../../../server/access";
import { viewInviteLink } from "../../../server/orgs";
import { deps } from "../../../server/runtime";

export const dynamic = "force-dynamic";

/** An Invitation link (ADR 0013): only the Google account it was made for can answer it. */
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const store = await cookies();
  const live = await memberFromCookies(deps(), (name) => store.get(name)?.value);
  if (!live) redirect(`/sign-in?next=${encodeURIComponent(`/invite/${token}`)}`);
  const view = await viewInviteLink(deps(), live.member, token);

  return (
    <div className="welcome">
      <header className="welcome-top">
        <Brand />
        <span className="small">Signed in as {live.member.email}</span>
      </header>
      <main className="welcome-col">
        {view.status === "ok" ? (
          <>
            <div>
              <h1>{view.invitation.org.name} invited you</h1>
              <p className="welcome-lede">Join to see its Tickets and Flows. Every Run you start still happens on your own computer, under your own logins.</p>
            </div>
            <InvitationCard invitation={view.invitation} from="welcome" />
          </>
        ) : view.status === "other-account" ? (
          <div>
            <h1>This invitation is for another account</h1>
            <p className="welcome-lede">
              It was made for <b>{view.email}</b>. Sign out and sign in with that Google account to accept it, or ask for an invitation to {live.member.email}.
            </p>
            <p>
              <Link href="/">Back to Clauderon</Link>
            </p>
          </div>
        ) : (
          <div>
            <h1>This invitation no longer works</h1>
            <p className="welcome-lede">It was revoked, already answered, or replaced by a newer link. Ask whoever invited you for a new one.</p>
            <p>
              <Link href="/">Back to Clauderon</Link>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
