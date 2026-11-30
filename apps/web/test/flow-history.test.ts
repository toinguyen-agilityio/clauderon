import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { listAudit, loadFlowDetail, schema, sql, type Db, type FlowGraphInput } from "@clauderon/db";
import { FakeClock, FakeGitHub, createTestDatabase, machineRow, memberRow, ownFlowId, projectRow, sampleFlowId, startSampleBatch, ticketRow, type TestDatabase, orgContext } from "@clauderon/testing";
import type { AppDeps, OrgContext } from "../src/server/deps";
import {
  cloneMyDeletedFlow,
  compareSnapshots,
  cloneMyFlow,
  createMyFlow,
  deleteMyFlow,
  restoreMyFlowVersion,
  saveMyFlow,
  viewFlowHistory,
  viewFlowVersion,
  type SnapshotView,
} from "../src/server/flows";
import { updateMyNode } from "../src/server/library";

let test: TestDatabase;
let db: Db;
/** The Organization the tests work in: Acme, as an Owner unless a test says otherwise. */
let org: OrgContext;
let deps: AppDeps;

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  org = await orgContext(db);
  await db.execute(sql`truncate member, machine, pairing, project, ticket, batch, run, attempt, output, audit_entry, flow, flow_version, node cascade`);
  deps = { db, operators: [], clock: new FakeClock(), publish: () => {}, command: async () => {}, github: new FakeGitHub() };
});

/** The editor's graph of a Flow, with a rename applied. */
async function graphOf(flowId: string, rename?: string): Promise<FlowGraphInput> {
  const d = (await loadFlowDetail(db, org.id, flowId))!;
  return { name: rename ?? d.flow.name, nodes: d.nodes, edges: d.edges };
}

