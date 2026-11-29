import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { addAllowlistEntry, joinLegacyOrg, landingOrg, membershipBySlug, membershipIn, membershipsOf, schema, setLastOrg, signIn, type Db } from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

let test: TestDatabase;
let db: Db;
const operators = ["op@example.com"];
const now = new Date("2026-11-16T09:00:00Z");
const profile = (email: string, emailVerified = true) => ({ email, emailVerified, name: null, picture: null });
const member = async (email: string) => (await db.insert(schema.member).values({ email }).returning())[0]!;
const org = async (slug: string, createdAt: Date) => (await db.insert(schema.organization).values({ slug, name: slug, createdAt }).returning())[0]!;
const roles = async () => (await db.select({ m: schema.membership.memberId, r: schema.membership.role }).from(schema.membership)).map((x) => x.r);

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  await db.execute(sql`truncate member, allowlist_entry, audit_entry, organization cascade`);
});

describe("memberships", () => {
  it("are none for a new Member, and oldest first otherwise", async () => {
    const ann = await member("ann@example.com");
    expect(await membershipsOf(db, ann.id)).toEqual([]);
    const a = await org("a", new Date("2026-01-01"));
    const b = await org("b", new Date("2026-02-01"));
    await db.insert(schema.membership).values({ orgId: b.id, memberId: ann.id, role: "admin", createdAt: new Date("2026-03-01") });
    await db.insert(schema.membership).values({ orgId: a.id, memberId: ann.id, role: "member", createdAt: new Date("2026-04-01") });
    expect((await membershipsOf(db, ann.id)).map((m) => [m.org.slug, m.role])).toEqual([
      ["b", "admin"],
      ["a", "member"],
    ]);
    expect(await membershipIn(db, a.id, ann.id)).toBe("member");
    expect(await membershipIn(db, (await org("c", now)).id, ann.id)).toBeNull();
  });
});

describe("which Organization", () => {
  it("finds a membership by slug only for the Member's own Organizations", async () => {
    const ann = await member("ann@example.com");
    const a = await org("a", new Date("2026-01-01"));
    await org("b", new Date("2026-01-02"));
    await db.insert(schema.membership).values({ orgId: a.id, memberId: ann.id, role: "admin" });
    expect(await membershipBySlug(db, ann.id, "a")).toMatchObject({ org: { slug: "a" }, role: "admin" });
    expect(await membershipBySlug(db, ann.id, "b")).toBeNull();
    expect(await membershipBySlug(db, ann.id, "nope")).toBeNull();
  });

  it("lands on the last Organization worked in, else the first joined", async () => {
    const ann = await member("ann@example.com");
    expect(await landingOrg(db, ann.id)).toBeNull();
    const a = await org("a", new Date("2026-01-01"));
    const b = await org("b", new Date("2026-01-02"));
    await db.insert(schema.membership).values([
      { orgId: a.id, memberId: ann.id, role: "member", createdAt: new Date("2026-03-01") },
      { orgId: b.id, memberId: ann.id, role: "member", createdAt: new Date("2026-03-02") },
    ]);
    expect((await landingOrg(db, ann.id))?.org.slug).toBe("a");
    await setLastOrg(db, ann.id, b.id);
    expect((await landingOrg(db, ann.id))?.org.slug).toBe("b");
    // An Organization left since is skipped.
    await db.delete(schema.membership).where(sql`org_id = ${b.id}`);
    expect((await landingOrg(db, ann.id))?.org.slug).toBe("a");
  });
});

describe("joinLegacyOrg", () => {
  it("creates Agility on an empty database", async () => {
    const ann = await member("ann@example.com");
    expect(await joinLegacyOrg(db, ann.id, "member")).toMatchObject({ name: "Agility", slug: "agility" });
    expect(await roles()).toEqual(["member"]);
  });

  it("joins the oldest Organization, once", async () => {
    const older = await org("older", new Date("2026-01-01"));
    await org("newer", new Date("2026-02-01"));
    const ann = await member("ann@example.com");
    expect((await joinLegacyOrg(db, ann.id, "member")).id).toBe(older.id);
    await joinLegacyOrg(db, ann.id, "member");
    expect(await roles()).toEqual(["member"]);
  });

  it("promotes to Owner but never demotes", async () => {
    const ann = await member("ann@example.com");
    await joinLegacyOrg(db, ann.id, "member");
    await joinLegacyOrg(db, ann.id, "owner");
    expect(await roles()).toEqual(["owner"]);
    await joinLegacyOrg(db, ann.id, "member");
    expect(await roles()).toEqual(["owner"]);
  });
});

describe("signIn and memberships", () => {
  it("makes an allowlisted email a Member of the oldest Organization, even if it never signed in before", async () => {
    await org("agility", new Date("2026-01-01"));
    await addAllowlistEntry(db, "op@example.com", "ann@example.com", operators);
    const result = await signIn(db, profile("ann@example.com"), operators, now);
    expect(result.ok && (await membershipsOf(db, result.member.id)).map((m) => [m.org.slug, m.role])).toEqual([["agility", "member"]]);
  });

  it("makes an Operator its Owner", async () => {
    const result = await signIn(db, profile("op@example.com"), operators, now);
    expect(result.ok && (await membershipsOf(db, result.member.id)).map((m) => m.role)).toEqual(["owner"]);
  });

  it("creates no membership for a refused sign-in", async () => {
    await signIn(db, profile("stranger@example.com"), operators, now);
    expect(await db.select().from(schema.membership)).toEqual([]);
  });
});
