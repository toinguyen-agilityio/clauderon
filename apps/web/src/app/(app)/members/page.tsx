import type { OrgRole } from "@clauderon/core";
import Link from "../../../components/org-link";
import { Avatar } from "../../../components/brand";
import { ago, formatTime } from "../../../components/format";
import { Icon } from "../../../components/icons";
import { tagColor } from "../../../components/state-pill";
import { SortButton, SortHeader } from "../../../components/sort-header";
import { parseSort, sortRows } from "../../../components/sorting";
import { MEMBER_SORTS, memberSortKeys, viewMembersPage, type MembersPageView } from "../../../server/orgs";
import { requireOrg } from "../../../server/runtime";
import { MachineStatusChip } from "../machines/machine-parts";
import { CopyInviteLink, InviteDialog, RemoveFromOrg, RevokeInvite, RoleSelect } from "./forms";

export const dynamic = "force-dynamic";

const ROLE_NAME: Record<OrgRole, string> = { owner: "Owner", admin: "Admin", member: "Member" };

type Person = MembersPageView["members"][number];
type Invite = MembersPageView["invitations"][number];
/** One row of the table: a Member of the Organization, or an Invitation not yet answered. */
type Row =
  | ({ kind: "member"; invited: false } & Person)
  | ({ kind: "invite"; invited: true; name: null; pictureUrl: null; lastSignInAt: null; machine: null } & Omit<Invite, "org">);

function MachineCell({ machine }: { machine: Person["machine"] }) {
  if (!machine) return <span className="faint small">No Machine yet</span>;
  const missing = machine.paired ? [!machine.claudeLoggedIn && "Claude Code", !machine.ghLoggedIn && "gh"].filter(Boolean) : [];
  return (
    <>
      <Link href={`/machines/${machine.id}`} className="members-machine-link">
        <MachineStatusChip connected={machine.connected} paired={machine.paired} />
      </Link>
      {missing.length > 0 && <span className="mem-missing small">{missing.join(" and ")} not logged in</span>}
    </>
  );
}

