import { and, asc, eq, sql } from "drizzle-orm";
import type { OrgRole } from "@clauderon/core";
import type { Db } from "./client";
import { membership, organization } from "./schema";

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
