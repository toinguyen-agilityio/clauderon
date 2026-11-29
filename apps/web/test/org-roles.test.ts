import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { schema, sql, type Db } from "@clauderon/db";
import { FakeClock, FakeGitHub, createTestDatabase, machineRow, memberRow, membershipRow, orgContext, projectRow, startSampleBatch, ticketRow, type TestDatabase } from "@clauderon/testing";
import { currentOrg } from "../src/server/access";
import type { AppDeps, OrgContext } from "../src/server/deps";
import { saveGitHubToken } from "../src/server/github-access";
import { enableRepository } from "../src/server/projects";
import { viewRuns } from "../src/server/runs";

// ADR 0013: in an Organization, its Roles decide what a Member may do; the Operator flag does not.

let test: TestDatabase;
let db: Db;
let deps: AppDeps;
let github: FakeGitHub;
const as = (org: OrgContext, role: OrgContext["role"]): OrgContext => ({ ...org, role });

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  await db.execute(sql`truncate organization, member, machine, project, ticket, batch, run, audit_entry, flow, flow_version, node, github_access cascade`);
  github = new FakeGitHub();
  github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
  deps = { db, operators: ["op@example.com"], clock: new FakeClock(), publish: () => {}, command: async () => {}, github };
});

const repo = { owner: "acme", repo: "web", baseBranch: "main" };
const tokenDeps = () => ({ ...deps, sessionSecret: "s".repeat(32), gitHubLogin: async () => "bot" });

describe("Roles in an Organization", () => {
  it("lets an Admin enable a Project in their Organization", async () => {
    const ann = await memberRow(db, "ann@example.com");
    expect(await enableRepository(deps, as(await orgContext(db), "admin"), ann, repo)).toMatchObject({ ok: true });
  });

  it("refuses a Member enabling a Project or setting the GitHub token", async () => {
    const bob = await memberRow(db, "bob@example.com");
    const org = as(await orgContext(db), "member");
    expect(await enableRepository(deps, org, bob, repo)).toBe("not-found");
    expect(await saveGitHubToken(tokenDeps(), org, bob, "ghp_x")).toBe("not-found");
    expect(await db.select().from(schema.project)).toEqual([]);
  });

  it("refuses an Operator who is only a Member there: Roles decide Organization work", async () => {
    const op = await memberRow(db, "op@example.com");
    expect(await enableRepository(deps, as(await orgContext(db), "member"), op, repo)).toBe("not-found");
  });

  it("shows a Member only their Organization's Runs", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    const theirs = await orgContext(db, "owner", "theirs");
    const ticket = await ticketRow(db, (await projectRow(db, "other", "web", "main", theirs.id)).id, 1);
    await startSampleBatch(db, ann, machine.id, [ticket.id], deps.clock.now());
    expect((await viewRuns(deps, as(await orgContext(db), "member"), {}, 1)).rows).toEqual([]);
    expect((await viewRuns(deps, theirs, {}, 1)).rows).toHaveLength(1);
  });
});

describe("currentOrg", () => {
  it("is the Member's first Organization, with their Role", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const acme = await orgContext(db);
    await membershipRow(db, ann.id, "admin", acme.id);
    expect(await currentOrg(deps, ann)).toEqual({ ...acme, role: "admin" });
  });

  it("puts someone with no Organization yet (a session from before the migration) in the oldest one; an Operator as its Owner", async () => {
    const acme = await orgContext(db);
    const op = await memberRow(db, "op@example.com");
    const ann = await memberRow(db, "ann@example.com");
    expect(await currentOrg(deps, op)).toEqual({ ...acme, role: "owner" });
    expect(await currentOrg(deps, ann)).toEqual({ ...acme, role: "member" });
  });
});