/** The Members page (ADR 0013): the Organization's people and the Invitations not yet answered. */
export default async function MembersPage({ searchParams }: { searchParams: Promise<{ sort?: string; dir?: string }> }) {
  const { member, org, deps } = await requireOrg();
  const sort = parseSort(await searchParams, MEMBER_SORTS);
  const view = await viewMembersPage(deps, org, member);
  const now = new Date();
  const online = view.members.filter((m) => m.machine?.connected).length;
  const rows = sortRows<Row>(
    [
      ...view.members.map((m) => ({ ...m, kind: "member" as const, invited: false as const })),
      ...view.invitations.map(({ org: _org, ...i }) => ({ ...i, kind: "invite" as const, invited: true as const, name: null, pictureUrl: null, lastSignInAt: null, machine: null })),
    ],
    sort,
    memberSortKeys,
  );

  const memberRow = (m: Extract<Row, { kind: "member" }>) => {
    const who = m.name ?? m.email;
    return (
      <tr key={m.id} className="tk-row tone-ok mem-row" style={{ "--c": tagColor(m.email) } as React.CSSProperties}>
        <td className="tk-stub mem-stub">
          <Avatar name={m.name} email={m.email} picture={m.pictureUrl} />
        </td>
        <td>
          <div className="members-id">
            <span className="members-name">
              {m.name ?? <span className="faint">No name yet</span>}
              {m.you && <span className="mem-you">you</span>}
              {(!view.canChangeRoles || m.role === "owner") && <span className={`tag${m.role === "owner" ? " mem-owner" : ""}`}>{ROLE_NAME[m.role]}</span>}
            </span>
            <span className="mono faint">{m.email}</span>
          </div>
        </td>
        <td className="nowrap">
          <span className="pill ok" title="A Member of this organization">
            Active
          </span>
          <div className="mem-sub">
            {m.lastSignInAt ? <span title={formatTime(m.lastSignInAt)}>Signed in {ago(m.lastSignInAt, now)}</span> : "Never signed in"}
          </div>
        </td>
        <td>
          <div className="members-machine">
            <MachineCell machine={m.machine} />
            {m.machine && m.activeRuns > 0 && (
              <Link className="members-runs" href={`/runs?machine=${m.machine.id}`} title={`Open ${who}'s Runs`}>
                {Icon.runs}
                {m.activeRuns} active {m.activeRuns === 1 ? "Run" : "Runs"}
              </Link>
            )}
            {m.activeRuns > 0 && (m.canRemove || m.you) && <span className="org-held">Can&apos;t {m.you ? "leave" : "be removed"} until these finish</span>}
          </div>
        </td>
        <td className="actions">
          <div className="row members-actions">
            {view.canChangeRoles && m.role !== "owner" && <RoleSelect memberId={m.id} role={m.role} who={who} orgName={org.name} />}
            {m.you ? <RemoveFromOrg memberId={m.id} who={who} orgName={org.name} leaving /> : m.canRemove ? <RemoveFromOrg memberId={m.id} who={who} orgName={org.name} /> : null}
          </div>
        </td>
      </tr>
    );
  };

  const inviteRow = (i: Extract<Row, { kind: "invite" }>) => (
    <tr key={i.id} className="tk-row tone-wait mem-row" style={{ "--c": tagColor(i.email) } as React.CSSProperties}>
      <td className="tk-stub mem-stub">
        <Avatar name={null} email={i.email} picture={null} />
      </td>
      <td>
        <div className="members-id">
          <span className="members-name">
            <span className="faint">Not joined yet</span>
            <span className={`tag${i.role === "owner" ? " mem-owner" : ""}`}>{ROLE_NAME[i.role]}</span>
          </span>
          <span className="mono faint">{i.email}</span>
        </div>
      </td>
      <td className="nowrap">
        <span className="pill wait" title="Invited; the link works only for this Google account">
          Invited
        </span>
        <div className="mem-sub">
          <span title={formatTime(i.createdAt)}>
            By {i.invitedByEmail === member.email ? "you" : (i.invitedByName ?? i.invitedByEmail)} {ago(i.createdAt, now)}
          </span>
        </div>
      </td>
      <td>
        <span className="faint small">No Machine yet</span>
      </td>
      <td className="actions">
        <div className="row members-actions">
          <CopyInviteLink inviteId={i.id} />
          <RevokeInvite inviteId={i.id} email={i.email} />
        </div>
      </td>
    </tr>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Members</h1>
          <p className="sub">
            Everyone in {org.name}, and the Machine their Runs run on.{" "}
            {view.canInvite ? "Clauderon doesn't email invitations: copy the link and send it yourself." : "The Owner and Admins invite and remove people."}
          </p>
        </div>
      </div>

      <section className="tk-board" aria-label="Members">
        <div className="tk-toolbar members-head">
          <h2 className="mem-count">
            Team <span className="n">{view.members.length}</span>
            <span className="mem-online">
              <i aria-hidden />
              {online} online
            </span>
          </h2>
          {view.canInvite && (
            <div className="tk-tools">
              <InviteDialog orgName={org.name} roles={view.inviteRoles} />
            </div>
          )}
        </div>
        <div className="tbl-wrap">
          <table className="tbl tk-table members">
            <thead>
              <tr>
                <th className="tk-stub">
                  <span className="sr-only">Photo</span>
                </th>
                <SortHeader column="member" label="Member" />
                <th aria-label="Status, and last sign-in">
                  <div className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                    <SortButton column="status" label="Status" />
                    <SortButton column="signin" label="Last sign-in" first="desc" />
                  </div>
                </th>
                <SortHeader column="machine" label="Machine" />
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>{rows.map((r) => (r.kind === "member" ? memberRow(r) : inviteRow(r)))}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}
