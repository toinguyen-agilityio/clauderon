import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import {
  createSession,
  endMemberAccess,
  endSession,
  loadSession,
  schema,
  signIn,
  type Db,
} from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

let test: TestDatabase;
let db: Db;
const operators = ["op@example.com"];
const now = new Date("2026-11-16T09:00:00Z");
const later = (hours: number) => new Date(now.getTime() + hours * 3_600_000);
const profile = (email: string, emailVerified = true) => ({ email, emailVerified, name: "Ann", picture: null });

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  await db.execute(sql`truncate member, allowlist_entry, audit_entry cascade`);
});

describe("signIn", () => {
  it("T0-10: an Operator email always gets in and creates the Member", async () => {
    const result = await signIn(db, profile("Op@Example.com"), operators, now);
    expect(result).toMatchObject({ ok: true, member: { email: "op@example.com", name: "Ann" } });
  });

  it("T0-10: an unverified Google email is refused", async () => {
    expect(await signIn(db, profile("op@example.com", false), operators, now)).toEqual({ ok: false, reason: "unverified" });
  });

  it("lets any verified Google account in, without an allowlist (ADR 0013)", async () => {
    expect(await signIn(db, profile("stranger@example.com"), operators, now)).toMatchObject({ ok: true, member: { email: "stranger@example.com" } });
  });

  it("updates the Member on every sign-in", async () => {
    await signIn(db, profile("ann@example.com"), operators, now);
    const second = await signIn(db, { ...profile("ann@example.com"), name: "Ann B" }, operators, later(1));
    expect(second).toMatchObject({ ok: true, member: { name: "Ann B", lastSignInAt: later(1) } });
    expect(await db.select().from(schema.member)).toHaveLength(1);
  });
});

describe("sessions", () => {
  it("lasts 24 hours and ends on sign out", async () => {
    const signedIn = await signIn(db, profile("op@example.com"), operators, now);
    if (!signedIn.ok) throw new Error("expected sign-in");
    const created = await createSession(db, signedIn.member.id, "token-1", now);
    expect(created.expiresAt).toEqual(later(24));

    expect(await loadSession(db, "token-1", operators, later(23))).toMatchObject({ member: { email: "op@example.com" } });
    expect(await loadSession(db, "token-1", operators, later(25))).toBeNull();

    await endSession(db, "token-1", later(1));
    expect(await loadSession(db, "token-1", operators, later(2))).toBeNull();
  });

  it("never stores the token itself", async () => {
    const signedIn = await signIn(db, profile("op@example.com"), operators, now);
    if (!signedIn.ok) throw new Error("expected sign-in");
    await createSession(db, signedIn.member.id, "plain-token-value", now);
    const rows = await db.select().from(schema.session);
    expect(JSON.stringify(rows)).not.toContain("plain-token-value");
  });

  it("endMemberAccess ends every session of the Member", async () => {
    const signedIn = await signIn(db, profile("op@example.com"), operators, now);
    if (!signedIn.ok) throw new Error("expected sign-in");
    await createSession(db, signedIn.member.id, "a", now);
    await createSession(db, signedIn.member.id, "b", now);
    await endMemberAccess(db, "op@example.com", later(1), () => {});
    const open = await db.select().from(schema.session).where(sql`ended_at is null`);
    expect(open).toEqual([]);
  });
});