describe("Flow history on the Flows page (issue #181)", () => {
  it("lists create, edit and delete with who and when, in plain words, newest first", async () => {
    const ann = await memberRow(db, "ann@example.com", "Ann");
    const bob = await memberRow(db, "bob@example.com", "Bob");
    const made = await createMyFlow(deps, org, ann, "Ship");
    if (!made.ok) throw new Error("create failed");
    expect(await saveMyFlow(deps, org, bob, made.flowId, await graphOf(made.flowId, "Ship it"))).toMatchObject({ ok: true });

    const view = (await viewFlowHistory(deps, org, made.flowId))!;
    expect(view).toMatchObject({ name: "Ship it", deleted: false, lock: null });
    expect(view.entries.map((e) => [e.label, e.actorName])).toEqual([
      ["Edited", "Bob"],
      ["Created", "Ann"],
    ]);
    expect(view.entries[0]!.summary).toEqual(['Flow renamed from "Ship" to "Ship it"']);

    expect(await deleteMyFlow(deps, org, ann, made.flowId)).toEqual({ ok: true });
    const after = (await viewFlowHistory(deps, org, made.flowId))!;
    expect(after.deleted).toBe(true);
    expect(after.entries.map((e) => e.label)).toEqual(["Deleted", "Edited", "Created"]);
    expect(await viewFlowHistory(deps, org, crypto.randomUUID())).toBeNull();
  });

  it("a version opens with the graph before and after it", async () => {
    await sampleFlowId(db); // seeds the Ticket Input Node placed below
    const [ticket] = await db.select({ id: schema.node.id }).from(schema.node).where(sql`${schema.node.slug} = 'ticket'`);
    const ann = await memberRow(db, "ann@example.com");
    const made = await createMyFlow(deps, org, ann, "Ship");
    if (!made.ok) throw new Error("create failed");
    const graph = await graphOf(made.flowId, "Ship 2");
    graph.nodes.push({ id: crypto.randomUUID(), nodeId: ticket!.id, label: null, extraInstructions: "", enabledOptionalOutputs: [], x: 0, y: 0 });
    await saveMyFlow(deps, org, ann, made.flowId, graph);
    const [latest] = (await viewFlowHistory(deps, org, made.flowId))!.entries;
    const version = (await viewFlowVersion(deps, org, made.flowId, latest!.id))!;
    expect([version.before?.name, version.after.name]).toEqual(["Ship", "Ship 2"]);
    expect(version.after.nodes.length).toBeGreaterThan(0);
    expect(version.after.links).toHaveLength(version.after.edges.length);
    expect(version).toMatchObject({ count: 2, newerId: null });
    expect(version.olderId).not.toBeNull();
    const oldest = (await viewFlowVersion(deps, org, made.flowId, version.olderId!))!;
    expect(oldest).toMatchObject({ before: null, olderId: null, newerId: latest!.id });
    expect(await viewFlowVersion(deps, org, made.flowId, crypto.randomUUID())).toBeNull();
  });

  it("compares two versions Node by Node and connection by connection", () => {
    const node = (name: string, instructions = "Do it.", kind = "agent") => ({ name, kind, instructions, extraInstructions: "" });
    const link = (from: string, to: string) => ({ from, output: "plan", to, input: "plan" });
    const snap = (nodes: SnapshotView["nodes"], links: SnapshotView["links"]): SnapshotView => ({ name: "F", nodes, links, edges: links.map((l) => `${l.from} → ${l.to}`) });
    const before = snap([node("Plan"), node("Review"), node("Old")], [link("Plan", "Review"), link("Plan", "Old")]);
    const after = snap([node("Plan"), node("Review", "Look closer."), node("Test", "pnpm test", "command")], [link("Plan", "Review"), link("Review", "Test")]);
    const diff = compareSnapshots(before, after);
    expect(diff.nodes.map((n) => [n.name, n.status])).toEqual([
      ["Plan", "same"],
      ["Review", "changed"],
      ["Test", "added"],
      ["Old", "removed"],
    ]);
    expect(diff.nodes[1]!.fields).toEqual(["instructions"]);
    expect(diff.links.map((l) => [l.link.to, l.status])).toEqual([
      ["Review", "same"],
      ["Test", "added"],
      ["Old", "removed"],
    ]);
    // Two Nodes of one name pair up in order; the first version has nothing to compare against.
    expect(compareSnapshots(snap([node("A"), node("A")], []), snap([node("A"), node("A", "New")], [])).nodes.map((n) => n.status)).toEqual(["same", "changed"]);
    expect(compareSnapshots(null, after).nodes.every((n) => n.status === "same")).toBe(true);
  });

  it("a deleted Flow keeps its history and a version can be cloned", async () => {
    const ann = await memberRow(db, "ann@example.com", "Ann");
    const bob = await memberRow(db, "bob@example.com", "Bob");
    const made = await createMyFlow(deps, org, ann, "Ship");
    if (!made.ok) throw new Error("create failed");
    await deleteMyFlow(deps, org, bob, made.flowId);
    const history = await viewFlowHistory(deps, org, made.flowId);
    expect(history).toMatchObject({ deleted: true, name: "Ship" });
    const copy = await cloneMyDeletedFlow(deps, org, ann, made.flowId, history!.entries[0]!.id);
    expect(copy).toMatchObject({ ok: true, name: "Ship" });
    expect(await cloneMyDeletedFlow(deps, org, ann, made.flowId, crypto.randomUUID())).toMatchObject({ ok: false });
  });

  it("restore brings a version back, records it, and is refused while a Run is active (FLW-7)", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const made = await createMyFlow(deps, org, ann, "Ship");
    if (!made.ok) throw new Error("create failed");
    await saveMyFlow(deps, org, ann, made.flowId, await graphOf(made.flowId, "Renamed"));
    const first = (await viewFlowHistory(deps, org, made.flowId))!.entries.at(-1)!;

    expect(await restoreMyFlowVersion(deps, org, ann, made.flowId, first.id)).toEqual({ ok: true });
    expect((await loadFlowDetail(db, org.id, made.flowId))!.flow.name).toBe("Ship");
    expect((await viewFlowHistory(deps, org, made.flowId))!.entries[0]).toMatchObject({ label: "Restored", restoredFromVersionId: first.id });
    expect(await restoreMyFlowVersion(deps, org, ann, made.flowId, crypto.randomUUID())).toMatchObject({ ok: false, error: expect.stringContaining("no longer exists") });

    const flowId = await ownFlowId(db, org.id);
    const machine = await machineRow(db, ann.id);
    const project = await projectRow(db);
    const ticket = await ticketRow(db, project.id, 1);
    await startSampleBatch(db, ann, machine.id, [ticket.id], new Date("2026-11-16T09:00:00Z"), "", undefined, flowId);
    const sampleVersion = (await viewFlowHistory(deps, org, flowId))!.entries[0]!;
    expect((await viewFlowHistory(deps, org, flowId))!.lock).not.toBeNull();
    expect(await restoreMyFlowVersion(deps, org, ann, flowId, sampleVersion.id)).toMatchObject({ ok: false, error: expect.stringContaining("Locked by Run") });
  });

  it("a library Node edit shows in the history of each Flow that uses it", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const flowId = await ownFlowId(db, org.id, "plan-and-deliver");
    // Samples are read-only (ADR 0013): the Node becomes the Organization's own to be edited.
    await db.update(schema.node).set({ isSample: false, orgId: org.id }).where(sql`slug = 'grill-a-plan'`);
    const [plan] = await db.select().from(schema.node).where(sql`slug = 'grill-a-plan'`);
    const result = await updateMyNode(deps, org, ann, plan!.id, { name: plan!.name, kind: plan!.kind, instructions: "A better plan", command: null, inputs: plan!.inputs, outputs: plan!.outputs });
    expect(result).toMatchObject({ ok: true });
    const [latest] = (await viewFlowHistory(deps, org, flowId))!.entries;
    expect(latest!.label).toBe("Library Node changed");
    expect(latest!.summary[0]).toContain("changed in the library (instructions edited)");
  });

  it("clone, audit entries keep their shape and now carry the version for the History link", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const flowId = await sampleFlowId(db);
    const copy = await cloneMyFlow(deps, org, ann, flowId);
    if (!copy.ok) throw new Error("clone failed");
    const { rows } = await listAudit(db, org.id, {});
    expect(rows[0]).toMatchObject({ action: "flow.create", subjectType: "flow", subjectId: copy.flowId, detail: { clonedFrom: flowId, versionId: expect.any(String) } });
    const [entry] = (await viewFlowHistory(deps, org, copy.flowId))!.entries;
    expect(entry).toMatchObject({ label: "Cloned", clonedFrom: flowId, id: (rows[0]!.detail as { versionId: string }).versionId });
  });

  it("masks known token patterns in instructions shown in a version (NFR-1)", async () => {
    const ann = await memberRow(db, "ann@example.com");
    const flowId = await ownFlowId(db, org.id);
    const token = "ghp_" + "d".repeat(30);
    const graph = await graphOf(flowId);
    await saveMyFlow(deps, org, ann, flowId, { ...graph, nodes: graph.nodes.map((n) => ({ ...n, extraInstructions: `token ${token}` })) });
    const [latest] = (await viewFlowHistory(deps, org, flowId))!.entries;
    const text = JSON.stringify(await viewFlowVersion(deps, org, flowId, latest!.id));
    expect(text).not.toContain(token);
    expect(text).toContain("•••");
  });

  it("nothing links to the removed /flows/deleted page", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, e.name);
        if (e.isDirectory()) walk(path);
        else if (/\.(tsx?|json)$/.test(e.name) && readFileSync(path, "utf8").includes("flows/deleted")) hits.push(path);
      }
    };
    walk(fileURLToPath(new URL("../src", import.meta.url)));
    expect(hits).toEqual([]);
    expect(existsSync(fileURLToPath(new URL("../src/app/(app)/flows/deleted", import.meta.url)))).toBe(false);
  });
});
