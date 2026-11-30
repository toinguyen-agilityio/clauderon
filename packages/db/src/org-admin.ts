import { randomBytes } from "node:crypto";
import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { ORG_ROLES, can, isValidOrgSlug, slugifyOrgName, type OrgAction, type OrgRole } from "@clauderon/core";
import type { Db } from "./client";
import { hashToken, normalizeEmail, recordAudit } from "./access";
import { landingOrg, membershipsOf, type Organization } from "./orgs";
import { auditEntry, batch, flow, flowVersion, machine, member, membership, node, orgInvite, organization, project, run, ticket } from "./schema";

// Managing Organizations (ADR 0013): Invitations, the default Organization, Members and their
// Roles, leaving, renaming and deleting. Every check of who may do what is `can` from core.

const ENDED = ["succeeded", "cancelled"] as const;
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Actor = { id: string; email: string; role: OrgRole };

/** What an action on a Member of each Role is called in `can`. */
const INVITE: Record<OrgRole, OrgAction> = { owner: "invite-owner", admin: "invite-admin", member: "invite-member" };
const REMOVE: Record<OrgRole, OrgAction> = { owner: "remove-owner", admin: "remove-admin", member: "remove-member" };

/** A Member's Active Runs in one Organization: what keeps them from leaving or being removed. */
async function activeRunsOf(db: Db, orgId: string, memberId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(run)
    .where(and(eq(run.orgId, orgId), eq(run.starterMemberId, memberId), notInArray(run.state, [...ENDED])));
  return row?.n ?? 0;
}

async function ownerCount(db: Db, orgId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(membership)
    .where(and(eq(membership.orgId, orgId), eq(membership.role, "owner")));
  return row?.n ?? 0;
}

// --- Organizations -----------------------------------------------------------------------

