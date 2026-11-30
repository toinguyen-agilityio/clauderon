import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { attachmentsOfRun, createPairing, hashToken, openAttachment, schema, sql, type Db, type GatewayCommand } from "@clauderon/db";
import {
  FakeClock,
  FakeGitHub,
  createTestDatabase,
  machineRow,
  memberRow as anyMemberRow,
  membershipRow,
  projectRow,
  sampleFlowId,
  startSampleBatch,
  ticketRow,
  orgContext,
  type TestDatabase,
} from "@clauderon/testing";
import type { AppDeps, OrgContext } from "../src/server/deps";
import {
  approveMyPairing,
  checkMyLogins,
  lookUpPairing,
  removeMachine,
  setMyMachineSettings,
  updateMyAgent,
  viewMachine,
  viewMachines,
} from "../src/server/machines";
import { enableRepository, enableableRepositories, removeRepository, syncAllProjects } from "../src/server/projects";
import { cancelRunAs, parsePullRequestTab, viewPullRequests, viewRun, viewRuns } from "../src/server/runs";
import { pullRequestStartDialog, startDialog, startFromForm, startFromInput, startFromPullRequests, startRuns } from "../src/server/start";
import { listParam, pickProject, ticketViewParam, viewTickets } from "../src/server/tickets";
import { parsePaging } from "../src/components/paging";

let test: TestDatabase;
let db: Db;
/** The Organization the tests work in: Acme, as an Owner unless a test says otherwise. */
let org: OrgContext;
/** A Member of Acme, the Organization these tests work in. */
const memberRow = async (database: Db, email: string, name: string | null = null) => {
  const m = await anyMemberRow(database, email, name);
  await membershipRow(database, m.id, "member", org.id);
  return m;
};
let deps: AppDeps;
let commands: GatewayCommand[];
let github: FakeGitHub;

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  org = await orgContext(db);
  await db.execute(sql`truncate member, machine, pairing, project, ticket, batch, run, attempt, output, audit_entry, flow, flow_version, node cascade`);
  commands = [];
  github = new FakeGitHub();
  deps = {
    db,
    operators: [],
    clock: new FakeClock(),
    publish: () => {},
    command: async (c) => void commands.push(c),
    github,
  };
});

const actions = async () => (await db.select().from(schema.auditEntry)).map((a) => a.action);

