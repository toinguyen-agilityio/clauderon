import type { OrgRole } from "@clauderon/core";
import Link from "../../../components/org-link";
import { Avatar } from "../../../components/brand";
import { ago } from "../../../components/format";
import { Icon } from "../../../components/icons";
import { viewMembersPage } from "../../../server/orgs";
import { requireOrg } from "../../../server/runtime";
import { MachineStatusChip } from "../machines/machine-parts";
import { CopyInviteLink, InviteDialog, RemoveFromOrg, RevokeInvite, RoleSelect } from "./forms";

export const dynamic = "force-dynamic";

const ROLE_NAME: Record<OrgRole, string> = { owner: "Owner", admin: "Admin", member: "Member" };
const GROUPS: { role: OrgRole; title: string }[] = [
  { role: "owner", title: "Owners" },
  { role: "admin", title: "Admins" },
  { role: "member", title: "Members" },
];

/** The Members page (ADR 0013): the Organization's people by Role, and the Invitations not yet answered. */
export default async function MembersPage() {
  const { member, org, deps } = await requireOrg();
  const view = await viewMembersPage(deps, org, member);
  const now = new Date();
  const count = view.members.length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Members</h1>
          <p className="sub">
            {count === 1 ? "One person works" : `${count} people work`} in {org.name}. Owners decide roles; Admins and Owners invite and remove people.
          </p>
        </div>
        {view.canInvite && <InviteDialog orgName={org.name} roles={view.inviteRoles} />}
      </div>

      {view.invitations.length > 0 && (
        <section className="org-invites" aria-labelledby="inv-h">
          <div className="org-invites-head">
            <h2 id="inv-h">
              {view.invitations.length === 1 ? "1 person hasn't" : `${view.invitations.length} people haven't`} joined yet
            </h2>
            <p className="small">Clauderon doesn&apos;t email invitations. Copy the link and send it yourself; it only works for that Google account.</p>
          </div>
          {view.invitations.map((i) => (
            <div className="org-invite-row" key={i.id}>
              <div className="grow">
                <div className="mono">{i.email}</div>
                <div className="small muted">
                  {ROLE_NAME[i.role]}, invited by {i.invitedByEmail === member.email ? "you" : (i.invitedByName ?? i.invitedByEmail)} {ago(i.createdAt, now)}
                </div>
              </div>
              <CopyInviteLink inviteId={i.id} />
              <RevokeInvite inviteId={i.id} email={i.email} />
            </div>
          ))}
        </section>
      )}

      <section className="card" aria-label="Members">
        <div className="tbl-wrap">
          <table className="tbl org-members">
            <thead>
              <tr>
                <th scope="col">Person</th>
                <th scope="col">Machine</th>
                <th scope="col">Active Runs in {org.name}</th>
                <th scope="col">Role</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            {GROUPS.map(({ role, title }) => {
              const rows = view.members.filter((m) => m.role === role);
              if (rows.length === 0) return null;
              return (
                <tbody key={role}>
                  <tr className="org-group">
                    <th colSpan={5} scope="colgroup">
                      {title} <span>{rows.length}</span>
                    </th>
                  </tr>
                  {rows.map((m) => {
                    const who = m.name ?? m.email;
                    return (
                      <tr key={m.id}>
                        <td>
                          <div className="org-who">
                            <Avatar name={m.name} email={m.email} picture={m.pictureUrl} />
                            <div>
                              <div className="org-name">
                                {m.name ?? <span className="faint">No name yet</span>}
                                {m.you && <span className="mem-you">you</span>}
                              </div>
                              <div className="small faint">{m.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>{m.machine ? <MachineStatusChip connected={m.machine.connected} paired={m.machine.paired} /> : <span className="small faint">Not paired yet</span>}</td>
                        <td>
                          {m.activeRuns > 0 ? (
                            <>
                              <Link href="/runs">
                                {Icon.runs} {m.activeRuns} running
                              </Link>
                              {(m.canRemove || m.you) && <span className="org-held">Can&apos;t {m.you ? "leave" : "be removed"} until these finish</span>}
                            </>
                          ) : (
                            <span className="faint">None</span>
                          )}
                        </td>
                        <td>{view.canChangeRoles ? <RoleSelect memberId={m.id} role={m.role} who={who} /> : <span className="tag">{ROLE_NAME[m.role]}</span>}</td>
                        <td className="actions">
                          {m.you ? <RemoveFromOrg memberId={m.id} who={who} orgName={org.name} leaving /> : m.canRemove ? <RemoveFromOrg memberId={m.id} who={who} orgName={org.name} /> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              );
            })}
          </table>
        </div>
      </section>
    </>
  );
}
