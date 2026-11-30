import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { flowChangedSinceRun } from "@clauderon/core";
import { buildFlowSnapshot, createFlow, hashToken, lastForeignFlowEdit, lastRunAtByMember, schema, seedSamples, startBatch, type Db } from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

// Issue #284 (from spike #262 / R9): a Flow counts as "changed" for a Member
// when someone *else* altered it after that Member last ran it. The baseline is
// the Member's last Run (Batch); the change signal is the newest foreign
// flow_version, which also covers shared library-Node edits.

let test: TestDatabase;
let db: Db;
const t0 = new Date("2026-11-20T08:00:00Z"); // created by Ann
const t1 = new Date("2026-11-20T09:00:00Z"); // Bob runs
const t2 = new Date("2026-11-20T10:00:00Z"); // Ann edits, after Bob's Run
const t3 = new Date("2026-11-20T11:00:00Z"); // Bob runs again
let flowId: string;
let orgId: string;
let ticketId: string;
let machineId: string;
let bob: { id: string; email: string };
const ann = "ann@example.com"; // the other editor
let seq = 10;

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());

beforeEach(async () => {
  await db.execute(sql`truncate organization, member, machine, project, ticket, batch, run, attempt, flow, node, flow_version cascade`);
  await seedSamples(db);
  const [org] = await db.insert(schema.organization).values({ slug: "o", name: "o" }).returning();
  orgId = org!.id;
  const [project] = await db.insert(schema.project).values({ orgId, owner: "o", repo: "web", baseBranch: "main", enabledByEmail: ann }).returning();
  const [ticket] = await db.insert(schema.ticket).values({ projectId: project!.id, number: 1, title: "One", issueState: "open", url: "u", syncedAt: t0 }).returning();
  ticketId = ticket!.id;
  const [m] = await db.insert(schema.member).values({ email: "bob@example.com" }).returning();
  bob = { id: m!.id, email: m!.email };
  machineId = (await db.insert(schema.machine).values({ memberId: m!.id, tokenHash: hashToken("t") }).returning())[0]!.id;
  seq = 10;
  flowId = (await createFlow(db, orgId, "F", ann, t0)).id; // records a "create" version by Ann
});

async function runByBob(at: Date): Promise<void> {
  const snapshot = (await buildFlowSnapshot(db, flowId))!;
  const started = await startBatch(db, { orgId, flowId, flowSnapshot: snapshot, starter: bob, machineId, extraInstructions: "", ticketIds: [ticketId] }, at);
  if (!started.ok) throw new Error(started.reason);
  // batch.createdAt defaults to the insert time; pin it so the test controls the baseline.
  await db.update(schema.batch).set({ createdAt: at }).where(eq(schema.batch.id, started.batchId));
  await db.update(schema.run).set({ state: "succeeded" }).where(sql`true`); // free the Flow for the next Start
}

/** A Flow change, as the real edit paths record one in flow_version. */
async function editBy(actor: string, at: Date): Promise<void> {
  await db.insert(schema.flowVersion).values({ flowId, orgId, seq: seq++, kind: "update", actorEmail: actor, at, flowName: "F", snapshot: { name: "F", nodes: [], edges: [] } as never });
}

const changed = (foreign: { at: Date } | undefined, lastRun: Date | undefined) =>
  flowChangedSinceRun({ lastForeignEditAtMs: foreign?.at.getTime() ?? null, lastRunAtMs: lastRun?.getTime() ?? null });

describe("lastForeignFlowEdit + flowChangedSinceRun (issue #284)", () => {
  it("stays quiet for a Flow the Member never ran", async () => {
    const foreign = await lastForeignFlowEdit(db, orgId, bob.email);
    const lastRun = await lastRunAtByMember(db, orgId, bob.id);
    expect(changed(foreign.get(flowId), lastRun.get(flowId))).toBe(false);
  });

  it("warns once someone else edits after Bob's Run, and clears after he runs again", async () => {
    await runByBob(t1);
    await editBy(ann, t2);

    let foreign = await lastForeignFlowEdit(db, orgId, bob.email);
    let lastRun = await lastRunAtByMember(db, orgId, bob.id);
    expect(lastRun.get(flowId)).toEqual(t1);
    expect(foreign.get(flowId)).toEqual({ at: t2, actor: ann });
    expect(changed(foreign.get(flowId), lastRun.get(flowId))).toBe(true);

    // Bob runs again: his baseline moves past the edit, so the next Start is clear.
    await runByBob(t3);
    foreign = await lastForeignFlowEdit(db, orgId, bob.email);
    lastRun = await lastRunAtByMember(db, orgId, bob.id);
    expect(lastRun.get(flowId)).toEqual(t3);
    expect(changed(foreign.get(flowId), lastRun.get(flowId))).toBe(false);
  });

  it("a later self-edit does not hide an earlier foreign edit", async () => {
    await runByBob(t1);
    await editBy(ann, t2); // malicious edit by someone else
    await editBy(bob.email, t3); // Bob's own small edit afterwards

    const foreign = await lastForeignFlowEdit(db, orgId, bob.email);
    const lastRun = await lastRunAtByMember(db, orgId, bob.id);
    // The newest *foreign* edit (Ann's) still shows, Bob's own is ignored.
    expect(foreign.get(flowId)).toEqual({ at: t2, actor: ann });
    expect(changed(foreign.get(flowId), lastRun.get(flowId))).toBe(true);
  });
});
