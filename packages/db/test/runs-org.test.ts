import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import {
  buildFlowSnapshot,
  cancelRun,
  countOpenHumanRequests,
  createFlow,
  getRunView,
  hashToken,
  listAudit,
  listPullRequests,
  listRuns,
  openHumanRequests,
  respondToHuman,
  retryRun,
  runStateCounts,
  schema,
  seedSamples,
  startBatch,
  type Db,
} from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

// ADR 0013: an Organization sees and acts on only its own Runs, requests and audit entries.

let test: TestDatabase;
let db: Db;
const now = new Date("2026-11-16T09:00:00Z");
type Side = { org: string; ticket: string; project: string; run: string; request: string };
let a: Side;
let b: Side;
let starter: { id: string; email: string };
let machineId: string;
let sampleFlow: string;

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());

async function side(slug: string): Promise<Side> {
  const [org] = await db.insert(schema.organization).values({ slug, name: slug }).returning();
  const [project] = await db.insert(schema.project).values({ orgId: org!.id, owner: slug, repo: "web", baseBranch: "main", enabledByEmail: "x" }).returning();
  const [ticket] = await db.insert(schema.ticket).values({ projectId: project!.id, number: 1, title: "One", issueState: "open", url: "u", syncedAt: now }).returning();
  const started = await startBatch(db, { orgId: org!.id, flowId: sampleFlow, flowSnapshot: (await buildFlowSnapshot(db, sampleFlow))!, starter, machineId, extraInstructions: "", ticketIds: [ticket!.id] }, now);
  if (!started.ok) throw new Error(started.reason);
  const runId = started.runIds[0]!;
  // A waiting Approve request on the Run.
  await db.update(schema.run).set({ state: "waiting_for_human" }).where(eq(schema.run.id, runId));
  const flowNodeId = (await buildFlowSnapshot(db, sampleFlow))!.nodes[0]!.id;
  const [attempt] = await db.insert(schema.attempt).values({ runId, flowNodeId, number: 1, state: "waiting_for_human", startedAt: now }).returning();
  const [request] = await db.insert(schema.humanRequest).values({ attemptId: attempt!.id, kind: "approve", round: 1 }).returning();
  return { org: org!.id, ticket: ticket!.id, project: project!.id, run: runId, request: request!.id };
}

beforeEach(async () => {
  await db.execute(sql`truncate organization, member, machine, project, ticket, batch, run, attempt, human_request, audit_entry, flow, node, flow_version cascade`);
  await seedSamples(db);
  sampleFlow = (await db.select().from(schema.flow).where(sql`is_sample`).limit(1))[0]!.id;
  const [m] = await db.insert(schema.member).values({ email: "ann@example.com" }).returning();
  starter = { id: m!.id, email: m!.email };
  machineId = (await db.insert(schema.machine).values({ memberId: m!.id, tokenHash: hashToken("t") }).returning())[0]!.id;
  a = await side("a");
  b = await side("b");
});

describe("Runs by Organization", () => {
  it("lists, counts and shows only the Organization's own Runs", async () => {
    expect((await listRuns(db, a.org, {})).rows.map((r) => r.id)).toEqual([a.run]);
    expect(await runStateCounts(db, a.org)).toEqual({ waiting_for_human: 1 });
    expect(await getRunView(db, a.org, b.run)).toBeNull();
    expect((await getRunView(db, b.org, b.run))?.run.id).toBe(b.run);
    await db.update(schema.run).set({ pullRequestNumber: 7 });
    expect((await listPullRequests(db, a.org)).map((r) => r.id)).toEqual([a.run]);
  });

  it("refuses to cancel, retry or answer another Organization's Run", async () => {
    expect(await cancelRun(db, a.org, b.run, starter.email, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await retryRun(db, a.org, b.run, crypto.randomUUID(), "", starter.email, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await respondToHuman(db, a.org, b.request, starter.email, { decision: "approve" }, now)).toEqual({ ok: false, reason: "not-found" });
    const [still] = await db.select({ state: schema.run.state }).from(schema.run).where(eq(schema.run.id, b.run));
    expect(still!.state).toBe("waiting_for_human");
  });

  it("counts and lists only the Organization's open requests", async () => {
    expect(await countOpenHumanRequests(db, a.org)).toBe(1);
    expect((await openHumanRequests(db, a.org)).map((r) => r.runId)).toEqual([a.run]);
  });

  it("refuses a Start with another Organization's Ticket, Project or Flow", async () => {
    const snapshot = (await buildFlowSnapshot(db, sampleFlow))!;
    const base = { orgId: a.org, flowId: sampleFlow, flowSnapshot: snapshot, starter, machineId, extraInstructions: "" };
    await db.update(schema.run).set({ state: "succeeded" });
    expect(await startBatch(db, { ...base, ticketIds: [b.ticket] }, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await startBatch(db, { ...base, ticketIds: [], direct: [{ projectId: b.project, title: "T", input: { type: "text", value: "x" } as never }] }, now)).toEqual({ ok: false, reason: "not-found" });
    const theirFlow = await createFlow(db, b.org, "Theirs", starter.email, now);
    expect(await startBatch(db, { ...base, flowId: theirFlow.id, ticketIds: [a.ticket] }, now)).toEqual({ ok: false, reason: "not-found" });
  });

  it("keeps the audit log per Organization, without app-level entries", async () => {
    await db.insert(schema.auditEntry).values({ actorEmail: "op@example.com", action: "machine.remove", subjectType: "machine", subjectId: "m" });
    const log = await listAudit(db, a.org, {});
    expect(log.rows.map((e) => [e.action, e.orgId])).toEqual([["run.start", a.org]]);
    expect(log.actions).toEqual(["run.start"]);
  });
});
