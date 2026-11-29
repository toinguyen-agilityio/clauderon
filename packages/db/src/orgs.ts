import { and, asc, eq, sql } from "drizzle-orm";
import type { OrgRole } from "@clauderon/core";
import type { Db } from "./client";
import { attempt, member, membership, organization, run } from "./schema";

// Organizations and memberships (ADR 0013).

export type Organization = typeof organization.$inferSelect;
export type OrgMembership = { org: Organization; role: OrgRole };

/** A Member's Organizations, the one they joined first first. */
export async function membershipsOf(db: Db, memberId: string): Promise<OrgMembership[]> {
  return db
    .select({ org: organization, role: membership.role })
    .from(membership)
    .innerJoin(organization, eq(organization.id, membership.orgId))
    .where(eq(membership.memberId, memberId))
    .orderBy(asc(membership.createdAt), asc(organization.createdAt));
}

export async function membershipIn(db: Db, orgId: string, memberId: string): Promise<OrgRole | null> {
  const [row] = await db
    .select({ role: membership.role })
    .from(membership)
    .where(and(eq(membership.orgId, orgId), eq(membership.memberId, memberId)));
  return row?.role ?? null;
}

/** The Member's Organization with this slug, or null when they are not in it (or it does not exist). */
export async function membershipBySlug(db: Db, memberId: string, slug: string): Promise<OrgMembership | null> {
  const [row] = await db
    .select({ org: organization, role: membership.role })
    .from(membership)
    .innerJoin(organization, eq(organization.id, membership.orgId))
    .where(and(eq(membership.memberId, memberId), eq(organization.slug, slug)));
  return row ?? null;
}

/** The Organization `/` opens: the last one worked in, else the first joined; null with none. */
export async function landingOrg(db: Db, memberId: string): Promise<OrgMembership | null> {
  const all = await membershipsOf(db, memberId);
  const [row] = await db.select({ lastOrgId: member.lastOrgId }).from(member).where(eq(member.id, memberId));
  return all.find((m) => m.org.id === row?.lastOrgId) ?? all[0] ?? null;
}

export async function setLastOrg(db: Db, memberId: string, orgId: string): Promise<void> {
  await db
    .update(member)
    .set({ lastOrgId: orgId })
    .where(and(eq(member.id, memberId), sql`${member.lastOrgId} is distinct from ${orgId}`));
}

/** Whether a Member is in the Organization of a Run: the Gateway's check before it streams a Run or its logs. */
export async function memberSeesRun(db: Db, memberId: string, runId: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(runId)) return false;
  const [row] = await db
    .select({ id: run.id })
    .from(run)
    .innerJoin(membership, and(eq(membership.orgId, run.orgId), eq(membership.memberId, memberId)))
    .where(eq(run.id, runId));
  return Boolean(row);
}

export async function memberSeesAttempt(db: Db, memberId: string, attemptId: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) return false;
  const [row] = await db
    .select({ id: attempt.id })
    .from(attempt)
    .innerJoin(run, eq(run.id, attempt.runId))
    .innerJoin(membership, and(eq(membership.orgId, run.orgId), eq(membership.memberId, memberId)))
    .where(eq(attempt.id, attemptId));
  return Boolean(row);
}

const LEGACY_ORG = { name: "Agility", slug: "agility" };

/**
 * Temporary (until open sign-in, plan C): puts a signed-in Member in the
 * oldest Organization, creating Agility when there is none. `owner` promotes
 * an existing membership; nothing here ever demotes one.
 */
export async function joinLegacyOrg(db: Db, memberId: string, role: OrgRole): Promise<Organization> {
  return db.transaction(async (tx) => {
    let [org] = await tx.select().from(organization).orderBy(asc(organization.createdAt)).limit(1);
    if (!org) {
      await tx.insert(organization).values(LEGACY_ORG).onConflictDoNothing({ target: organization.slug });
      [org] = await tx.select().from(organization).where(eq(organization.slug, LEGACY_ORG.slug));
    }
    await tx
      .insert(membership)
      .values({ orgId: org!.id, memberId, role })
      .onConflictDoUpdate({
        target: [membership.orgId, membership.memberId],
        set: { role: sql`case when excluded.role = 'owner' then 'owner'::org_role else ${membership.role} end` },
      });
    return org!;
  });
}