/** `base`, else `base-2`, `base-3`…, the first slug no Organization has; never a reserved word. */
async function freeSlug(db: Db, base: string): Promise<string> {
  const root = isValidOrgSlug(base) ? base : base.length >= 2 ? `${base}-org`.slice(0, 40) : "org";
  const taken = new Set((await db.select({ slug: organization.slug }).from(organization).where(sql`${organization.slug} like ${root + "%"}`)).map((r) => r.slug));
  if (!taken.has(root) && isValidOrgSlug(root)) return root;
  for (let n = 2; ; n++) {
    const candidate = `${root.slice(0, 40 - String(n).length - 1)}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

export type CreateOrgResult = { ok: true; org: Organization } | { ok: false; reason: "name" | "slug" | "slug-taken" };

/** A new Organization with its creator as Owner. */
export async function createOrg(db: Db, creator: { id: string; email: string }, input: { name: string; slug?: string }): Promise<CreateOrgResult> {
  const name = input.name.trim();
  if (!name || name.length > 80) return { ok: false, reason: "name" };
  const slug = input.slug?.trim() || slugifyOrgName(name);
  if (!isValidOrgSlug(slug)) return { ok: false, reason: "slug" };
  return db.transaction(async (tx) => {
    const [org] = await tx.insert(organization).values({ name, slug }).onConflictDoNothing({ target: organization.slug }).returning();
    if (!org) return { ok: false, reason: "slug-taken" } as const;
    await tx.insert(membership).values({ orgId: org.id, memberId: creator.id, role: "owner" });
    await tx.update(member).set({ lastOrgId: org.id }).where(eq(member.id, creator.id));
    await recordAudit(tx, { orgId: org.id, actorEmail: creator.email, action: "org.create", subjectType: "organization", subjectId: org.id, detail: { name, slug } });
    return { ok: true, org } as const;
  });
}

/** `Ann's org` for Ann, `ann's org` without a name: the default Organization's name. */
export function defaultOrgName(person: { name: string | null; email: string }): string {
  const first = person.name?.trim().split(/\s+/)[0] || person.email.split("@")[0]!;
  return `${first}'s org`;
}

/**
 * The Organization a signed-in person lands in when they belong to none (ADR 0013): with
 * Invitations waiting, none (they choose on the Welcome page); else a new Organization of
 * their own. An Operator with none joins the oldest Organization instead, which is how the
 * Operators of a one-team install find their team after the migration: as its Owner when it
 * has none, else as an Admin, since an Organization has exactly one Owner.
 */
export async function ensureLandingOrg(db: Db, person: { id: string; email: string; name: string | null }, isOperator: boolean): Promise<Organization | null> {
  const landing = await landingOrg(db, person.id);
  if (landing) return landing.org;
  if (isOperator) {
    const [oldest] = await db.select().from(organization).orderBy(asc(organization.createdAt)).limit(1);
    if (oldest) {
      const role = (await ownerCount(db, oldest.id)) === 0 ? "owner" : "admin";
      await db.insert(membership).values({ orgId: oldest.id, memberId: person.id, role }).onConflictDoNothing();
      return oldest;
    }
  }
  if ((await invitationsFor(db, person.email)).length > 0) return null;
  const slug = await freeSlug(db, slugifyOrgName(person.email.split("@")[0]!));
  const made = await createOrg(db, person, { name: defaultOrgName(person), slug });
  return made.ok ? made.org : (await landingOrg(db, person.id))?.org ?? null;
}

export type RenameResult = { ok: true; org: Organization } | { ok: false; reason: "not-found" | "name" | "slug" | "slug-taken" };

export async function renameOrg(db: Db, orgId: string, actor: Actor, input: { name: string; slug: string }): Promise<RenameResult> {
  if (!can(actor.role, "rename-org")) return { ok: false, reason: "not-found" };
  const name = input.name.trim();
  const slug = input.slug.trim();
  if (!name || name.length > 80) return { ok: false, reason: "name" };
  if (!isValidOrgSlug(slug)) return { ok: false, reason: "slug" };
  return db.transaction(async (tx) => {
    const [clash] = await tx.select({ id: organization.id }).from(organization).where(and(eq(organization.slug, slug), sql`${organization.id} <> ${orgId}`));
    if (clash) return { ok: false, reason: "slug-taken" } as const;
    const [org] = await tx.update(organization).set({ name, slug }).where(eq(organization.id, orgId)).returning();
    if (!org) return { ok: false, reason: "not-found" } as const;
    await recordAudit(tx, { orgId, actorEmail: actor.email, action: "org.rename", subjectType: "organization", subjectId: orgId, detail: { name, slug } });
    return { ok: true, org } as const;
  });
}

export type OrgSummary = { projects: number; flows: number; tickets: number; runs: number; activeRuns: number; members: number; invitations: number };

/** What deleting an Organization would delete, for its confirm dialog. */
export async function orgSummary(db: Db, orgId: string): Promise<OrgSummary> {
  const count = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
  const n = sql<number>`count(*)::int`;
  return {
    projects: await count(db.select({ n }).from(project).where(eq(project.orgId, orgId))),
    flows: await count(db.select({ n }).from(flow).where(eq(flow.orgId, orgId))),
    tickets: await count(db.select({ n }).from(ticket).innerJoin(project, eq(project.id, ticket.projectId)).where(eq(project.orgId, orgId))),
    runs: await count(db.select({ n }).from(run).where(eq(run.orgId, orgId))),
    activeRuns: await count(db.select({ n }).from(run).where(and(eq(run.orgId, orgId), notInArray(run.state, [...ENDED])))),
    members: await count(db.select({ n }).from(membership).where(eq(membership.orgId, orgId))),
    invitations: await count(db.select({ n }).from(orgInvite).where(eq(orgInvite.orgId, orgId))),
  };
}

export type DeleteOrgResult = { ok: true } | { ok: false; reason: "not-found" | "confirm" | "active-runs"; activeRuns?: number };

/**
 * Deletes an Organization for good, with everything in it (ADR 0013). Only an Owner, who types
 * its name to confirm; refused while any of its Runs is Active. Members' Machines are kept.
 * The audit entry goes to the app-level log, since the Organization's own log goes with it.
 */
export async function deleteOrg(db: Db, orgId: string, actor: Actor, typedName: string): Promise<DeleteOrgResult> {
  if (!can(actor.role, "delete-org")) return { ok: false, reason: "not-found" };
  return db.transaction(async (tx) => {
    const [org] = await tx.select().from(organization).where(eq(organization.id, orgId)).for("update");
    if (!org) return { ok: false, reason: "not-found" } as const;
    if (typedName.trim() !== org.name) return { ok: false, reason: "confirm" } as const;
    const [active] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(run)
      .where(and(eq(run.orgId, orgId), notInArray(run.state, [...ENDED])));
    if ((active?.n ?? 0) > 0) return { ok: false, reason: "active-runs", activeRuns: active!.n } as const;
    // Runs take their Attempts, logs, Outputs, requests and attachments with them.
    await tx.delete(run).where(eq(run.orgId, orgId));
    await tx.delete(batch).where(eq(batch.orgId, orgId));
    const projects = await tx.select({ id: project.id }).from(project).where(eq(project.orgId, orgId));
    if (projects.length > 0) await tx.delete(ticket).where(inArray(ticket.projectId, projects.map((p) => p.id)));
    await tx.delete(project).where(eq(project.orgId, orgId));
    await tx.delete(flowVersion).where(eq(flowVersion.orgId, orgId));
    await tx.delete(flow).where(eq(flow.orgId, orgId)); // placements and edges go with them
    await tx.delete(node).where(eq(node.orgId, orgId));
    await tx.delete(auditEntry).where(eq(auditEntry.orgId, orgId));
    await tx.delete(organization).where(eq(organization.id, orgId)); // memberships, Invitations, the token cascade
    await recordAudit(tx, { actorEmail: actor.email, action: "org.delete", subjectType: "organization", subjectId: orgId, detail: { name: org.name, slug: org.slug } });
    return { ok: true } as const;
  });
}

// --- Members -----------------------------------------------------------------------------

export type OrgMemberRow = {
  id: string;
  email: string;
  name: string | null;
  pictureUrl: string | null;
  role: OrgRole;
  joinedAt: Date;
  lastSignInAt: Date | null;
  machine: { id: string; connected: boolean; paired: boolean; claudeLoggedIn: boolean; ghLoggedIn: boolean } | null;
  /** Active Runs this Member started in this Organization. */
  activeRuns: number;
};

/** An Organization's Members, Owners first, then by name. */
export async function listOrgMembers(db: Db, orgId: string): Promise<OrgMemberRow[]> {
  const rows = await db
    .select({
      id: member.id,
      email: member.email,
      name: member.name,
      pictureUrl: member.pictureUrl,
      role: membership.role,
      joinedAt: membership.createdAt,
      lastSignInAt: member.lastSignInAt,
      machineId: machine.id,
      connected: machine.connected,
      claudeLoggedIn: machine.claudeLoggedIn,
      ghLoggedIn: machine.ghLoggedIn,
      tokenHash: machine.tokenHash,
      activeRuns: sql<number>`(select count(*)::int from run where run.org_id = ${orgId} and run.starter_member_id = "member"."id" and run.state not in ('succeeded', 'cancelled'))`,
    })
    .from(membership)
    .innerJoin(member, eq(member.id, membership.memberId))
    .leftJoin(machine, eq(machine.memberId, member.id))
    .where(eq(membership.orgId, orgId));
  const rank = (r: OrgRole) => ORG_ROLES.indexOf(r);
  return rows
    .map(({ machineId, connected, tokenHash, claudeLoggedIn, ghLoggedIn, ...r }) => ({
      ...r,
      machine: machineId ? { id: machineId, connected: Boolean(connected), paired: tokenHash !== null, claudeLoggedIn: Boolean(claudeLoggedIn), ghLoggedIn: Boolean(ghLoggedIn) } : null,
    }))
    .sort((a, b) => rank(a.role) - rank(b.role) || (a.name ?? a.email).localeCompare(b.name ?? b.email));
}

export type MemberChangeResult =
  | { ok: true }
  | { ok: false; reason: "not-found" | "last-owner" }
  | { ok: false; reason: "active-runs"; activeRuns: number };

/**
 * Only the Owner changes Roles. An Organization has exactly one Owner: making someone else
 * Owner hands ownership over, and the old Owner becomes an Admin; the Owner's own Role
 * changes only that way.
 */
export async function changeRole(db: Db, orgId: string, actor: Actor, memberId: string, role: OrgRole): Promise<MemberChangeResult> {
  if (!can(actor.role, "change-roles") || !isUuid(memberId) || !ORG_ROLES.includes(role)) return { ok: false, reason: "not-found" };
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(membership).where(and(eq(membership.orgId, orgId), eq(membership.memberId, memberId))).for("update");
    if (!current) return { ok: false, reason: "not-found" } as const;
    if (current.role === role) return { ok: true } as const;
    if (current.role === "owner" && (await ownerCount(tx, orgId)) <= 1) return { ok: false, reason: "last-owner" } as const;
    if (role === "owner") {
      // Step down first: the index allows one Owner per Organization.
      const [was] = await tx
        .update(membership)
        .set({ role: "admin" })
        .where(and(eq(membership.orgId, orgId), eq(membership.memberId, actor.id), eq(membership.role, "owner")))
        .returning();
      if (!was) return { ok: false, reason: "not-found" } as const;
      await recordAudit(tx, { orgId, actorEmail: actor.email, action: "member.role", subjectType: "member", subjectId: actor.id, detail: { from: "owner", to: "admin" } });
    }
    await tx.update(membership).set({ role }).where(and(eq(membership.orgId, orgId), eq(membership.memberId, memberId)));
    await recordAudit(tx, { orgId, actorEmail: actor.email, action: "member.role", subjectType: "member", subjectId: memberId, detail: { from: current.role, to: role } });
    return { ok: true } as const;
  });
}

