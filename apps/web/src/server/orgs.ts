import { can, ORG_ROLES, type OrgRole } from "@clauderon/core";
import {
  acceptInvite,
  changeRole,
  createOrg,
  declineInvite,
  defaultOrgName,
  deleteOrg,
  ensureLandingOrg,
  invitationByToken,
  invitationsFor,
  inviteToOrg,
  isOperator,
  listOrgInvites,
  listOrgMembers,
  membershipsOf,
  orgSummary,
  removeFromOrg,
  renameOrg,
  renewInviteLink,
  revokeInvite,
  type Actor,
  type InvitationView,
  type OrgMemberRow,
} from "@clauderon/db";
import type { AppDeps, OrgContext, Viewer } from "./deps";

// Organizations in the web app (ADR 0013): the switcher, the Welcome page, Invitations, the
// Members page and Settings. The rules live in @clauderon/db and @clauderon/core; this module
// turns their results into what the pages show.

const actorOf = (org: OrgContext, viewer: Viewer): Actor => ({ id: viewer.id, email: viewer.email, role: org.role });

/** The name the Organization of someone's own would get. */
export const defaultOrgNameFor = (person: { name: string | null; email: string }) => defaultOrgName(person);

/** The link an Invitation's token makes; the app sends nothing, the inviter shares it. */
export const inviteLink = (origin: string, token: string) => `${origin}/invite/${token}`;

export type SwitcherView = {
  orgs: { id: string; name: string; slug: string; role: OrgRole }[];
  invitations: InvitationView[];
};

/** The switcher: the viewer's Organizations and the Invitations waiting for them. */
export async function viewSwitcher(deps: Pick<AppDeps, "db">, viewer: Viewer): Promise<SwitcherView> {
  const [orgs, invitations] = await Promise.all([membershipsOf(deps.db, viewer.id), invitationsFor(deps.db, viewer.email)]);
  return { orgs: orgs.map((m) => ({ id: m.org.id, name: m.org.name, slug: m.org.slug, role: m.role })), invitations };
}

export type ActionResult = { ok: true; slug?: string } | { ok: false; error: string };

export async function acceptInvitation(deps: Pick<AppDeps, "db">, viewer: Viewer, inviteId: string): Promise<ActionResult> {
  const result = await acceptInvite(deps.db, viewer, inviteId);
  return result.ok ? { ok: true, slug: result.org.slug } : { ok: false, error: "That invitation is gone: it was revoked or already answered." };
}

/** Declines; someone left with no Organization and no Invitation gets one of their own. */
export async function declineInvitation(deps: Pick<AppDeps, "db" | "operators">, viewer: Viewer & { name: string | null }, inviteId: string): Promise<ActionResult> {
  await declineInvite(deps.db, viewer, inviteId);
  const landing = await ensureLandingOrg(deps.db, viewer, isOperator(viewer.email, deps.operators));
  return { ok: true, slug: landing?.slug };
}

export type InviteLinkView = { status: "ok"; invitation: InvitationView } | { status: "other-account"; email: string } | { status: "gone" };

/** What `/invite/<token>` shows: only the invited Google account may answer it. */
export async function viewInviteLink(deps: Pick<AppDeps, "db">, viewer: Viewer, token: string): Promise<InviteLinkView> {
  const invitation = await invitationByToken(deps.db, token);
  if (!invitation) return { status: "gone" };
  if (invitation.email !== viewer.email.toLowerCase()) return { status: "other-account", email: invitation.email };
  return { status: "ok", invitation };
}

const NEW_ORG_ERRORS = {
  name: "Give the organization a name of at most 80 characters.",
  slug: "Use 2 to 40 lowercase letters, numbers and dashes, not starting or ending with a dash.",
  "slug-taken": "Another organization already uses that address. Pick another.",
} as const;

export async function createMyOrg(deps: Pick<AppDeps, "db">, viewer: Viewer, input: { name: string; slug: string }): Promise<ActionResult> {
  const made = await createOrg(deps.db, viewer, input);
  return made.ok ? { ok: true, slug: made.org.slug } : { ok: false, error: NEW_ORG_ERRORS[made.reason] };
}

// --- Members page ----------------------------------------------------------------------------

export type MembersPageView = {
  members: (OrgMemberRow & { you: boolean; canRemove: boolean })[];
  invitations: InvitationView[];
  canInvite: boolean;
  canChangeRoles: boolean;
  /** The Roles the viewer may invite. */
  inviteRoles: OrgRole[];
  viewerId: string;
};

/** The Members columns a Member can sort by. */
export const MEMBER_SORTS = ["member", "status", "signin", "machine"] as const;

type SortableMember = { name: string | null; email: string; invited: boolean; lastSignInAt: Date | null; machine: { paired: boolean; connected: boolean } | null };

/** Machine state, offline first when ascending: no Machine, not paired, offline, online. */
const machineRank = (m: SortableMember["machine"]) => (!m ? 0 : !m.paired ? 1 : m.connected ? 3 : 2);

export const memberSortKeys = {
  member: (r: SortableMember) => r.name ?? r.email,
  status: (r: SortableMember) => Number(r.invited),
  signin: (r: SortableMember) => r.lastSignInAt,
  machine: (r: SortableMember) => machineRank(r.machine),
};

