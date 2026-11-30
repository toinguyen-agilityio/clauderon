import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { schema, sql, type Db } from "@clauderon/db";
import { FakeClock, FakeGitHub, createTestDatabase, machineRow, memberRow, membershipRow, orgContext, projectRow, startSampleBatch, ticketRow, type TestDatabase } from "@clauderon/testing";
import { orgForRequest } from "../src/server/access";
import { inviteSomeone, viewInviteLink, viewMembersPage, viewSwitcher } from "../src/server/orgs";
import type { AppDeps, OrgContext } from "../src/server/deps";
import { saveGitHubToken } from "../src/server/github-access";
import { enableRepository } from "../src/server/projects";
import { viewMachines } from "../src/server/machines";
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

  it("refuses an Admin setting the GitHub token: only the Owner does", async () => {
    const ann = await memberRow(db, "ann@example.com");
    expect(await saveGitHubToken(tokenDeps(), as(await orgContext(db), "admin"), ann, "ghp_x")).toBe("not-found");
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

describe("the Machines page", () => {
  it("shows the Machines of the Organization's Members, with only its own Runs in their queues", async () => {
    const acme = await orgContext(db);
    const theirs = await orgContext(db, "owner", "theirs");
    const ann = await memberRow(db, "ann@example.com");
    const eve = await memberRow(db, "eve@example.com");
    await membershipRow(db, ann.id, "member", acme.id);
    await membershipRow(db, ann.id, "member", theirs.id);
    await membershipRow(db, eve.id, "member", theirs.id);
    const mine = await machineRow(db, ann.id);
    await machineRow(db, eve.id);
    const ticket = await ticketRow(db, (await projectRow(db, "other", "web", "main", theirs.id)).id, 1);
    await startSampleBatch(db, ann, mine.id, [ticket.id], deps.clock.now());
    const view = await viewMachines(deps, as(acme, "member"), ann);
    expect(view.machines.map((m) => m.owner.email)).toEqual(["ann@example.com"]);
    expect(view.machines[0]!.queue).toEqual([]);
    expect((await viewMachines(deps, as(theirs, "member"), ann)).machines.find((m) => m.id === mine.id)!.queue).toHaveLength(1);
  });
});

describe("which Organization a request works in", () => {
  it("is the one its address names, only for a Member of it; the same answer for an unknown address", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const acme = await orgContext(db);
    await orgContext(db, "owner", "theirs");
    await membershipRow(db, ann.id, "admin", acme.id);
    expect(await orgForRequest(deps, ann, "acme")).toEqual({ ...acme, role: "admin" });
    expect(await orgForRequest(deps, ann, "theirs")).toBeNull();
    expect(await orgForRequest(deps, ann, "nope")).toBeNull();
  });

  it("without an address: the last one worked in; an Operator with none joins the oldest as Owner; anyone else gets their own", async () => {
    const acme = await orgContext(db);
    const op = await memberRow(db, "op@example.com");
    const ann = await memberRow(db, "ann@example.com", "Ann");
    expect(await orgForRequest(deps, op, null)).toEqual({ ...acme, role: "owner" });
    expect(await orgForRequest(deps, ann, null)).toMatchObject({ name: "Ann's org", slug: "ann", role: "owner" });
  });
});

describe("the Members page and Invitations", () => {
  it("an Admin invites only Members and gets a link only that account can use", async () => {
    const owner = await memberRow(db, "olive@example.com");
    const lan = await memberRow(db, "lan@example.com");
    const acme = await orgContext(db);
    await membershipRow(db, owner.id, "owner", acme.id);
    await membershipRow(db, lan.id, "admin", acme.id);
    const asLan = as(acme, "admin");
    const view = await viewMembersPage(deps, asLan, lan);
    expect(view.inviteRoles).toEqual(["member"]);
    expect(view.canChangeRoles).toBe(false);
    expect(view.members.find((m) => m.id === owner.id)!.canRemove).toBe(false);
    expect(await inviteSomeone(deps, asLan, lan, "https://app.test", "thao@example.com", "admin")).toMatchObject({ ok: false });
    const made = await inviteSomeone(deps, asLan, lan, "https://app.test", "thao@example.com", "member");
    if (!made.ok) throw new Error(made.error);
    const token = made.link.split("/invite/")[1]!;
    const eve = await memberRow(db, "eve@example.com");
    expect(await viewInviteLink(deps, eve, token)).toEqual({ status: "other-account", email: "thao@example.com" });
    const thao = await memberRow(db, "thao@example.com");
    expect(await viewInviteLink(deps, thao, token)).toMatchObject({ status: "ok", invitation: { org: { slug: "acme" } } });
    expect((await viewSwitcher(deps, thao)).invitations).toHaveLength(1);
  });
});