/**
 * Removes a Member from an Organization, or lets a Member leave it (`memberId` their own).
 * Refused while they have Active Runs there and for the last Owner; Admins remove Members only.
 * Their Machine, Runs and audit entries stay.
 */
export async function removeFromOrg(db: Db, orgId: string, actor: Actor, memberId: string): Promise<MemberChangeResult> {
  if (!isUuid(memberId)) return { ok: false, reason: "not-found" };
  return db.transaction(async (tx) => {
    const [target] = await tx.select().from(membership).where(and(eq(membership.orgId, orgId), eq(membership.memberId, memberId))).for("update");
    if (!target) return { ok: false, reason: "not-found" } as const;
    const leaving = memberId === actor.id;
    if (!leaving && !can(actor.role, REMOVE[target.role])) return { ok: false, reason: "not-found" } as const;
    if (target.role === "owner" && (await ownerCount(tx, orgId)) <= 1) return { ok: false, reason: "last-owner" } as const;
    const activeRuns = await activeRunsOf(tx, orgId, memberId);
    if (activeRuns > 0) return { ok: false, reason: "active-runs", activeRuns } as const;
    await tx.delete(membership).where(and(eq(membership.orgId, orgId), eq(membership.memberId, memberId)));
    await tx.update(member).set({ lastOrgId: null }).where(and(eq(member.id, memberId), eq(member.lastOrgId, orgId)));
    await recordAudit(tx, { orgId, actorEmail: actor.email, action: leaving ? "member.leave" : "member.remove", subjectType: "member", subjectId: memberId, detail: { role: target.role } });
    return { ok: true } as const;
  });
}