const REMOVE = { owner: "remove-owner", admin: "remove-admin", member: "remove-member" } as const;
const INVITE = { owner: "invite-owner", admin: "invite-admin", member: "invite-member" } as const;

export async function viewMembersPage(deps: Pick<AppDeps, "db">, org: OrgContext, viewer: Viewer): Promise<MembersPageView> {
  const canInvite = can(org.role, "invite-member");
  const [rows, invitations] = await Promise.all([listOrgMembers(deps.db, org.id), canInvite ? listOrgInvites(deps.db, org.id) : Promise.resolve([])]);
  return {
    members: rows.map((m) => ({ ...m, you: m.id === viewer.id, canRemove: m.id !== viewer.id && can(org.role, REMOVE[m.role]) })),
    invitations,
    canInvite,
    canChangeRoles: can(org.role, "change-roles"),
    inviteRoles: ORG_ROLES.filter((r) => can(org.role, INVITE[r])).reverse(),
    viewerId: viewer.id,
  };
}

const INVITE_ERRORS = {
  "not-found": "You can't invite with that role.",
  email: "Enter a full email address, like name@example.com.",
  member: "That person is already in this organization.",
} as const;

export type InviteOutcome = { ok: true; email: string; role: OrgRole; link: string } | { ok: false; error: string };

export async function inviteSomeone(deps: Pick<AppDeps, "db">, org: OrgContext, viewer: Viewer, origin: string, email: string, role: OrgRole): Promise<InviteOutcome> {
  const made = await inviteToOrg(deps.db, org.id, actorOf(org, viewer), email, role);
  return made.ok ? { ok: true, email: made.invitation.email, role, link: inviteLink(origin, made.token) } : { ok: false, error: INVITE_ERRORS[made.reason] };
}

/** A new link to copy for an Invitation (only a hash of the old one was kept, so the old link stops working). */
export async function copyInviteLink(deps: Pick<AppDeps, "db">, org: OrgContext, viewer: Viewer, origin: string, inviteId: string): Promise<{ ok: true; link: string } | { ok: false; error: string }> {
  const renewed = await renewInviteLink(deps.db, org.id, actorOf(org, viewer), inviteId);
  return renewed.ok ? { ok: true, link: inviteLink(origin, renewed.token) } : { ok: false, error: "That invitation is gone." };
}

export async function revokeInvitation(deps: Pick<AppDeps, "db">, org: OrgContext, viewer: Viewer, inviteId: string): Promise<boolean> {
  return revokeInvite(deps.db, org.id, actorOf(org, viewer), inviteId);
}

const blocked = (reason: "not-found" | "last-owner" | "active-runs", activeRuns = 0, leaving = false) =>
  reason === "last-owner"
    ? leaving
      ? "You're the Owner. Make someone else the Owner first."
      : "An organization has exactly one Owner. Make someone else the Owner to hand it over."
    : reason === "active-runs"
      ? `${leaving ? "You have" : "They have"} ${activeRuns} active ${activeRuns === 1 ? "Run" : "Runs"} here. Cancel ${activeRuns === 1 ? "it" : "them"} or wait until ${activeRuns === 1 ? "it ends" : "they end"}.`
      : "You can't do that.";

export async function setRole(deps: Pick<AppDeps, "db">, org: OrgContext, viewer: Viewer, memberId: string, role: OrgRole): Promise<ActionResult> {
  const result = await changeRole(deps.db, org.id, actorOf(org, viewer), memberId, role);
  return result.ok ? { ok: true } : { ok: false, error: blocked(result.reason) };
}

export async function removeSomeone(deps: Pick<AppDeps, "db">, org: OrgContext, viewer: Viewer, memberId: string): Promise<ActionResult> {
  const result = await removeFromOrg(deps.db, org.id, actorOf(org, viewer), memberId);
  return result.ok ? { ok: true } : { ok: false, error: blocked(result.reason, "activeRuns" in result ? result.activeRuns : 0, memberId === viewer.id) };
}

// --- Settings --------------------------------------------------------------------------------

export async function viewSettings(deps: Pick<AppDeps, "db">, org: OrgContext) {
  return { org, summary: await orgSummary(deps.db, org.id), canRename: can(org.role, "rename-org"), canDelete: can(org.role, "delete-org") };
}

export async function renameMyOrg(deps: Pick<AppDeps, "db">, org: OrgContext, viewer: Viewer, input: { name: string; slug: string }): Promise<ActionResult> {
  const result = await renameOrg(deps.db, org.id, actorOf(org, viewer), input);
  if (result.ok) return { ok: true, slug: result.org.slug };
  return { ok: false, error: result.reason === "not-found" ? "Only the Owner renames an organization." : NEW_ORG_ERRORS[result.reason] };
}

export async function deleteMyOrg(deps: Pick<AppDeps, "db">, org: OrgContext, viewer: Viewer, typedName: string): Promise<ActionResult> {
  const result = await deleteOrg(deps.db, org.id, actorOf(org, viewer), typedName);
  if (result.ok) return { ok: true };
  if (result.reason === "confirm") return { ok: false, error: `Type ${org.name} exactly to confirm.` };
  if (result.reason === "active-runs") return { ok: false, error: `${result.activeRuns} ${result.activeRuns === 1 ? "Run is" : "Runs are"} still active here. Cancel them or wait until they end.` };
  return { ok: false, error: "Only the Owner deletes an organization." };
}
