import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import type { NodeDefinition } from "@clauderon/core";
import {
  cloneFlow,
  cloneFlowVersion,
  createFlow,
  createNode,
  deleteFlow,
  deleteNode,
  flowLocks,
  getFlowVersion,
  importFlow,
  listFlowHistory,
  listFlowRows,
  listFlows,
  listLibraryRows,
  loadFlowDetail,
  loadLibrary,
  restoreFlowVersion,
  saveFlow,
  schema,
  seedSamples,
  updateNode,
  type Db,
} from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

// ADR 0013: an Organization sees its own Flows and Nodes plus the samples, and changes only its own.

let test: TestDatabase;
let db: Db;
let a: string;
let b: string;
const now = new Date("2026-11-16T09:00:00Z");
const who = "ann@example.com";
const definition: NodeDefinition = { name: "Lint", kind: "command", instructions: "", command: "pnpm lint", inputs: [], outputs: [] };

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  await db.execute(sql`truncate organization, flow, flow_version, node, run, batch cascade`);
  const orgs = await db.insert(schema.organization).values([{ slug: "a", name: "A" }, { slug: "b", name: "B" }]).returning();
  a = orgs[0]!.id;
  b = orgs[1]!.id;
  await seedSamples(db);
});

const sampleFlow = async () => (await db.select().from(schema.flow).where(sql`is_sample`).limit(1))[0]!;
const sampleNode = async () => (await db.select().from(schema.node).where(sql`is_sample`).limit(1))[0]!;
const graphOf = async (org: string, flowId: string) => {
  const d = (await loadFlowDetail(db, org, flowId))!;
  return { name: d.flow.name, nodes: d.nodes, edges: d.edges };
};