// --- Invitations -------------------------------------------------------------------------

export type Invitation = typeof orgInvite.$inferSelect;
export type InvitationView = { id: string; email: string; role: OrgRole; invitedByEmail: string; invitedByName: string | null; createdAt: Date; org: { id: string; name: string; slug: string } };

const invitationColumns = {
  id: orgInvite.id,
  email: orgInvite.email,
  role: orgInvite.role,
  invitedByEmail: orgInvite.invitedByEmail,
  invitedByName: sql<string | null>`(select name from member where member.email = ${orgInvite.invitedByEmail})`,
  createdAt: orgInvite.createdAt,
  org: { id: organization.id, name: organization.name, slug: organization.slug },
};

/** A new token for an Invitation link; only its hash is stored. */
const newToken = () => randomBytes(18).toString("base64url");

export type InviteResult = { ok: true; invitation: Invitation; token: string } | { ok: false; reason: "not-found" | "email" | "member" };

/**
 * Invites an email address to an Organization with a Role (ADR 0013): the app sends nothing; the
 * returned token makes the link to send. Inviting the same address again replaces the old
 * Invitation and its link. The Owner invites Admins and Members, Admins only Members; nobody
 * invites an Owner, since an Organization has exactly one.
 */
export async function inviteToOrg(db: Db, orgId: string, actor: Actor, rawEmail: string, role: OrgRole): Promise<InviteResult> {
  if (!ORG_ROLES.includes(role) || !can(actor.role, INVITE[role])) return { ok: false, reason: "not-found" };
  const email = normalizeEmail(rawEmail);
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, reason: "email" };
  return db.transaction(async (tx) => {
    const [already] = await tx
      .select({ id: member.id })
      .from(membership)
      .innerJoin(member, eq(member.id, membership.memberId))
      .where(and(eq(membership.orgId, orgId), eq(member.email, email)));
    if (already) return { ok: false, reason: "member" } as const;
    const token = newToken();
    const values = { orgId, email, role, tokenHash: hashToken(token), invitedByEmail: actor.email, createdAt: new Date() };
    const [invitation] = await tx
      .insert(orgInvite)
      .values(values)
      .onConflictDoUpdate({ target: [orgInvite.orgId, orgInvite.email], set: { role, tokenHash: values.tokenHash, invitedByEmail: actor.email, createdAt: values.createdAt } })
      .returning();
    await recordAudit(tx, { orgId, actorEmail: actor.email, action: "invite.create", subjectType: "invite", subjectId: invitation!.id, detail: { email, role } });
    return { ok: true, invitation: invitation!, token } as const;
  });
}

