import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { flowChangedSinceRun } from "@clauderon/core";
import { buildFlowSnapshot, hashToken, lastRunAtByMember, schema, seedSamples, startBatch, type Db } from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

// Issue #284 (from spike #262 / R9): a Flow counts as "changed" for a Member
// when someone else altered it after that Member last ran it. The baseline is
// the Member's last Run (Batch), with no new table.

let test: TestDatabase;
let db: Db;
const t1 = new Date("2026-11-20T09:00:00Z");
const t2 = new Date("2026-11-20T10:00:00Z"); // an edit, after B's first Run
const t3 = new Date("2026-11-20T11:00:00Z"); // B runs again
let flowId: string;
let orgId: string;
let ticketId: string;
let machineId: string;
let bob: { id: string; email: string };
const ann = "ann@example.com"; // the other editor

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());

beforeEach(async () => {
  await db.execute(sql`truncate organization, member, machine, project, ticket, batch, run, attempt, flow, node, flow_version cascade`);
  await seedSamples(db);
  flowId = (await db.select().from(schema.flow).where(sql`is_sample`).limit(1))[0]!.id;
  const [org] = await db.insert(schema.organization).values({ slug: "o", name: "o" }).returning();
  orgId = org!.id;
  const [project] = await db.insert(schema.project).values({ orgId, owner: "o", repo: "web", baseBranch: "main", enabledByEmail: ann }).returning();
  const [ticket] = await db.insert(schema.ticket).values({ projectId: project!.id, number: 1, title: "One", issueState: "open", url: "u", syncedAt: t1 }).returning();
  ticketId = ticket!.id;
  const [m] = await db.insert(schema.member).values({ email: "bob@example.com" }).returning();
  bob = { id: m!.id, email: m!.email };
  machineId = (await db.insert(schema.machine).values({ memberId: m!.id, tokenHash: hashToken("t") }).returning())[0]!.id;
});

async function runByBob(at: Date): Promise<void> {
  const snapshot = (await buildFlowSnapshot(db, flowId))!;
  const started = await startBatch(db, { orgId, flowId, flowSnapshot: snapshot, starter: bob, machineId, extraInstructions: "", ticketIds: [ticketId] }, at);
  if (!started.ok) throw new Error(started.reason);
  // batch.createdAt defaults to the insert time; pin it so the test controls the baseline.
  await db.update(schema.batch).set({ createdAt: at }).where(eq(schema.batch.id, started.batchId));
  await db.update(schema.run).set({ state: "succeeded" }).where(sql`true`); // free the Flow so the next Start is allowed
}

/** Mirrors what saveFlow does to the row when someone edits the Flow. */
async function editBy(email: string, at: Date): Promise<void> {
  await db.update(schema.flow).set({ updatedByEmail: email, updatedAt: at }).where(eq(schema.flow.id, flowId));
}

describe("lastRunAtByMember + flowChangedSinceRun (issue #284)", () => {
  it("has no entry for a Flow the Member never ran", async () => {
    const map = await lastRunAtByMember(db, orgId, bob.id);
    expect(map.get(flowId)).toBeUndefined();
    expect(flowChangedSinceRun({ updatedAtMs: t2.getTime(), lastRunAtMs: map.get(flowId)?.getTime() ?? null, updatedByViewer: false })).toBe(false);
  });

  it("warns once someone else edits after Bob's Run, and clears after he runs again", async () => {
    await runByBob(t1);
    await editBy(ann, t2);
    const [flow] = await db.select({ updatedAt: schema.flow.updatedAt, updatedByEmail: schema.flow.updatedByEmail }).from(schema.flow).where(eq(schema.flow.id, flowId));
    let lastRun = await lastRunAtByMember(db, orgId, bob.id);
    expect(lastRun.get(flowId)).toEqual(t1);

    const changedFor = (viewer: string) =>
      flowChangedSinceRun({ updatedAtMs: flow!.updatedAt.getTime(), lastRunAtMs: lastRun.get(flowId)?.getTime() ?? null, updatedByViewer: flow!.updatedByEmail === viewer });
    // Bob sees the warning; Ann (who made the edit) does not.
    expect(changedFor(bob.email)).toBe(true);
    expect(changedFor(ann)).toBe(false);

    // Bob runs again: his baseline moves past the edit, so the next Start is clear.
    await runByBob(t3);
    lastRun = await lastRunAtByMember(db, orgId, bob.id);
    expect(lastRun.get(flowId)).toEqual(t3);
    expect(flowChangedSinceRun({ updatedAtMs: flow!.updatedAt.getTime(), lastRunAtMs: lastRun.get(flowId)!.getTime(), updatedByViewer: false })).toBe(false);
  });
});
