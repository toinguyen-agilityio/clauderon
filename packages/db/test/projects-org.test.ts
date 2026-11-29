import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { enableProject, getGitHubAccess, getProject, getTickets, listProjects, listTicketsWithRuns, removeProject, schema, setGitHubAccess, type Db } from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

// ADR 0013: an Organization sees and changes only its own Projects, Tickets and token.

let test: TestDatabase;
let db: Db;
let a: string;
let b: string;
const repo = { owner: "acme", repo: "web", baseBranch: "main" };
const now = new Date("2026-11-16T09:00:00Z");

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  await db.execute(sql`truncate organization, project, ticket, audit_entry cascade`);
  const orgs = await db.insert(schema.organization).values([{ slug: "a", name: "A" }, { slug: "b", name: "B" }]).returning();
  a = orgs[0]!.id;
  b = orgs[1]!.id;
});

const enable = async (org: string, r = repo) => {
  const result = await enableProject(db, org, "ann@example.com", r);
  if (!result.ok) throw new Error("not enabled");
  return result.project;
};
const ticketOf = async (projectId: string) =>
  (await db.insert(schema.ticket).values({ projectId, number: 1, title: "One", issueState: "open", url: "u", syncedAt: now }).returning())[0]!;

describe("Projects by Organization", () => {
  it("lets the same repository be a Project in two Organizations, once each", async () => {
    const inA = await enable(a);
    await enable(b);
    expect(inA.orgId).toBe(a);
    expect(await enableProject(db, a, "ann@example.com", repo)).toEqual({ ok: false, reason: "exists" });
    expect((await listProjects(db, a)).map((p) => p.orgId)).toEqual([a]);
  });

  it("hides and protects another Organization's Project and Tickets", async () => {
    const ofB = await enable(b);
    const t = await ticketOf(ofB.id);
    expect(await getProject(db, a, ofB.id)).toBeNull();
    expect(await removeProject(db, a, "ann@example.com", ofB.id)).toEqual({ ok: false, reason: "not-found" });
    expect(await getProject(db, b, ofB.id)).not.toBeNull();
    expect(await getTickets(db, a, [t.id])).toEqual([]);
    expect(await listTicketsWithRuns(db, a)).toEqual([]);
    expect(await listTicketsWithRuns(db, b)).toHaveLength(1);
  });

  it("writes the Organization on the audit entry", async () => {
    await enable(a);
    expect((await db.select().from(schema.auditEntry)).map((e) => e.orgId)).toEqual([a]);
  });
});

describe("GitHub token by Organization", () => {
  it("keeps one token per Organization", async () => {
    await setGitHubAccess(db, a, "ann@example.com", { tokenSealed: "s", tokenLast4: "aaaa", login: "bot-a" }, now);
    expect(await getGitHubAccess(db, b)).toBeNull();
    await setGitHubAccess(db, b, "bob@example.com", { tokenSealed: "s", tokenLast4: "bbbb", login: "bot-b" }, now);
    expect((await getGitHubAccess(db, a))?.login).toBe("bot-a");
    expect((await getGitHubAccess(db, b))?.login).toBe("bot-b");
  });
});