/** A fresh link for an Invitation, since only a hash of the old one was kept; the old link stops working. */
export async function renewInviteLink(db: Db, orgId: string, actor: Actor, inviteId: string): Promise<{ ok: true; token: string } | { ok: false; reason: "not-found" }> {
  if (!isUuid(inviteId)) return { ok: false, reason: "not-found" };
  const [invitation] = await db.select().from(orgInvite).where(and(eq(orgInvite.id, inviteId), eq(orgInvite.orgId, orgId)));
  if (!invitation || !can(actor.role, INVITE[invitation.role])) return { ok: false, reason: "not-found" };
  const token = newToken();
  await db.update(orgInvite).set({ tokenHash: hashToken(token) }).where(eq(orgInvite.id, inviteId));
  return { ok: true, token };
}

export async function revokeInvite(db: Db, orgId: string, actor: Actor, inviteId: string): Promise<boolean> {
  if (!isUuid(inviteId)) return false;
  const [invitation] = await db.select().from(orgInvite).where(and(eq(orgInvite.id, inviteId), eq(orgInvite.orgId, orgId)));
  if (!invitation || !can(actor.role, INVITE[invitation.role])) return false;
  await db.transaction(async (tx) => {
    await tx.delete(orgInvite).where(eq(orgInvite.id, inviteId));
    await recordAudit(tx, { orgId, actorEmail: actor.email, action: "invite.revoke", subjectType: "invite", subjectId: inviteId, detail: { email: invitation.email, role: invitation.role } });
  });
  return true;
}

