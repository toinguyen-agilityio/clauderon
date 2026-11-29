import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { landingOrg, membershipBySlug, membershipIn, membershipsOf, schema, setLastOrg, type Db } from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

let test: TestDatabase;
let db: Db;
const now = new Date("2026-11-16T09:00:00Z");
const member = async (email: string) => (await db.insert(schema.member).values({ email }).returning())[0]!;
const org = async (slug: string, createdAt: Date) => (await db.insert(schema.organization).values({ slug, name: slug, createdAt }).returning())[0]!;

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