describe("Flows by Organization", () => {
  it("lists the Organization's own Flows and the samples, never another's", async () => {
    await createFlow(db, a, "Mine", who, now);
    await createFlow(db, b, "Theirs", who, now);
    const names = (await listFlowRows(db, a)).map((f) => f.name);
    expect(names).toContain("Mine");
    expect(names).not.toContain("Theirs");
    expect((await listFlows(db, a)).some((f) => f.isSample)).toBe(true);
  });

  it("creates and clones Flows into the Organization", async () => {
    const made = await createFlow(db, a, "Mine", who, now);
    const copy = (await cloneFlow(db, a, (await sampleFlow()).id, who, now))!;
    const rows = await db.select({ id: schema.flow.id, orgId: schema.flow.orgId }).from(schema.flow).where(sql`not is_sample`);
    expect(rows.filter((r) => [made.id, copy.id].includes(r.id)).map((r) => r.orgId)).toEqual([a, a]);
  });

  it("checks name clashes within the Organization only", async () => {
    await createFlow(db, b, "Shared name", who, now);
    const other = (await cloneFlow(db, b, (await createFlow(db, b, "Twin", who, now)).id, who, now))!;
    expect(other.name).toBe("Twin (copy)");
    await createFlow(db, a, "Twin", who, now);
    const mine = (await cloneFlow(db, a, (await listFlowRows(db, a)).find((f) => f.name === "Twin")!.id, who, now))!;
    expect(mine.name).toBe("Twin (copy)");
  });

  it("refuses to change a sample or another Organization's Flow", async () => {
    const sample = await sampleFlow();
    const theirs = await createFlow(db, b, "Theirs", who, now);
    expect(await saveFlow(db, a, sample.id, await graphOf(a, sample.id), who, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await saveFlow(db, a, theirs.id, { name: "x", nodes: [], edges: [] }, who, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await deleteFlow(db, a, sample.id, who, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await deleteFlow(db, a, theirs.id, who, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await loadFlowDetail(db, a, theirs.id)).toBeNull();
    expect(await cloneFlow(db, a, theirs.id, who, now)).toBeNull();
  });

  it("refuses a save that places another Organization's Node", async () => {
    const mine = await createFlow(db, a, "Mine", who, now);
    const theirNode = await createNode(db, b, definition, who, now);
    const graph = await graphOf(a, mine.id);
    const placed = { ...graph, nodes: [...graph.nodes, { id: crypto.randomUUID(), nodeId: theirNode.id, label: null, extraInstructions: "", enabledOptionalOutputs: [], x: 0, y: 0 }] };
    expect(await saveFlow(db, a, mine.id, placed, who, now)).toEqual({ ok: false, reason: "bad-ids" });
  });

  it("imports into the Organization and never reuses another Organization's Node", async () => {
    const theirNode = await createNode(db, b, definition, who, now);
    const made = await importFlow(db, a, { name: "Imported", nodes: [{ ref: "n", existingId: theirNode.id, definition }], placements: [{ id: "p", node: "n", label: null, extraInstructions: "", enabledOptionalOutputs: [], x: 0, y: 0 }], edges: [] }, who, now);
    expect(made.createdNodes).toBe(1);
    const nodes = await db.select({ orgId: schema.node.orgId }).from(schema.node).where(sql`name = 'Lint'`);
    expect(nodes.map((n) => n.orgId).sort()).toEqual([a, b].sort());
  });
});

describe("Nodes by Organization", () => {
  it("lists the Organization's Nodes and the samples", async () => {
    await createNode(db, a, definition, who, now);
    await createNode(db, b, { ...definition, name: "Theirs" }, who, now);
    const names = (await listLibraryRows(db, a)).map((n) => n.name);
    expect(names).toContain("Lint");
    expect(names).not.toContain("Theirs");
    expect((await loadLibrary(db, a)).map((n) => n.name)).not.toContain("Theirs");
  });

  it("refuses to edit or delete a sample or another Organization's Node", async () => {
    const sample = await sampleNode();
    const theirs = await createNode(db, b, definition, who, now);
    expect(await updateNode(db, a, sample.id, definition, who, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await deleteNode(db, a, sample.id)).toEqual({ ok: false, reason: "not-found" });
    expect(await updateNode(db, a, theirs.id, definition, who, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await deleteNode(db, a, theirs.id)).toEqual({ ok: false, reason: "not-found" });
  });
});

describe("Locks by Organization", () => {
  it("never name another Organization's Run on a shared sample", async () => {
    const sample = await sampleFlow();
    const [m] = await db.insert(schema.member).values({ email: who }).returning();
    const [batch] = await db.insert(schema.batch).values({ orgId: b, flowId: sample.id, starterMemberId: m!.id }).returning();
    const [project] = await db.insert(schema.project).values({ orgId: b, owner: "b", repo: "web", baseBranch: "main", enabledByEmail: who }).returning();
    await db.insert(schema.run).values({ orgId: b, batchId: batch!.id, projectId: project!.id, flowId: sample.id, flowSnapshot: {}, starterMemberId: m!.id });
    expect((await flowLocks(db, [sample.id], a)).get(sample.id)).toBeUndefined();
    expect((await flowLocks(db, [sample.id], b)).get(sample.id)).toBeDefined();
    const used = (await listLibraryRows(db, a)).flatMap((n) => n.usedBy).filter((u) => u.flowId === sample.id);
    expect(used.length).toBeGreaterThan(0);
    expect(used.every((u) => u.lock === null)).toBe(true);
  });
});

describe("Flow history by Organization", () => {
  it("is visible, restorable and clonable only in its Organization", async () => {
    const theirs = await createFlow(db, b, "Theirs", who, now);
    const [version] = await listFlowHistory(db, b, theirs.id);
    expect(await listFlowHistory(db, a, theirs.id)).toEqual([]);
    expect(await getFlowVersion(db, a, theirs.id, version!.id)).toBeNull();
    expect(await restoreFlowVersion(db, a, theirs.id, version!.id, who, now)).toEqual({ ok: false, reason: "not-found" });
    expect(await cloneFlowVersion(db, a, theirs.id, version!.id, who, now)).toEqual({ ok: false, reason: "not-found" });
    const cloned = await cloneFlowVersion(db, b, theirs.id, version!.id, who, now);
    expect(cloned.ok).toBe(true);
    // Samples' versions have no Organization; every other one here is B's.
    expect([...new Set((await db.select({ orgId: schema.flowVersion.orgId }).from(schema.flowVersion)).map((v) => v.orgId))].sort()).toEqual([b, null].sort());
  });
});