/** An Organization's Invitations waiting for an answer, newest first. */
export async function listOrgInvites(db: Db, orgId: string): Promise<InvitationView[]> {
  return db
    .select(invitationColumns)
    .from(orgInvite)
    .innerJoin(organization, eq(organization.id, orgInvite.orgId))
    .where(eq(orgInvite.orgId, orgId))
    .orderBy(sql`${orgInvite.createdAt} desc`);
}

/** The Invitations waiting for one email address, oldest first. */
export async function invitationsFor(db: Db, rawEmail: string): Promise<InvitationView[]> {
  return db
    .select(invitationColumns)
    .from(orgInvite)
    .innerJoin(organization, eq(organization.id, orgInvite.orgId))
    .where(eq(orgInvite.email, normalizeEmail(rawEmail)))
    .orderBy(asc(orgInvite.createdAt));
}

/** The Invitation a link names, whoever opens it; the page then checks the email. */
export async function invitationByToken(db: Db, token: string): Promise<InvitationView | null> {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) return null;
  const [row] = await db
    .select(invitationColumns)
    .from(orgInvite)
    .innerJoin(organization, eq(organization.id, orgInvite.orgId))
    .where(eq(orgInvite.tokenHash, hashToken(token)));
  return row ?? null;
}

export type AnswerResult = { ok: true; org: { id: string; name: string; slug: string } } | { ok: false; reason: "not-found" };

/** Joins with an Invitation made for the person's own email; it is used up either way. */
export async function acceptInvite(db: Db, person: { id: string; email: string }, inviteId: string): Promise<AnswerResult> {
  if (!isUuid(inviteId)) return { ok: false, reason: "not-found" };
  return db.transaction(async (tx) => {
    const [invitation] = await tx
      .select()
      .from(orgInvite)
      .where(and(eq(orgInvite.id, inviteId), eq(orgInvite.email, normalizeEmail(person.email))))
      .for("update");
    if (!invitation) return { ok: false, reason: "not-found" } as const;
    const [org] = await tx.select().from(organization).where(eq(organization.id, invitation.orgId));
    // An Invitation as Owner from before the one-Owner rule joins as an Admin.
    const role = invitation.role === "owner" ? "admin" : invitation.role;
    await tx.insert(membership).values({ orgId: invitation.orgId, memberId: person.id, role }).onConflictDoNothing();
    await tx.delete(orgInvite).where(eq(orgInvite.id, inviteId));
    await tx.update(member).set({ lastOrgId: invitation.orgId }).where(eq(member.id, person.id));
    await recordAudit(tx, { orgId: invitation.orgId, actorEmail: person.email, action: "invite.accept", subjectType: "member", subjectId: person.id, detail: { role } });
    return { ok: true, org: { id: org!.id, name: org!.name, slug: org!.slug } } as const;
  });
}

export async function declineInvite(db: Db, person: { email: string }, inviteId: string): Promise<boolean> {
  if (!isUuid(inviteId)) return false;
  return db.transaction(async (tx) => {
    const [gone] = await tx
      .delete(orgInvite)
      .where(and(eq(orgInvite.id, inviteId), eq(orgInvite.email, normalizeEmail(person.email))))
      .returning();
    if (!gone) return false;
    await recordAudit(tx, { orgId: gone.orgId, actorEmail: normalizeEmail(person.email), action: "invite.decline", subjectType: "invite", subjectId: inviteId, detail: { role: gone.role } });
    return true;
  });
}

/** Whether someone has no Organization at all yet; used to send them to the Welcome page. */
export async function hasNoOrg(db: Db, memberId: string): Promise<boolean> {
  return (await membershipsOf(db, memberId)).length === 0;
}