describe("Machines (ADR 0006)", () => {
  /** A pending pairing an Agent asked for; its code is what the Member types. */
  async function pendingCode(token = "agent-token", hostname = "ann-laptop") {
    const result = await createPairing(db, { tokenHash: hashToken(token), hostname, os: "darwin", arch: "arm64" }, deps.clock.now());
    if (!result.ok) throw new Error(result.reason);
    return result.pairing.code;
  }

  it("Look up shows which computer a code belongs to; Approve pairs it as my Machine with 2 Slots", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const code = await pendingCode();
    expect(await lookUpPairing(deps, ann, `${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase())).toEqual({
      ok: true,
      pairing: { code: `${code.slice(0, 4)}-${code.slice(4)}`, hostname: "ann-laptop", os: "darwin", arch: "arm64", expiresAt: expect.any(Date), replaces: null },
    });
    const approved = await approveMyPairing(deps, ann, code);
    expect(approved).toEqual({ ok: true, machineId: expect.any(String) });
    expect((await db.select().from(schema.machine))[0]).toMatchObject({ memberId: ann.id, hostname: "ann-laptop", slots: 2, tokenHash: hashToken("agent-token") });
    // A first pairing has no old Agent to disconnect.
    expect(commands).toEqual([]);
    expect(await actions()).toEqual(["machine.pair"]);
  });

  it("an unknown or expired code is refused with what to do", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const code = await pendingCode();
    expect(await lookUpPairing(deps, ann, "ZZZZ-ZZZZ")).toMatchObject({ ok: false, error: expect.stringContaining("No pairing waits for that code") });
    deps.clock = new FakeClock(new Date("2026-11-16T10:00:00Z"));
    expect(await approveMyPairing(deps, ann, code)).toMatchObject({ ok: false });
    expect(await db.select().from(schema.machine)).toEqual([]);
  });

  it("pairing a second computer replaces the first: the Gateway disconnects it, Slots and history stay", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id, { slots: 3, hostname: "old-mac" });
    const code = await pendingCode("new-token", "new-mac");
    expect(await lookUpPairing(deps, ann, code)).toMatchObject({ ok: true, pairing: { replaces: "old-mac" } });
    expect(await approveMyPairing(deps, ann, code)).toEqual({ ok: true, machineId: machine.id });
    expect((await db.select().from(schema.machine))[0]).toMatchObject({ id: machine.id, hostname: "new-mac", slots: 3, connected: false });
    expect(commands).toEqual([{ type: "machine.repaired", machineId: machine.id }]);
  });

  it("the Machines page shows owner, Machine Ready, Slots in use and queue", async () => {
    const ann = await memberRow(db, "ann@example.com", "Ann");
    const machine = await machineRow(db, ann.id, { ghTokenScope: { tokenRepos: ["acme/web"] }, ghAccount: "ann-gh", claudeAccount: "ann@example.com", claudePlan: "pro" });
    const project = await projectRow(db);
    const t1 = await ticketRow(db, project.id, 1);
    const t2 = await ticketRow(db, project.id, 2);
    await startSampleBatch(db, ann, machine.id, [t1.id, t2.id], deps.clock.now());
    await db.update(schema.run).set({ state: "running" }).where(sql`ticket_id = ${t1.id}`);

    const view = await viewMachines(deps, org, ann);
    expect(view.mine).toMatchObject({ id: machine.id, paired: true, ready: true, inUse: 1, queued: 1, ghAccount: "ann-gh", claudeAccount: "ann@example.com", claudePlan: "pro", tokenRepos: ["acme/web"], owner: { name: "Ann" } });

    await db.update(schema.machine).set({ connected: false });
    expect((await viewMachines(deps, org, ann)).mine).toMatchObject({ ready: false });
  });

  it("the Machine page shows the Runs holding Slots and the queue to every Member, actions only to the owner", async () => {
    const ann = await memberRow(db, "ann@example.com", "Ann");
    const bob = await memberRow(db, "bob@example.com");
    const machine = await machineRow(db, ann.id, { slots: 1 });
    const project = await projectRow(db);
    const t1 = await ticketRow(db, project.id, 1);
    const t2 = await ticketRow(db, project.id, 2);
    await startSampleBatch(db, ann, machine.id, [t1.id, t2.id], deps.clock.now());
    await db.update(schema.run).set({ state: "waiting_for_human" }).where(sql`ticket_id = ${t1.id}`);

    const mine = await viewMachine(deps, org, ann, machine.id);
    expect(mine).toMatchObject({ machine: { id: machine.id, mine: true, inUse: 1, queued: 1 }, canRemove: true });
    if (mine === "not-found") throw new Error("expected the Machine");
    expect(mine.using).toEqual([expect.objectContaining({ state: "waiting_for_human", key: expect.stringMatching(/#1$/) })]);
    expect(mine.machine.queue).toEqual([expect.objectContaining({ state: "queued", position: 1, key: expect.stringMatching(/#2$/) })]);

    expect(await viewMachine(deps, org, bob, machine.id)).toMatchObject({ machine: { id: machine.id, mine: false }, canRemove: false });
    expect(await viewMachine(deps, org, ann, "not-a-uuid")).toBe("not-found");
  });

  it("Check logins asks the Gateway, the owner's only", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const bob = await memberRow(db, "bob@example.com");
    const machine = await machineRow(db, ann.id);
    expect(await checkMyLogins(deps, bob, machine.id)).toBe("not-found");
    expect(await checkMyLogins(deps, ann, machine.id)).toEqual({ ok: true });
    expect(commands).toEqual([{ type: "machine.checkLogins", machineId: machine.id }]);
  });

  it("Update agent asks the Gateway to close the Agent's link, for the owner only", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const bob = await memberRow(db, "bob@example.com");
    const machine = await machineRow(db, ann.id);
    expect(await updateMyAgent(deps, bob, machine.id)).toBe("not-found");
    expect(commands).toEqual([]);
    expect(await updateMyAgent(deps, ann, machine.id)).toEqual({ ok: true });
    expect(commands).toEqual([{ type: "machine.updateAgent", machineId: machine.id }]);
  });

  it("Remove is refused while a Run is Active, then deletes the row and keeps the ended Runs", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const bob = await memberRow(db, "bob@example.com");
    const machine = await machineRow(db, ann.id);
    const project = await projectRow(db);
    const ticket = await ticketRow(db, project.id, 1);
    await startSampleBatch(db, ann, machine.id, [ticket.id], deps.clock.now());

    expect(await removeMachine(deps, bob, machine.id)).toBe("not-found");
    for (const state of ["queued", "failed", "interrupted"] as const) {
      await db.update(schema.run).set({ state });
      expect(await removeMachine(deps, ann, machine.id)).toEqual({ ok: false, reason: "busy" });
    }
    expect(commands).toEqual([]);

    await db.update(schema.run).set({ state: "succeeded" });
    expect(await removeMachine(deps, ann, machine.id)).toEqual({ ok: true });
    expect(await db.select().from(schema.machine)).toEqual([]);
    expect((await db.select().from(schema.run))[0]).toMatchObject({ machineId: null, state: "succeeded" });
    expect(commands).toEqual([{ type: "machine.repaired", machineId: machine.id }]);
    expect(await actions()).toContain("machine.remove");
    expect(await viewRun(deps, org, (await db.select().from(schema.run))[0]!.id)).toMatchObject({ machineOwner: null });
  });

  it("an Operator can remove another Member's Machine", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const op = await memberRow(db, "op@example.com");
    const machine = await machineRow(db, ann.id);
    deps.operators = ["op@example.com"];
    expect(await viewMachine(deps, org, op, machine.id)).toMatchObject({ canRemove: true, machine: { mine: false } });
    expect(await removeMachine(deps, op, machine.id)).toEqual({ ok: true });
    expect(await actions()).toEqual(["machine.remove"]);
  });
});

describe("Projects and Sync (PRJ-1, PRJ-2, TIC-5)", () => {
  it("lists readable repositories of any owner, minus enabled ones", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main", branches: ["main", "dev"] });
    github.addRepository({ owner: "acme", repo: "api", defaultBranch: "trunk" });
    github.addRepository({ owner: "other", repo: "web", defaultBranch: "main" });
    const ann = await memberRow(db, "ann@example.com");
    deps.operators = ["ann@example.com"];

    expect((await enableableRepositories(deps, org)).map((r) => `${r.owner}/${r.repo}`)).toEqual(["acme/api", "acme/web", "other/web"]);
    expect(await enableRepository(deps, org, ann, { owner: "acme", repo: "web", baseBranch: "nope" })).toEqual({ ok: false, reason: "no-branch" });
    expect(await enableRepository(deps, org, ann, { owner: "acme", repo: "web", baseBranch: "dev" })).toMatchObject({ ok: true });
    expect((await enableableRepositories(deps, org)).map((r) => `${r.owner}/${r.repo}`)).toEqual(["acme/api", "other/web"]);
    // Projects may belong to different owners.
    expect(await enableRepository(deps, org, ann, { owner: "other", repo: "web", baseBranch: "main" })).toMatchObject({ ok: true });
    expect(await enableRepository(deps, org, ann, { owner: "other", repo: "web", baseBranch: "main" })).toEqual({ ok: false, reason: "exists" });
    expect((await enableableRepositories(deps, org)).map((r) => `${r.owner}/${r.repo}`)).toEqual(["acme/api"]);
    expect(await actions()).toEqual(["project.enable", "project.enable"]);
  });

  it("the list is the app token's, the same whichever Members have Machines and whatever their gh logins reach", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    github.addRepository({ owner: "acme", repo: "api", defaultBranch: "main" });
    const before = (await enableableRepositories(deps, org)).map((r) => `${r.owner}/${r.repo}`);

    const ann = await memberRow(db, "ann@example.com");
    const bob = await memberRow(db, "bob@example.com");
    await machineRow(db, ann.id, { ghTokenScope: { tokenRepos: ["acme/web"] } });
    await machineRow(db, bob.id, { ghTokenScope: { tokenRepos: [] } });

    expect((await enableableRepositories(deps, org)).map((r) => `${r.owner}/${r.repo}`)).toEqual(before);
    expect(before).toEqual(["acme/api", "acme/web"]);
  });

  it("only an Owner or Admin enables a Project (ADR 0013)", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    const bob = await memberRow(db, "bob@example.com");
    expect(await enableRepository(deps, { ...org, role: "member" }, bob, { owner: "acme", repo: "web", baseBranch: "main" })).toBe("not-found");
    expect(await db.select().from(schema.project)).toEqual([]);
  });

  it("an Operator removes a Project with its Tickets and ended Runs; refused while a Run is Active", async () => {
    const op = await memberRow(db, "op@example.com");
    const bob = await memberRow(db, "bob@example.com");
    deps.operators = ["op@example.com"];
    const machine = await machineRow(db, bob.id);
    const project = await projectRow(db);
    const other = await projectRow(db, "acme", "api");
    const ticket = await ticketRow(db, project.id, 1);
    const kept = await ticketRow(db, other.id, 2);
    // One Batch across both Projects: it stays for the other Project's Run.
    await startSampleBatch(db, bob, machine.id, [ticket.id, kept.id], deps.clock.now());

    expect(await removeRepository(deps, { ...org, role: "member" }, bob, project.id)).toBe("not-found");
    for (const state of ["queued", "failed", "interrupted"] as const) {
      await db.update(schema.run).set({ state }).where(sql`ticket_id = ${ticket.id}`);
      expect(await removeRepository(deps, org, op, project.id)).toEqual({ ok: false, reason: "active-runs", activeRuns: 1 });
    }

    await db.update(schema.run).set({ state: "succeeded" }).where(sql`ticket_id = ${ticket.id}`);
    expect(await removeRepository(deps, org, op, project.id)).toEqual({ ok: true, tickets: 1, runs: 1 });
    expect((await db.select().from(schema.project)).map((p) => p.id)).toEqual([other.id]);
    expect((await db.select().from(schema.ticket)).map((t) => t.id)).toEqual([kept.id]);
    expect((await db.select().from(schema.run)).map((r) => r.ticketId)).toEqual([kept.id]);
    expect(await db.select().from(schema.batch)).toHaveLength(1);
    expect(await actions()).toContain("project.remove");
    expect(await removeRepository(deps, org, op, project.id)).toEqual({ ok: false, reason: "not-found" });
  });

  it("removing a Project's last Run also drops its emptied Batch", async () => {
    const op = await memberRow(db, "op@example.com");
    deps.operators = ["op@example.com"];
    const machine = await machineRow(db, op.id);
    const project = await projectRow(db);
    const ticket = await ticketRow(db, project.id, 1);
    await startSampleBatch(db, op, machine.id, [ticket.id], deps.clock.now());
    await db.update(schema.run).set({ state: "cancelled" });

    expect(await removeRepository(deps, org, op, project.id)).toEqual({ ok: true, tickets: 1, runs: 1 });
    expect(await db.select().from(schema.batch)).toEqual([]);
    expect(await db.select().from(schema.attempt)).toEqual([]);
  });

  it("T1-7: Sync adds open issues, marks a vanished one Closed, records author association, and starts no Run", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    github.addIssue("acme", "web", { number: 1, title: "One", authorAssociation: "OWNER", labels: ["bug"] });
    github.addIssue("acme", "web", { number: 2, title: "Two", authorAssociation: "NONE" });
    const project = await projectRow(db);
    const clock = new FakeClock(new Date("2026-11-23T10:00:00Z"));
    deps.clock = clock;

    expect(await syncAllProjects(deps, org)).toBe(true);
    expect((await db.select().from(schema.project))[0]!.syncSummary).toEqual({ added: 2, updated: 0, closed: 0 });

    // Issue 2 is closed on GitHub, issue 3 is new.
    (await github.getIssue("acme", "web", 2))!.state = "closed";
    github.addIssue("acme", "web", { number: 3, title: "Three" });
    await clock.advance(61_000);
    expect(await syncAllProjects(deps, org)).toBe(true);
    expect((await db.select().from(schema.project).where(sql`id = ${project.id}`))[0]!.syncSummary).toEqual({ added: 1, updated: 1, closed: 1 });

    const tickets = await db.select().from(schema.ticket).orderBy(schema.ticket.number);
    expect(tickets.map((t) => [t.number, t.issueState, t.authorAssociation])).toEqual([
      [1, "open", "OWNER"],
      [2, "closed", "NONE"],
      [3, "open", "MEMBER"],
    ]);
    expect(await db.select().from(schema.run)).toEqual([]);
    expect(commands).toEqual([]);
    expect(await actions()).toEqual([]);
    expect((await viewTickets(deps, org, {})).rows.find((r) => r.number === 2)?.status).toBe("Closed");
    // The page shows open issues unless the URL asks for Closed.
    expect([undefined, "", "Open", "In run", "Closed"].map(ticketViewParam)).toEqual(["Open", "Open", "Open", "Open", "Closed"]);
    const open = await viewTickets(deps, org, { view: "Open" });
    expect(open.rows.map((r) => r.number).sort()).toEqual([1, 3]);
    expect(open.views).toEqual({ Open: 2, Closed: 1 });
    expect((await viewTickets(deps, org, { view: "Closed" })).rows.map((r) => r.number)).toEqual([2]);
  });

  it("Sync refreshes the state of recorded pull requests and keeps GitHub errors on the Project", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    github.addIssue("acme", "web", { number: 5, title: "Five" });
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    const project = await projectRow(db);
    const ticket = await ticketRow(db, project.id, 5);
    await startSampleBatch(db, ann, machine.id, [ticket.id], deps.clock.now());
    await db.update(schema.run).set({ state: "succeeded", branch: "clauderon/5-x-abc", pullRequestNumber: 9, pullRequestState: "open" });
    github.addPullRequest("acme", "web", { number: 9, branch: "clauderon/5-x-abc", state: "merged", url: "u" });

    await projectRow(db, "acme", "gone");
    await syncAllProjects(deps, org);
    expect((await viewTickets(deps, org, {})).rows[0]!.status).toBe("PR merged");
    const [stored] = await db.select().from(schema.project).where(sql`repo = 'gone'`);
    expect(stored!.syncError).toContain("acme/gone");
  });
});

describe("Tickets page Sync", () => {
  it("syncs every Project from GitHub without an audit entry, keeping a failure on its Project", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    github.addIssue("acme", "web", { number: 1, title: "One" });
    await projectRow(db, "acme", "web");
    await projectRow(db, "acme", "gone");

    expect(await syncAllProjects(deps, org)).toBe(true);

    expect((await viewTickets(deps, org, {})).rows.map((r) => r.number)).toEqual([1]);
    expect(await actions()).toEqual([]);
    const [gone] = await db.select().from(schema.project).where(sql`repo = 'gone'`);
    expect(gone!.syncError).toContain("acme/gone");
  });

  it("syncs a Project at most once a minute, however often it is asked", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    github.addIssue("acme", "web", { number: 1, title: "One" });
    await projectRow(db, "acme", "web");
    const listed = vi.spyOn(github, "listOpenIssues");
    const clock = new FakeClock(new Date("2026-11-23T10:00:00Z"));
    deps.clock = clock;

    expect(await syncAllProjects(deps, org)).toBe(true);
    await clock.advance(30_000);
    expect(await syncAllProjects(deps, org)).toBe(false);
    expect(listed).toHaveBeenCalledTimes(1);

    await clock.advance(31_000);
    expect(await syncAllProjects(deps, org)).toBe(true);
    expect(listed).toHaveBeenCalledTimes(2);
  });

  it("does not look up pull requests that are already merged or closed", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    const project = await projectRow(db);
    const tickets = [await ticketRow(db, project.id, 1), await ticketRow(db, project.id, 2), await ticketRow(db, project.id, 3)];
    await startSampleBatch(db, ann, machine.id, tickets.map((t) => t.id), deps.clock.now());
    const runs = await db.select().from(schema.run).orderBy(schema.run.id);
    const states = ["merged", "closed", "open"];
    for (const [i, r] of runs.entries()) {
      await db.update(schema.run).set({ branch: `b${i}`, pullRequestNumber: i + 1, pullRequestState: states[i] }).where(sql`id = ${r.id}`);
    }
    const lookups: string[] = [];
    const find = github.findPullRequest.bind(github);
    vi.spyOn(github, "findPullRequest").mockImplementation(async (o, r, branch) => (lookups.push(branch), find(o, r, branch)));

    await syncAllProjects(deps, org);

    expect(lookups).toEqual(["b2"]);
  });
});

describe("Pull requests page", () => {
  it("lists every open pull request of every Project from GitHub, with the Run that opened it, filtered by Project", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    github.addRepository({ owner: "acme", repo: "api", defaultBranch: "main" });
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    const web = await projectRow(db, "acme", "web");
    const api = await projectRow(db, "acme", "api");
    const tickets = [await ticketRow(db, web.id, 5), await ticketRow(db, web.id, 6)];
    await startSampleBatch(db, ann, machine.id, tickets.map((t) => t.id), deps.clock.now());
    const runs = await db.select().from(schema.run);
    const byTicket = new Map(runs.map((r) => [r.ticketId, r.id]));
    await db.update(schema.run).set({ state: "succeeded", branch: "clauderon/5-a", pullRequestNumber: 15, pullRequestState: "open" }).where(sql`id = ${byTicket.get(tickets[0]!.id)}`);
    // Merged on GitHub: not listed, whatever its Run recorded.
    await db.update(schema.run).set({ state: "succeeded", branch: "clauderon/6-b", pullRequestNumber: 16, pullRequestState: "open" }).where(sql`id = ${byTicket.get(tickets[1]!.id)}`);
    github.addPullRequest("acme", "web", { number: 15, branch: "clauderon/5-a", state: "open", url: "u15", title: "Fix five", createdAt: new Date(2) });
    github.addPullRequest("acme", "web", { number: 16, branch: "clauderon/6-b", state: "merged", url: "u16" });
    github.addPullRequest("acme", "web", { number: 20, branch: "hand-made", state: "open", url: "u20", title: "By hand", authorLogin: "bob", createdAt: new Date(3) });
    github.addPullRequest("acme", "api", { number: 3, branch: "x", state: "open", url: "u3", createdAt: new Date(1) });

    const all = await viewPullRequests(deps, org, ann, { page: 1 });
    expect(all.rows.map((r) => [r.repo, r.number, r.run ? r.run.key : r.authorLogin])).toEqual([
      ["web", 20, "bob"],
      ["web", 15, expect.stringContaining("5")],
      ["api", 3, "octocat"],
    ]);
    expect(all.rows[1]!.title).toBe("Fix five");
    expect(all.perProject).toEqual({ [web.id]: 2, [api.id]: 1 });
    expect(all.total).toBe(3);

    const ofApi = await viewPullRequests(deps, org, ann, { projectId: api.id, page: 1 });
    expect(ofApi.rows.map((r) => r.number)).toEqual([3]);
    expect(ofApi.counts).toEqual({ open: 1, needsYou: 0 });
  });

  it("Needs you: open pull requests asking my Machine's gh login for a review", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    await projectRow(db, "acme", "web");
    github.addPullRequest("acme", "web", { number: 1, branch: "a", state: "open", url: "u1", reviewers: ["Ann-GH"] });
    github.addPullRequest("acme", "web", { number: 2, branch: "b", state: "open", url: "u2", reviewers: ["bob"] });
    github.addPullRequest("acme", "web", { number: 3, branch: "c", state: "open", url: "u3" });

    // No gh login known yet: nothing needs me.
    expect((await viewPullRequests(deps, org, ann, { tab: "needs-you", page: 1 })).rows).toEqual([]);

    await db.update(schema.machine).set({ ghAccount: "ann-gh" }).where(sql`id = ${machine.id}`);
    const view = await viewPullRequests(deps, org, ann, { tab: "needs-you", page: 1 });
    expect(view.rows.map((r) => r.number)).toEqual([1]);
    expect(view.counts).toEqual({ open: 3, needsYou: 1 });
  });

  it("filters by the Member who opened them: through their Run, or as their Machine's gh login; \"me\" is the viewer", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    const ann = await memberRow(db, "ann@example.com");
    const bob = await memberRow(db, "bob@example.com");
    const annMachine = await machineRow(db, ann.id);
    await db.update(schema.machine).set({ ghAccount: "ann-gh" }).where(sql`id = ${annMachine.id}`);
    const bobMachine = await machineRow(db, bob.id);
    await db.update(schema.machine).set({ ghAccount: "bob-gh" }).where(sql`id = ${bobMachine.id}`);
    const web = await projectRow(db, "acme", "web");
    const ticket = await ticketRow(db, web.id, 5);
    // Bob's Run opened #15 (under his gh login); Ann opened #20 by hand; #21 is from someone outside the team.
    await startSampleBatch(db, bob, bobMachine.id, [ticket.id], deps.clock.now());
    await db.update(schema.run).set({ state: "succeeded", branch: "clauderon/5-a", pullRequestNumber: 15, pullRequestState: "open" });
    github.addPullRequest("acme", "web", { number: 15, branch: "clauderon/5-a", state: "open", url: "u15", authorLogin: "bob-gh" });
    github.addPullRequest("acme", "web", { number: 20, branch: "a", state: "open", url: "u20", authorLogin: "Ann-GH" });
    github.addPullRequest("acme", "web", { number: 21, branch: "b", state: "open", url: "u21", authorLogin: "stranger" });

    const numbers = async (memberId?: string) => (await viewPullRequests(deps, org, ann, { memberId, page: 1 })).rows.map((r) => r.number).sort();
    expect(await numbers()).toEqual([15, 20, 21]);
    expect(await numbers("me")).toEqual([20]);
    expect(await numbers(bob.id)).toEqual([15]);
    const mine = await viewPullRequests(deps, org, ann, { memberId: "me", page: 1 });
    expect(mine.total).toBe(1);
    expect(mine.members.map((m) => m.label)).toEqual(["bob@example.com"]);
  });

  it("falls back to the pull requests Runs recorded as open when GitHub cannot read a Project, and says which", async () => {
    github.addRepository({ owner: "acme", repo: "web", defaultBranch: "main" });
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    await projectRow(db, "acme", "web");
    const gone = await projectRow(db, "acme", "gone");
    const ticket = await ticketRow(db, gone.id, 5);
    await startSampleBatch(db, ann, machine.id, [ticket.id], deps.clock.now());
    await db.update(schema.run).set({ state: "succeeded", branch: "clauderon/5-a", pullRequestNumber: 9, pullRequestState: "open" });
    github.addPullRequest("acme", "web", { number: 1, branch: "b", state: "open", url: "u1" });

    const view = await viewPullRequests(deps, org, ann, { page: 1 });
    expect(view.rows.map((r) => [r.repo, r.number]).sort()).toEqual([
      ["gone", 9],
      ["web", 1],
    ]);
    expect(view.errors).toEqual([{ repo: "gone", error: expect.stringContaining("acme/gone") }]);
  });

  it("keeps only known tabs from the URL", () => {
    expect(parsePullRequestTab("needs-you")).toBe("needs-you");
    expect(parsePullRequestTab("merged")).toBeUndefined();
    expect(parsePullRequestTab(undefined)).toBeUndefined();
  });
});

describe("Tickets page (TIC-1, TIC-2, TIC-3, TIC-7)", () => {
  it("shows one Project: the one asked for, else the first one added, with only its open Tickets", async () => {
    const zed = await projectRow(db, "acme", "zed");
    const api = await projectRow(db, "acme", "api");
    await ticketRow(db, zed.id, 1, { title: "First added" });
    await ticketRow(db, zed.id, 2, { title: "Done", issueState: "closed" });
    await ticketRow(db, api.id, 7, { title: "Added later" });

    const first = await viewTickets(deps, org, { view: "Open", oneProject: true });
    expect(first.projectId).toBe(zed.id);
    expect(first.rows.map((r) => r.number)).toEqual([1]);
    expect((await viewTickets(deps, org, { view: "Open", oneProject: true, projectId: api.id })).rows.map((r) => r.number)).toEqual([7]);
    // An unknown or another Organization's id falls back to the first one added.
    expect((await viewTickets(deps, org, { view: "Open", oneProject: true, projectId: "nope" })).projectId).toBe(zed.id);
  });

  it("picks no Project when there is none", () => {
    expect(pickProject([], "x")).toBeNull();
  });

  it("T1-8: two Projects with the same repository name show owner/repo#n keys; search and filters work", async () => {
    const web = await projectRow(db, "acme", "web");
    const fork = await projectRow(db, "other", "web");
    const api = await projectRow(db, "acme", "api");
    await ticketRow(db, web.id, 4, { title: "Fix ledger totals" });
    await ticketRow(db, fork.id, 4, { title: "Fork thing" });
    await ticketRow(db, api.id, 9, { title: "Add endpoint", issueState: "closed" });

    const all = await viewTickets(deps, org, {});
    expect(all.rows.map((r) => r.key).sort()).toEqual(["acme/web#4", "api#9", "other/web#4"]);
    expect((await viewTickets(deps, org, { q: "ledger" })).rows.map((r) => r.key)).toEqual(["acme/web#4"]);
    expect((await viewTickets(deps, org, { q: "api#9" })).rows.map((r) => r.key)).toEqual(["api#9"]);
    expect((await viewTickets(deps, org, { projectId: fork.id })).rows.map((r) => r.key)).toEqual(["other/web#4"]);
    expect((await viewTickets(deps, org, { status: "Closed" })).rows.map((r) => r.key)).toEqual(["api#9"]);
  });

  it("filters the Open view by any label and counts the labels of the open Tickets, most used first", async () => {
    const web = await projectRow(db, "acme", "web");
    await ticketRow(db, web.id, 1, { labels: ["bug", "doing"] });
    await ticketRow(db, web.id, 2, { labels: ["doing"] });
    await ticketRow(db, web.id, 3);
    await ticketRow(db, web.id, 4, { labels: ["bug"], issueState: "closed" });

    const open = await viewTickets(deps, org, { view: "Open" });
    // The closed Ticket's label is not counted.
    expect(open.labelCounts).toEqual([
      ["doing", 2],
      ["bug", 1],
    ]);
    const numbers = async (filters: Parameters<typeof viewTickets>[2]) => (await viewTickets(deps, org, filters)).rows.map((r) => r.number).sort();
    expect(await numbers({ view: "Open" })).toEqual([1, 2, 3]);
    expect(await numbers({ view: "Open", labels: ["doing"] })).toEqual([1, 2]);
    // Several labels: an open Ticket with any of them, never a closed one.
    expect(await numbers({ view: "Open", labels: ["bug", "doing"] })).toEqual([1, 2]);
    // The status still comes from Runs, pull requests and the issue, never from a label.
    expect(open.rows.every((r) => r.status === "Open")).toBe(true);
  });

  it("reads the picked labels from the URL", () => {
    expect(listParam(undefined)).toEqual([]);
    expect(listParam("bug")).toEqual(["bug"]);
    expect(listParam(["bug", "", "doing", "bug"])).toEqual(["bug", "doing"]);
  });

  it("pages the listed Tickets, clamping a page past the end to the last one", async () => {
    const web = await projectRow(db, "acme", "web");
    for (let n = 1; n <= 12; n++) await ticketRow(db, web.id, n);
    const first = await viewTickets(deps, org, {}, { page: 1, size: 10 });
    expect(first).toMatchObject({ listed: 12, page: 1 });
    expect(first.rows).toHaveLength(10);
    const last = await viewTickets(deps, org, {}, { page: 9, size: 10 });
    expect(last).toMatchObject({ listed: 12, page: 2 });
    expect(last.rows).toHaveLength(2);
    expect(new Set([...first.rows, ...last.rows].map((r) => r.id)).size).toBe(12);
  });

  it("reads page and page size from the URL, keeping only offered sizes", () => {
    expect(parsePaging({})).toEqual({ page: 1, size: 20 });
    expect(parsePaging({ page: "3", size: "50" })).toEqual({ page: 3, size: 50 });
    expect(parsePaging({ page: "-2", size: "7" })).toEqual({ page: 1, size: 20 });
    expect(parsePaging({ page: "x", size: "100" })).toEqual({ page: 1, size: 100 });
  });

  it("a Ticket with an Active Run cannot be selected and names the Run", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    const project = await projectRow(db);
    const ticket = await ticketRow(db, project.id, 1);
    const start = await startSampleBatch(db, ann, machine.id, [ticket.id], deps.clock.now());
    const [row] = (await viewTickets(deps, org, {})).rows;
    expect(row).toMatchObject({ status: "Queued", activeRunId: start.ok ? start.runIds[0] : null });
  });
});

describe("Start dialog (RUN-1, POD-5, TIC-7, TIC-9)", () => {
  async function ready(values = {}) {
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id, values);
    const project = await projectRow(db);
    const mine = await ticketRow(db, project.id, 1, { authorAssociation: "MEMBER" });
    const outside = await ticketRow(db, project.id, 2, { authorAssociation: "NONE" });
    await sampleFlowId(db); // seeds the samples
    const flows = (await startDialog(deps, org, ann, [mine.id])).flows;
    return { ann, machine, mine, outside, flowId: flows.find((f) => f.name === "Basic ticket delivery")!.id };
  }

  it("shows the Machine, its Slots and Machine Ready, and warns about outside authors without blocking", async () => {
    const { ann, mine, outside } = await ready();
    const dialog = await startDialog(deps, org, ann, [mine.id, outside.id]);
    expect(dialog.machine).toMatchObject({ slots: 2, inUse: 0, queued: 0, ready: true, connected: true, paired: true });
    expect(dialog.warnings).toEqual([{ ticketId: outside.id, key: "web#2", authorAssociation: "NONE" }]);
    expect(dialog.flows.map((f) => f.name).sort()).toEqual(["Basic ticket delivery", "Plan and deliver"]);
  });

  it("starts a Flow from a branch Input: one Run with no Ticket, and only on a branch that exists", async () => {
    const { ann } = await ready();
    const [project] = await db.select().from(schema.project);
    const nodes = await db.select().from(schema.node);
    const [flow] = await db.insert(schema.flow).values({ orgId: org.id, name: "From a branch", updatedByEmail: ann.email }).returning();
    const [from] = await db.insert(schema.flowNode).values({ flowId: flow!.id, nodeId: nodes.find((n) => n.slug === "input-branch")!.id }).returning();
    const [to] = await db.insert(schema.flowNode).values({ flowId: flow!.id, nodeId: nodes.find((n) => n.slug === "run-tests")!.id, x: 200 }).returning();
    await db.insert(schema.flowEdge).values({ flowId: flow!.id, fromFlowNodeId: from!.id, fromOutput: "branch", toFlowNodeId: to!.id, toInput: "branch" });
    github.addRepository({ owner: project!.owner, repo: project!.repo, defaultBranch: "main", branches: ["main", "feat/x"] });
    const branch = "feat/x";
    const input = { flowId: flow!.id, projectId: project!.id, extraInstructions: "" };

    expect((await startDialog(deps, org, ann, [])).flows.map((f) => f.name)).not.toContain("From a branch");
    expect(await startFromInput(deps, org, ann, { ...input, value: "no-such-branch" })).toEqual({ ok: false, error: "That branch no longer exists." });

    const started = await startFromInput(deps, org, ann, { ...input, value: branch });
    if (!started.ok) throw new Error(started.error);
    const [run] = await db.select().from(schema.run).where(sql`${schema.run.id} = ${started.runIds[0]!}`);
    expect(run).toMatchObject({ ticketId: null, projectId: project!.id, title: `From a branch on ${branch}`, inputValue: { type: "branch", value: { branch } } });
    // The Runs list says what it started from, in place of a Ticket number.
    const listed = (await viewRuns(deps, org, {}, 1)).rows.find((r) => r.id === run!.id);
    expect(listed).toMatchObject({ ticketNumber: null, inputType: "branch" });
  });

  describe("a plan Flow with links and attached files (ADR 0011)", () => {
    const SECRET = "web-session-secret";
    async function planFlow() {
      const { ann } = await ready();
      const [project] = await db.select().from(schema.project);
      const nodes = await db.select().from(schema.node);
      const [flow] = await db.insert(schema.flow).values({ orgId: org.id, name: "From a plan", updatedByEmail: ann.email }).returning();
      const [from] = await db.insert(schema.flowNode).values({ flowId: flow!.id, nodeId: nodes.find((n) => n.slug === "input-plan")!.id }).returning();
      const [to] = await db.insert(schema.flowNode).values({ flowId: flow!.id, nodeId: nodes.find((n) => n.slug === "code-a-change")!.id, x: 200 }).returning();
      await db.insert(schema.flowEdge).values({ flowId: flow!.id, fromFlowNodeId: from!.id, fromOutput: "plan", toFlowNodeId: to!.id, toInput: "plan" });
      return { ann, project: project!, flowId: flow!.id };
    }
    const form = (fields: Record<string, string>, links: string[] = [], files: File[] = []) => {
      const f = new FormData();
      for (const [k, v] of Object.entries(fields)) f.set(k, v);
      for (const l of links) f.append("link", l);
      for (const file of files) f.append("file", file);
      return f;
    };

    it("lists the links and the files' paths under the text, and stores the files sealed with the Run", async () => {
      const { ann, project, flowId } = await planFlow();
      const files = [new File(["%PDF-1.7"], "../spec.pdf"), new File(["png"], "spec.pdf")];
      const started = await startFromForm(deps, org, ann, flowId, form({ projectId: project.id, value: "Ship the retry", extraInstructions: "" }, ["https://docs.example/plan", ""], files), SECRET);
      if (!started.ok) throw new Error(started.error);

      const [run] = await db.select().from(schema.run).where(sql`${schema.run.id} = ${started.runIds[0]!}`);
      expect(run).toMatchObject({ title: "Ship the retry", inputValue: { type: "plan" } });
      expect((run!.inputValue as { value: string }).value).toBe(
        "Ship the retry\n\nSources (open these links for the details):\n- https://docs.example/plan\n\nAttachments (files in the worktree; read them):\n- .clauderon/inputs/spec.pdf\n- .clauderon/inputs/spec (2).pdf",
      );
      const stored = await attachmentsOfRun(db, run!.id);
      expect(stored.map((a) => [a.name, a.size])).toEqual([
        ["spec (2).pdf", 3],
        ["spec.pdf", 8],
      ]);
      const [row] = await db.select().from(schema.runAttachment).where(sql`${schema.runAttachment.name} = 'spec.pdf'`);
      expect(openAttachment(row!.sealed!, SECRET)?.toString()).toBe("%PDF-1.7");
    });

    it("starts from a file alone, named after the Flow", async () => {
      const { ann, project, flowId } = await planFlow();
      const started = await startFromForm(deps, org, ann, flowId, form({ projectId: project.id, value: "" }, [], [new File(["x"], "notes.txt")]), SECRET);
      if (!started.ok) throw new Error(started.error);
      const [run] = await db.select().from(schema.run).where(sql`${schema.run.id} = ${started.runIds[0]!}`);
      expect(run!.title).toBe("From a plan");
    });

    it("needs text, a link or a file, and keeps to the limits", async () => {
      const { ann, project, flowId } = await planFlow();
      const base = { projectId: project.id, value: "" };
      expect(await startFromForm(deps, org, ann, flowId, form(base), SECRET)).toEqual({ ok: false, error: "Write something, add a link or attach a file." });
      expect(await startFromForm(deps, org, ann, flowId, form(base, ["ftp://x"]), SECRET)).toEqual({ ok: false, error: "Links start with https:// or http://." });
      const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.bin");
      expect(await startFromForm(deps, org, ann, flowId, form(base, [], [big]), SECRET)).toEqual({ ok: false, error: "big.bin is larger than 10 MB." });
      expect(await db.select().from(schema.runAttachment)).toEqual([]);
    });

    it("refuses links and files for a Flow that does not start from a plan or summary", async () => {
      const { ann } = await ready();
      const [project] = await db.select().from(schema.project);
      const nodes = await db.select().from(schema.node);
      const [flow] = await db.insert(schema.flow).values({ orgId: org.id, name: "From a branch", updatedByEmail: ann.email }).returning();
      const [from] = await db.insert(schema.flowNode).values({ flowId: flow!.id, nodeId: nodes.find((n) => n.slug === "input-branch")!.id }).returning();
      const [to] = await db.insert(schema.flowNode).values({ flowId: flow!.id, nodeId: nodes.find((n) => n.slug === "run-tests")!.id, x: 200 }).returning();
      await db.insert(schema.flowEdge).values({ flowId: flow!.id, fromFlowNodeId: from!.id, fromOutput: "branch", toFlowNodeId: to!.id, toInput: "branch" });
      expect(await startFromInput(deps, org, ann, { flowId: flow!.id, projectId: project!.id, value: "main", extraInstructions: "", links: ["https://x.example"] })).toEqual({
        ok: false,
        error: "Only a plan or summary takes links and files.",
      });
    });
  });

  it("starts one Run per picked pull request as one Batch, only with a pull-request Flow and only while each is open", async () => {
    const { ann, machine, flowId: ticketFlowId } = await ready();
    const [project] = await db.select().from(schema.project);
    const nodes = await db.select().from(schema.node);
    const [flow] = await db.insert(schema.flow).values({ orgId: org.id, name: "Review a PR", updatedByEmail: ann.email }).returning();
    const [from] = await db.insert(schema.flowNode).values({ flowId: flow!.id, nodeId: nodes.find((n) => n.slug === "input-pull-request")!.id }).returning();
    const [to] = await db.insert(schema.flowNode).values({ flowId: flow!.id, nodeId: nodes.find((n) => n.slug === "approve-the-pull-request")!.id, x: 200 }).returning();
    await db.insert(schema.flowEdge).values({ flowId: flow!.id, fromFlowNodeId: from!.id, fromOutput: "pull-request", toFlowNodeId: to!.id, toInput: "pull-request" });
    const url = (n: number) => `https://github.com/${project!.owner}/${project!.repo}/pull/${n}`;
    github.addRepository({
      owner: project!.owner,
      repo: project!.repo,
      defaultBranch: "main",
      pullRequests: [7, 8].map((number) => ({ number, url: url(number), state: "open" as const, branch: `feat/${number}` })),
    });
    const pick = (...numbers: number[]) => numbers.map((number) => ({ projectId: project!.id, number }));

    const dialog = await pullRequestStartDialog(deps, org, ann, 2);
    expect(dialog.flows.map((f) => f.name)).toEqual(["Review a PR"]);
    expect(dialog.positions).toEqual([0, 0]);

    expect(await startFromPullRequests(deps, org, ann, { flowId: flow!.id, pullRequests: [], extraInstructions: "" })).toEqual({ ok: false, error: "Select at least one pull request." });
    expect(await startFromPullRequests(deps, org, ann, { flowId: ticketFlowId, pullRequests: pick(7), extraInstructions: "" })).toEqual({ ok: false, error: "Pick a Flow without problems." });
    expect(await startFromPullRequests(deps, org, ann, { flowId: flow!.id, pullRequests: pick(7, 9), extraInstructions: "" })).toEqual({ ok: false, error: `${project!.repo}#9 is no longer open.` });
    expect(await db.select().from(schema.run)).toEqual([]);

    const started = await startFromPullRequests(deps, org, ann, { flowId: flow!.id, pullRequests: pick(7, 8, 7), extraInstructions: " Be brief. " });
    if (!started.ok) throw new Error(started.error);
    expect(started.runIds).toHaveLength(2);
    const runs = await db.select().from(schema.run).orderBy(schema.run.queuedAt);
    expect(runs.map((r) => ({ batchId: r.batchId, ticketId: r.ticketId, projectId: r.projectId, title: r.title, inputValue: r.inputValue, state: r.state }))).toEqual(
      [7, 8].map((number) => ({
        batchId: started.batchId,
        ticketId: null,
        projectId: project!.id,
        title: `Review a PR on PR #${number}`,
        inputValue: { type: "pull-request", value: { number, url: url(number) } },
        state: "queued",
      })),
    );
    const [b] = await db.select().from(schema.batch);
    expect(b!.extraInstructions).toBe("Be brief.");
    expect(commands).toEqual([{ type: "schedule", machineId: machine.id }]);
  });

  it("T1-5: Start in Real mode is refused when gh is not logged in, with a link to the Machine", async () => {
    const { ann, machine, mine, flowId } = await ready({ ghLoggedIn: false });
    expect(await startRuns(deps, org, ann, { flowId, ticketIds: [mine.id], extraInstructions: "" })).toEqual({
      ok: false,
      error: "gh is not logged in on your Machine. Log in on your Machine in your own terminal, then check logins on its page.",
      machinePage: `/machines/${machine.id}`,
    });
    expect(await db.select().from(schema.run)).toEqual([]);
  });

  it("refuses a Member with no paired Machine", async () => {
    const bob = await memberRow(db, "bob@example.com");
    const { ann, mine, flowId } = await ready();
    expect(await startRuns(deps, org, bob, { flowId, ticketIds: [mine.id], extraInstructions: "" })).toMatchObject({ ok: false, error: "You have no paired Machine yet." });
    await db.update(schema.machine).set({ tokenHash: null });
    expect(await startRuns(deps, org, ann, { flowId, ticketIds: [mine.id], extraInstructions: "" })).toMatchObject({ ok: false, machinePage: "/machines" });
  });

  it("creates a Batch with one queued Run per Ticket, audits each and asks the Gateway to schedule", async () => {
    const { ann, machine, mine, outside, flowId } = await ready();
    const result = await startRuns(deps, org, ann, { flowId, ticketIds: [mine.id, outside.id], extraInstructions: "Be brief." });
    expect(result).toEqual({ ok: true, batchId: expect.any(String), runIds: [expect.any(String), expect.any(String)] });
    const runs = await db.select().from(schema.run);
    expect(runs.every((r) => r.state === "queued" && r.machineId === machine.id)).toBe(true);
    expect(commands).toEqual([{ type: "schedule", machineId: machine.id }]);
    expect(await actions()).toEqual(["run.start", "run.start"]);
  });

  it("an offline Machine with both logins accepts the Batch", async () => {
    const { ann, mine, flowId } = await ready({ connected: false });
    expect((await startRuns(deps, org, ann, { flowId, ticketIds: [mine.id], extraInstructions: "" })).ok).toBe(true);
  });

  it("marks a Flow with Human Nodes and starts it (spec M3 §1)", async () => {
    const { ann, mine } = await ready();
    const { flows } = await startDialog(deps, org, ann, [mine.id]);
    expect(flows.map((f) => [f.name, f.needsHuman]).sort()).toEqual([
      ["Basic ticket delivery", false],
      ["Plan and deliver", true],
    ]);
    const plan = flows.find((f) => f.needsHuman)!;
    expect(await startRuns(deps, org, ann, { flowId: plan.id, ticketIds: [mine.id], extraInstructions: "" })).toMatchObject({ ok: true });
    expect(await db.select().from(schema.run)).toHaveLength(1);
  });

  it("T1-9: Start with a Ticket that already has an Active Real Run fails with a message naming it", async () => {
    const { ann, mine, outside, flowId } = await ready();
    await startRuns(deps, org, ann, { flowId, ticketIds: [mine.id], extraInstructions: "" });
    await db.update(schema.run).set({ state: "failed" });
    const again = await startRuns(deps, org, ann, { flowId, ticketIds: [outside.id, mine.id], extraInstructions: "" });
    expect(again).toEqual({ ok: false, error: expect.stringMatching(/^web#1 already has an Active Run \(failed\)/) });
    expect(await db.select().from(schema.run)).toHaveLength(1);
  });
});

describe("Runs (TRK-1, TRK-2, TRK-7)", () => {
  it("lists Runs newest first with combined filters, and shows a Run's timeline in topological order", async () => {
    const ann = await memberRow(db, "ann@example.com", "Ann");
    const machine = await machineRow(db, ann.id);
    const project = await projectRow(db);
    const t1 = await ticketRow(db, project.id, 1);
    const t2 = await ticketRow(db, project.id, 2);
    const first = await startSampleBatch(db, ann, machine.id, [t1.id], deps.clock.now());
    const second = await startSampleBatch(db, ann, machine.id, [t2.id], new Date(deps.clock.now().getTime() + 60_000));
    if (!first.ok || !second.ok) throw new Error("start failed");
    await db.update(schema.run).set({ state: "failed", failureReason: "boom" }).where(sql`id = ${first.runIds[0]}`);

    const list = await viewRuns(deps, org, {}, 1);
    expect(list.rows.map((r) => r.id)).toEqual([second.runIds[0], first.runIds[0]]);
    expect((await viewRuns(deps, org, { state: "failed", machineId: machine.id }, 1)).rows.map((r) => r.id)).toEqual([first.runIds[0]]);
    expect((await viewRuns(deps, org, { state: "failed", flowId: "00000000-0000-0000-0000-000000000000" }, 1)).rows).toEqual([]);
    // One per page: the second page holds the older Run; a page past the end shows the last one.
    expect((await viewRuns(deps, org, {}, 2, 1)).rows.map((r) => r.id)).toEqual([first.runIds[0]]);
    expect(await viewRuns(deps, org, {}, 5, 1)).toMatchObject({ page: 2, total: 2, hasMore: false });

    const run = await viewRun(deps, org, first.runIds[0]!);
    if (run === "not-found") throw new Error("run not found");
    expect(run.key).toBe("web#1");
    expect(run).toHaveProperty("machineUsage");
    expect(run).toHaveProperty("machineConnected");
    expect(run.key).toBe("web#1");
    expect(run.timeline.map((n) => [n.name, n.state])).toEqual([
      ["Ticket", "not reached"],
      ["Code a change", "not reached"],
      ["Run tests", "not reached"],
      ["Open a pull request", "not reached"],
    ]);
    expect(await viewRun(deps, org, "nope")).toBe("not-found");
  });
});

describe("Slots, limits and the queue (spec M2 §6)", () => {
  it("T2-9: setting Slots above the cap is refused and saves nothing", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    expect(await setMyMachineSettings(deps, ann, machine.id, { slots: 9 })).toEqual({ ok: false, error: "Slots are capped at 8." });
    expect(await setMyMachineSettings(deps, ann, machine.id, { slots: 2, name: "x".repeat(61) })).toEqual({ ok: false, error: "The name is at most 60 characters." });
    expect((await db.select().from(schema.machine))[0]!.slots).toBe(2);
    expect(commands).toEqual([]);
  });

  it("the owner saves name and Slots, an audit entry records them and the Gateway is asked to schedule", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id);
    expect(await setMyMachineSettings(deps, ann, machine.id, { slots: "3", name: "Build box" })).toEqual({ ok: true });
    expect((await db.select().from(schema.machine))[0]).toMatchObject({ name: "Build box", slots: 3 });
    expect(await setMyMachineSettings(deps, ann, machine.id, { slots: 3, name: "   " })).toEqual({ ok: true });
    expect((await db.select().from(schema.machine))[0]!.name).toBeNull();
    expect(commands).toEqual([
      { type: "schedule", machineId: machine.id },
      { type: "schedule", machineId: machine.id },
    ]);
    const [entry] = await db.select().from(schema.auditEntry);
    expect(entry).toMatchObject({ action: "machine.settings", actorEmail: "ann@example.com" });
  });

  it("another Member gets not-found and changes nothing", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const bob = await memberRow(db, "bob@example.com");
    const machine = await machineRow(db, ann.id);
    expect(await setMyMachineSettings(deps, bob, machine.id, { slots: 3 })).toBe("not-found");
    expect((await db.select().from(schema.machine))[0]!.slots).toBe(2);
  });

  it("the Machines page lists Queued Runs in start order, and the Start dialog shows where new Runs land", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const machine = await machineRow(db, ann.id, { slots: 1 });
    const project = await projectRow(db);
    const tickets = [await ticketRow(db, project.id, 1), await ticketRow(db, project.id, 2), await ticketRow(db, project.id, 3)];
    const start = await startSampleBatch(db, ann, machine.id, tickets.map((t) => t.id), new Date("2026-11-16T09:00:00Z"));
    expect(start.ok).toBe(true);
    await db.update(schema.run).set({ state: "running" }).where(sql`${schema.run.ticketId} = ${tickets[0]!.id}`);

    const view = await viewMachines(deps, org, ann);
    expect(view.machines[0]!.queue.map((q) => q.key)).toEqual(expect.arrayContaining([expect.stringMatching(/#[23]$/)]));
    expect(view.machines[0]!.queue.map((q) => q.position)).toEqual([1, 2]);

    const fresh = await ticketRow(db, project.id, 4);
    const dialog = await startDialog(deps, org, ann, [fresh.id]);
    expect(dialog.positions).toEqual([3]);
  });
});

describe("Cancel (RUN-8, MEM-2)", () => {
  it("any Member cancels an Active Run: it ends at once, the Gateway is told, and the Machine can then be removed", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const bob = await memberRow(db, "bob@example.com");
    const machine = await machineRow(db, ann.id);
    const project = await projectRow(db);
    const ticket = await ticketRow(db, project.id, 1);
    const start = await startSampleBatch(db, ann, machine.id, [ticket.id], deps.clock.now());
    if (!start.ok) throw new Error("start failed");
    const runId = start.runIds[0]!;
    await db.update(schema.run).set({ state: "running" });
    const [attempt] = await db
      .insert(schema.attempt)
      .values({ runId, flowNodeId: "00000000-0000-0000-0000-000000000001", number: 1, state: "running" })
      .returning();

    expect(await removeMachine(deps, ann, machine.id)).toEqual({ ok: false, reason: "busy" });
    expect(await cancelRunAs(deps, org, bob, runId)).toEqual({ ok: true });
    expect((await db.select().from(schema.run))[0]).toMatchObject({ state: "cancelled", endedAt: deps.clock.now() });
    expect((await db.select().from(schema.attempt))[0]).toMatchObject({ id: attempt!.id, state: "cancelled" });
    expect(commands).toEqual([
      { type: "run.cancel", machineId: machine.id, runId, attemptIds: [attempt!.id] },
      // Ann started it: she is told Bob cancelled it (#198).
      { type: "member.notify", memberEmail: "ann@example.com", kind: "cancelled", runId, actorEmail: "bob@example.com" },
    ]);
    expect(await actions()).toContain("run.cancel");

    expect(await cancelRunAs(deps, org, ann, runId)).toEqual({ ok: false, reason: "ended" });
    expect(await cancelRunAs(deps, org, ann, "not-a-uuid")).toBe("not-found");
    expect(await removeMachine(deps, ann, machine.id)).toEqual({ ok: true });
  });
});
