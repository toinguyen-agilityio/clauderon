import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFlow, loadFlowDetail, loadLibrary, schema, sql, type Db, type GatewayCommand } from "@clauderon/db";
import {
  FakeClock,
  FakeGitHub,
  createTestDatabase,
  memberRow,
  machineRow,
  projectRow,
  ownFlowId,
  sampleFlowId,
  ticketRow,
  orgContext,
  type TestDatabase,
} from "@clauderon/testing";
import type { AppDeps, OrgContext } from "../src/server/deps";
import { cloneMyFlow, createMyFlow, deleteMyFlow, editorData, exportMyFlow, importMyFlow, saveMyFlow, viewFlows } from "../src/server/flows";
import { startDialog } from "../src/server/start";
import { cloneMyNode, createMyNode, deleteMyNode, exportMyNodes, importMyNodes, updateMyNode, viewLibrary } from "../src/server/library";

let test: TestDatabase;
let db: Db;
/** The Organization the tests work in: Acme, as an Owner unless a test says otherwise. */
let org: OrgContext;
let deps: AppDeps;
let commands: GatewayCommand[];

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  org = await orgContext(db);
  await db.execute(sql`truncate member, machine, pairing, project, ticket, batch, run, attempt, output, audit_entry, flow, flow_version, node cascade`);
  commands = [];
  deps = {
    db,
    operators: [],
    clock: new FakeClock(),
    publish: () => {},
    command: async (c) => void commands.push(c),
    github: new FakeGitHub(),
  };
});

const actions = async () => (await db.select().from(schema.auditEntry)).map((a) => a.action);

async function withRun(flowId: string) {
  const ann = await memberRow(db, "ann@example.com", "Ann");
  const machine = await machineRow(db, ann.id);
  const project = await projectRow(db);
  const ticket = await ticketRow(db, project.id, 1);
  const { buildFlowSnapshot, startBatch } = await import("@clauderon/db");
  const started = await startBatch(
    db,
    { orgId: org.id, flowId, flowSnapshot: (await buildFlowSnapshot(db, flowId))!, starter: ann, machineId: machine.id, extraInstructions: "", ticketIds: [ticket.id] },
    new Date("2026-11-16T09:00:00Z"),
  );
  if (!started.ok) throw new Error("start failed");
  return { ann, flowId };
}

describe("Flows page (spec M2 §2)", () => {
  it("lists samples apart from Flows, each with Node count and no problems", async () => {
    await sampleFlowId(db);
    const { samples, flows } = await viewFlows(deps, org);
    expect(samples.map((f) => f.name).sort()).toEqual(["Basic ticket delivery", "Plan and deliver"]);
    expect(flows).toEqual([]);
    expect(samples.map((f) => [f.name, f.isSample, f.problems, f.nodeCount, f.lock])).toEqual([[expect.any(String), true, 0, expect.any(Number), null], [expect.any(String), true, 0, expect.any(Number), null]]);
    expect(samples.every((f) => f.nodeCount > 0)).toBe(true);
    // each Flow lists its Nodes for the row preview, the entry Ticket first
    expect(samples.every((f) => f.nodes.length === f.nodeCount && f.nodes[0]?.kind === "input")).toBe(true);
    // with its step: the Nodes that run side by side share one
    const plan = samples.find((f) => f.name === "Plan and deliver")!;
    const stepOf = (name: string) => plan.nodes.find((n) => n.name === name)?.step;
    expect(stepOf("Ticket")).toBe(0);
    expect(stepOf("Run tests")).toBe(stepOf("Capture screenshots"));
    expect(stepOf("Open a pull request")).toBe(stepOf("Run tests")! + 1);
    // the editing Member's name when they have one, else null
    expect(samples.every((f) => f.updatedByName === null)).toBe(true);
  });

  it("cloning the same Flow again names the copies '(copy 2)', '(copy 3)', so no two cloned Flows share a name", async () => {
    const flowId = await ownFlowId(db, org.id);
    const ann = await memberRow(db, "ann@example.com");
    const names: string[] = [];
    for (let i = 0; i < 3; i++) {
      const copy = await cloneMyFlow(deps, org, ann, flowId);
      if (!copy.ok) throw new Error("clone failed");
      names.push(copy.name);
    }
    expect(names).toEqual(["Basic ticket delivery (copy)", "Basic ticket delivery (copy 2)", "Basic ticket delivery (copy 3)"]);
  });

  it("T2-7: clone copies the placements and edges into an editable Flow named '<name> (copy)'; a sample cannot be deleted (ADR 0013)", async () => {
    const flowId = await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const nodesBefore = (await db.select().from(schema.node)).length;
    const copy = await cloneMyFlow(deps, org, ann, flowId);
    if (!copy.ok) throw new Error("clone failed");
    expect(copy.name).toBe("Basic ticket delivery (copy)");

    const [made] = await db.select().from(schema.flow).where(sql`${schema.flow.id} = ${copy.flowId}`);
    expect(made).toMatchObject({ isSample: false, clonedFromId: flowId, slug: null, updatedByEmail: "ann@example.com" });
    const [source, clone] = [await loadFlow(db, flowId), await loadFlow(db, copy.flowId)];
    expect(clone.nodes.map((n) => [n.nodeId, n.x, n.y, n.enabledOptionalOutputs]).sort()).toEqual(
      source.nodes.map((n) => [n.nodeId, n.x, n.y, n.enabledOptionalOutputs]).sort(),
    );
    expect(clone.edges).toHaveLength(source.edges.length);
    // Edges point at the copy's own placements, not the sample's.
    const own = new Set(clone.nodes.map((n) => n.id));
    expect(clone.edges.every((e) => own.has(e.fromFlowNodeId) && own.has(e.toFlowNodeId))).toBe(true);
    // Library Nodes are shared, not copied.
    expect(await db.select().from(schema.node)).toHaveLength(nodesBefore);

    expect(await deleteMyFlow(deps, org, ann, copy.flowId)).toEqual({ ok: true });
    expect(await deleteMyFlow(deps, org, ann, flowId)).toMatchObject({ ok: false });
    expect(await actions()).toEqual(["flow.create", "flow.delete"]);
  });

  it("T2-5: a Flow with an Active Run shows the lock, refuses delete on the server, and can still be cloned", async () => {
    const flowId = await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const copy = await cloneMyFlow(deps, org, ann, flowId);
    if (!copy.ok) throw new Error("clone failed");
    // A Run of the clone (FLW-7).
    const machine = await machineRow(db, ann.id);
    const project = await projectRow(db);
    const ticket = await ticketRow(db, project.id, 7);
    const { buildFlowSnapshot, startBatch } = await import("@clauderon/db");
    const snapshot = (await buildFlowSnapshot(db, copy.flowId))!;
    const started = await startBatch(db, { orgId: org.id, flowId: copy.flowId, flowSnapshot: snapshot, starter: ann, machineId: machine.id, extraInstructions: "", ticketIds: [ticket.id] }, new Date());
    if (!started.ok) throw new Error("start failed");

    const { flows } = await viewFlows(deps, org);
    expect(flows[0]!.lock).toEqual({ runId: started.runIds[0], state: "queued" });
    const refused = await deleteMyFlow(deps, org, ann, copy.flowId);
    expect(refused).toMatchObject({ ok: false, error: expect.stringContaining(`Locked by Run ${started.runIds[0]}`) });
    expect((await cloneMyFlow(deps, org, ann, copy.flowId)).ok).toBe(true);
    expect((await viewFlows(deps, org)).flows).toHaveLength(2);
  });

  it("New Flow: starts empty, opens editable, and a taken name gets 'Copy of'", async () => {
    await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    expect(await createMyFlow(deps, org, ann, "   ")).toEqual({ ok: false, error: "Give the Flow a name." });
    const made = await createMyFlow(deps, org, ann, "  My flow ");
    if (!made.ok) throw new Error("create failed");
    expect(made.name).toBe("My flow");
    const data = (await editorData(deps, org, made.flowId))!;
    expect(data.readOnly).toBe(false);
    expect(data.flow.isSample).toBe(false);
    expect(data.graph.nodes).toEqual([]);
    expect(data.graph.edges).toEqual([]);
    expect(await createMyFlow(deps, org, ann, "basic TICKET delivery")).toMatchObject({ ok: true, name: "Copy of basic TICKET delivery" });
    expect(await actions()).toEqual(["flow.create", "flow.create"]);
  });

  it("a failed or interrupted Run still locks its Flow against delete", async () => {
    const flowId = await ownFlowId(db, org.id);
    const { ann } = await withRun(flowId);
    for (const state of ["failed", "interrupted"] as const) {
      await db.update(schema.run).set({ state });
      expect(await deleteMyFlow(deps, org, ann, flowId)).toMatchObject({ ok: false, error: expect.stringContaining("Locked by Run") });
    }
    expect(await db.select().from(schema.flow).where(sql`${schema.flow.id} = ${flowId}`)).toHaveLength(1);
  });

  describe("a Start and a Delete of one Flow never interleave", () => {
    const settled = async (p: Promise<unknown>) => {
      let done = false;
      void p.then(() => (done = true));
      await new Promise((r) => setTimeout(r, 150));
      return done;
    };
    async function setUp() {
      const flowId = await ownFlowId(db, org.id);
      const { ann } = await withRun(flowId);
      await db.update(schema.run).set({ state: "succeeded" });
      const [machine] = await db.select().from(schema.machine);
      const [project] = await db.select().from(schema.project);
      const ticket = await ticketRow(db, project!.id, 2);
      const { buildFlowSnapshot, startBatch } = await import("@clauderon/db");
      const flowSnapshot = (await buildFlowSnapshot(db, flowId))!;
      const run = { flowId, flowSnapshot, machineId: machine!.id, starterMemberId: ann.id };
      const start = () => startBatch(db, { orgId: org.id, flowId, flowSnapshot, starter: ann, machineId: machine!.id, extraInstructions: "", ticketIds: [ticket.id] }, new Date());
      return { flowId, ann, ticket, run, start };
    }

    it("a Start waits for a Delete that holds the Flow, then finds it gone", async () => {
      const { flowId, start } = await setUp();
      let release!: () => void;
      const held = new Promise<void>((r) => (release = r));
      const deleting = db.transaction(async (tx) => {
        await tx.execute(sql`select id from flow where id = ${flowId} for update`);
        await held;
        await tx.execute(sql`delete from flow where id = ${flowId}`);
      });
      await new Promise((r) => setTimeout(r, 50));
      const starting = start();
      expect(await settled(starting)).toBe(false);
      release();
      await deleting;
      expect(await starting).toEqual({ ok: false, reason: "flow-deleted" });
      expect(await db.select().from(schema.run)).toHaveLength(1);
    });

    it("a Delete waits for a Start that holds the Flow, then is refused by its Run", async () => {
      const { flowId, ann, ticket, run } = await setUp();
      let release!: () => void;
      const held = new Promise<void>((r) => (release = r));
      const starting = db.transaction(async (tx) => {
        await tx.execute(sql`select id from flow where id = ${flowId} for key share`);
        const [b] = await tx.insert(schema.batch).values({ orgId: org.id, flowId, starterMemberId: ann.id, extraInstructions: "" }).returning();
        await tx.insert(schema.run).values({ ...run, orgId: org.id, batchId: b!.id, ticketId: ticket.id, state: "queued", queuedAt: new Date() });
        await held;
      });
      await new Promise((r) => setTimeout(r, 50));
      const deleting = deleteMyFlow(deps, org, ann, flowId);
      expect(await settled(deleting)).toBe(false);
      release();
      await starting;
      expect(await deleting).toMatchObject({ ok: false, error: expect.stringContaining("Locked by Run") });
      expect(await db.select().from(schema.flow).where(sql`${schema.flow.id} = ${flowId}`)).toHaveLength(1);
    });
  });

  it("a row previews a Node under the label set in the Flow, not its library name", async () => {
    const flowId = await ownFlowId(db, org.id);
    const [placement] = await db.select().from(schema.flowNode).where(sql`${schema.flowNode.flowId} = ${flowId}`);
    await db.update(schema.flowNode).set({ label: "Renamed in the Flow" }).where(sql`${schema.flowNode.id} = ${placement!.id}`);
    const row = (await viewFlows(deps, org)).flows.find((f) => f.id === flowId)!;
    expect(row.nodes.map((n) => n.name)).toContain("Renamed in the Flow");
  });

  it("a Flow whose Runs have all ended can be deleted, and its Runs stay in the history under its old name", async () => {
    const flowId = await ownFlowId(db, org.id);
    const { ann } = await withRun(flowId);
    await db.update(schema.run).set({ state: "succeeded" });
    const view = await viewFlows(deps, org);
    expect(view.flows.find((f) => f.id === flowId)!.runCount).toBe(1);
    const name = view.flows.find((f) => f.id === flowId)!.name;

    expect(await deleteMyFlow(deps, org, ann, flowId)).toEqual({ ok: true });
    expect((await viewFlows(deps, org)).flows.some((f) => f.id === flowId)).toBe(false);
    const runs = await db.select().from(schema.run);
    expect(runs).toHaveLength(1);
    expect(runs[0]!.flowId).toBeNull();
    expect((await db.select().from(schema.batch))[0]!.flowId).toBeNull();
    const { listRuns } = await import("@clauderon/db");
    expect((await listRuns(db, org.id, {})).rows.map((r) => r.flowName)).toEqual([name]);
  });
});

describe("Canvas editor save (spec M2 §3)", () => {
  async function cloneOf(slug: string) {
    const flowId = await sampleFlowId(db, slug);
    const ann = await memberRow(db, "ann@example.com", "Ann");
    const copy = await cloneMyFlow(deps, org, ann, flowId);
    if (!copy.ok) throw new Error("clone failed");
    return { ann, flowId, copyId: copy.flowId };
  }

  it("a sample opens read-only and a save of it is refused (ADR 0013); its clone is the Organization's to edit", async () => {
    const flowId = await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const data = (await editorData(deps, org, flowId))!;
    expect(data.readOnly).toBe(true);
    expect(await saveMyFlow(deps, org, ann, flowId, { name: "Edited sample", ...data.graph })).toMatchObject({ ok: false });
    expect((await loadFlowDetail(db, org.id, flowId))!.flow).toMatchObject({ name: "Basic ticket delivery", isSample: true });
  });

  it("saves a moved Node and a new name, with an audit entry, and keeps the Flow startable", async () => {
    const { ann, copyId } = await cloneOf("basic-ticket-delivery");
    const data = (await editorData(deps, org, copyId))!;
    expect(data.readOnly).toBe(false);
    const nodes = data.graph.nodes.map((n, i) => (i === 0 ? { ...n, x: 321, y: 123 } : n));
    expect(await saveMyFlow(deps, org, ann, copyId, { name: "My flow", nodes, edges: data.graph.edges })).toEqual({ ok: true, problems: 0 });
    const saved = (await loadFlowDetail(db, org.id, copyId))!;
    expect(saved.flow.name).toBe("My flow");
    expect(saved.nodes.find((n) => n.id === nodes[0]!.id)).toMatchObject({ x: 321, y: 123 });
    expect((await db.select().from(schema.auditEntry)).map((a) => a.action)).toContain("flow.update");
    const ticket = await ticketRow(db, (await projectRow(db)).id, 1);
    expect((await startDialog(deps, org, ann, [ticket.id])).flows.map((f) => f.id)).toContain(copyId);
  });

  it("T2-4 (A3): a plan -> issue edge is saved, counts as a problem, and the Start dialog no longer offers the Flow", async () => {
    const { ann, copyId } = await cloneOf("plan-and-deliver");
    const library = await loadLibrary(db, org.id);
    const data = (await editorData(deps, org, copyId))!;
    const placed = (name: string) => data.graph.nodes.find((n) => library.find((l) => l.id === n.nodeId)!.name === name)!;
    const edge = { id: crypto.randomUUID(), fromFlowNodeId: placed("Grill a plan").id, fromOutput: "plan", toFlowNodeId: placed("Code a change").id, toInput: "issue" };

    const result = await saveMyFlow(deps, org, ann, copyId, { name: data.flow.name, nodes: data.graph.nodes, edges: [...data.graph.edges, edge] });
    expect(result).toMatchObject({ ok: true });
    expect((result as { problems: number }).problems).toBeGreaterThan(0);
    const flows = (await viewFlows(deps, org)).flows;
    expect(flows[0]!.problems).toBeGreaterThan(0);
    const ticket = await ticketRow(db, (await projectRow(db)).id, 1);
    expect((await startDialog(deps, org, ann, [ticket.id])).flows.map((f) => f.id)).not.toContain(copyId);
  });

  it("T2-5: updating a Flow with an Active Run is refused by the server, naming the Run", async () => {
    const { ann, copyId } = await cloneOf("basic-ticket-delivery");
    const machine = await machineRow(db, ann.id);
    const ticket = await ticketRow(db, (await projectRow(db)).id, 5);
    const { buildFlowSnapshot, startBatch } = await import("@clauderon/db");
    const started = await startBatch(
      db,
      { orgId: org.id, flowId: copyId, flowSnapshot: (await buildFlowSnapshot(db, copyId))!, starter: ann, machineId: machine.id, extraInstructions: "", ticketIds: [ticket.id] },
      new Date(),
    );
    if (!started.ok) throw new Error("start failed");
    const data = (await editorData(deps, org, copyId))!;
    expect(data.readOnly).toBe(true);
    const refused = await saveMyFlow(deps, org, ann, copyId, { name: "changed", nodes: data.graph.nodes, edges: data.graph.edges });
    expect(refused).toMatchObject({ ok: false, error: expect.stringContaining(`Locked by Run ${started.runIds[0]}`) });
    expect((await loadFlowDetail(db, org.id, copyId))!.flow.name).toBe("Basic ticket delivery (copy)");
  });

  it("refuses a graph that reuses another Flow's placement ids or is malformed", async () => {
    const { ann, flowId, copyId } = await cloneOf("basic-ticket-delivery");
    const mine = (await editorData(deps, org, copyId))!;
    const theirs = (await editorData(deps, org, flowId))!;
    const stolen = [{ ...mine.graph.nodes[0]!, id: theirs.graph.nodes[0]!.id }];
    expect(await saveMyFlow(deps, org, ann, copyId, { name: "x", nodes: stolen, edges: [] })).toMatchObject({ ok: false });
    expect(await saveMyFlow(deps, org, ann, copyId, { name: "  ", nodes: mine.graph.nodes, edges: mine.graph.edges })).toMatchObject({ ok: false });
    expect(await saveMyFlow(deps, org, ann, copyId, { name: "x", nodes: [{ ...mine.graph.nodes[0]!, id: "not-a-uuid" }], edges: [] })).toMatchObject({ ok: false });
    // Nothing was changed by the refused saves.
    expect((await loadFlowDetail(db, org.id, copyId))!.nodes).toHaveLength(mine.graph.nodes.length);
  });
});

describe("Node panel (spec M2 §3, FLW-6)", () => {
  it("saves a label, extra instructions and optional Outputs for a placement", async () => {
    const flowId = await ownFlowId(db, org.id);
    const ann = await memberRow(db, "ann@example.com");
    const copy = await cloneMyFlow(deps, org, ann, flowId);
    if (!copy.ok) throw new Error("clone failed");
    const library = await loadLibrary(db, org.id);
    const data = (await editorData(deps, org, copy.flowId))!;
    const code = data.graph.nodes.find((n) => library.find((l) => l.id === n.nodeId)!.name === "Code a change")!;
    const nodes = data.graph.nodes.map((n) => (n.id === code.id ? { ...n, label: "Write the fix", extraInstructions: "Keep the API.", enabledOptionalOutputs: ["summary"] } : n));
    expect(await saveMyFlow(deps, org, ann, copy.flowId, { name: data.flow.name, nodes, edges: data.graph.edges })).toMatchObject({ ok: true });
    const saved = (await loadFlowDetail(db, org.id, copy.flowId))!.nodes.find((n) => n.id === code.id)!;
    expect(saved).toMatchObject({ label: "Write the fix", extraInstructions: "Keep the API.", enabledOptionalOutputs: ["summary"] });
    // The placement's label reaches a Run's snapshot, and its extra instructions reach the Agent prompt (spec M1 §4.2).
    const { buildFlowSnapshot } = await import("@clauderon/db");
    const snapshotNode = (await buildFlowSnapshot(db, copy.flowId))!.nodes.find((n) => n.id === code.id)!;
    expect(snapshotNode).toMatchObject({ name: "Write the fix", extraInstructions: "Keep the API." });
  });

  it("T2-10: turning off an optional Output that has an edge adds a problem, and saving still works", async () => {
    // Plan and deliver already sends the optional `summary` of Code a change to Open a pull request.
    const flowId = await ownFlowId(db, org.id, "plan-and-deliver");
    const ann = await memberRow(db, "ann@example.com");
    const copy = await cloneMyFlow(deps, org, ann, flowId);
    if (!copy.ok) throw new Error("clone failed");
    const library = await loadLibrary(db, org.id);
    const data = (await editorData(deps, org, copy.flowId))!;
    const code = data.graph.nodes.find((n) => library.find((l) => l.id === n.nodeId)!.name === "Code a change")!;
    expect(code.enabledOptionalOutputs).toEqual(["summary"]);
    expect(await saveMyFlow(deps, org, ann, copy.flowId, { name: data.flow.name, nodes: data.graph.nodes, edges: data.graph.edges })).toEqual({ ok: true, problems: 0 });
    const off = data.graph.nodes.map((n) => (n.id === code.id ? { ...n, enabledOptionalOutputs: [] } : n));
    expect(await saveMyFlow(deps, org, ann, copy.flowId, { name: data.flow.name, nodes: off, edges: data.graph.edges })).toEqual({ ok: true, problems: 1 });
  });
});

describe("Export and import a Flow (issue #98)", () => {
  const exported = async (flowId: string) => {
    const result = await exportMyFlow(deps, org, flowId);
    if (!result.ok) throw new Error(result.error);
    return result;
  };

  it("round trips a sample Flow into a new Flow of the member's own, without touching anything", async () => {
    const sample = await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const { json, filename } = await exported(sample);
    expect(filename).toBe("basic-ticket-delivery.flow.json");
    expect(json).not.toContain("ann@example.com");

    const nodesBefore = (await viewLibrary(deps, org)).length;
    const result = await importMyFlow(deps, org, ann, json);
    if (!result.ok) throw new Error(result.error);
    // The sample already has this name, so the copy gets another; every Node is reused.
    expect(result.name).toBe("Copy of Basic ticket delivery");
    expect(result.createdNodes).toBe(0);
    expect((await viewLibrary(deps, org)).length).toBe(nodesBefore);

    const copy = await loadFlowDetail(db, org.id, result.flowId);
    const original = await loadFlowDetail(db, org.id, sample);
    expect(copy!.flow.isSample).toBe(false);
    expect(copy!.nodes.map((n) => [n.nodeId, n.label, n.x, n.y]).sort()).toEqual(original!.nodes.map((n) => [n.nodeId, n.label, n.x, n.y]).sort());
    expect(copy!.edges).toHaveLength(original!.edges.length);
    expect((await viewFlows(deps, org)).flows.find((f) => f.id === result.flowId)!.problems).toBe(0);
    expect((await viewFlows(deps, org)).samples).toHaveLength(2);
    expect(await actions()).toContain("flow.create");
  });

  it("creates the Nodes a file brings that this library lacks, and renames one that only shares a name", async () => {
    const sample = await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const file = JSON.parse((await exported(sample)).json);
    // A new Node, and a Node that shares a name with a sample but is different.
    const agent = file.nodes.find((n: { kind: string }) => n.kind === "agent");
    const original = agent.name;
    agent.instructions = "A different prompt.";
    const result = await importMyFlow(deps, org, ann, JSON.stringify({ ...file, name: "Brand new flow" }));
    if (!result.ok) throw new Error(result.error);
    expect(result.name).toBe("Brand new flow");
    expect(result.createdNodes).toBeGreaterThan(0);
    const library = await viewLibrary(deps, org);
    const made = library.find((n) => n.name === "Copy of " + original);
    expect(made).toMatchObject({ isSample: false, instructions: "A different prompt." });
    // The sample Node is untouched.
    expect(library.find((n) => n.name === original)).toMatchObject({ isSample: true });
  });

  it("imports into an empty library: every Node, the Ticket Node included, is created and the Flow is restored", async () => {
    const sample = await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const { json } = await exported(sample);
    const original = await loadFlowDetail(db, org.id, sample);
    await db.execute(sql`truncate flow, flow_version, node cascade`);
    expect(await viewLibrary(deps, org)).toHaveLength(0);

    const result = await importMyFlow(deps, org, ann, json);
    if (!result.ok) throw new Error(result.error);
    expect(result.name).toBe("Basic ticket delivery");
    const library = await viewLibrary(deps, org);
    expect(result.createdNodes).toBe(library.length);
    expect(library.filter((n) => n.kind === "input")).toHaveLength(1);
    expect(library.every((n) => !n.isSample)).toBe(true);
    const copy = await loadFlowDetail(db, org.id, result.flowId);
    expect(copy!.nodes).toHaveLength(original!.nodes.length);
    expect(copy!.edges).toHaveLength(original!.edges.length);
    expect((await viewFlows(deps, org)).flows.find((f) => f.id === result.flowId)!.problems).toBe(0);
  });

  it("a Ticket Node that breaks the Ticket contract is refused and nothing is created", async () => {
    const sample = await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const file = JSON.parse((await exported(sample)).json);
    file.nodes.find((n: { kind: string }) => n.kind === "input").outputs = [{ name: "shot", type: "screenshot", optional: false }];
    await db.execute(sql`truncate flow, flow_version, node cascade`);
    expect(await importMyFlow(deps, org, ann, JSON.stringify(file))).toMatchObject({ ok: false });
    expect(await db.select().from(schema.node)).toHaveLength(0);
    expect(await db.select().from(schema.flow)).toHaveLength(0);
  });

  it("an invalid file creates nothing", async () => {
    await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const flowsBefore = await db.select().from(schema.flow);
    const nodesBefore = await db.select().from(schema.node);
    for (const text of ["{oops", JSON.stringify({ format: "clauderon-flow", version: 2 }), JSON.stringify({ format: "clauderon-flow", version: 1, name: "x", nodes: [], placements: [{ id: "a", node: "n" }], edges: [] })]) {
      expect(await importMyFlow(deps, org, ann, text)).toMatchObject({ ok: false });
    }
    expect(await db.select().from(schema.flow)).toHaveLength(flowsBefore.length);
    expect(await db.select().from(schema.node)).toHaveLength(nodesBefore.length);
  });
});

describe("Node library (spec M2 §4)", () => {
  const lint = (extra: object = {}) => ({
    name: "Lint",
    kind: "command",
    instructions: "",
    command: "npm run lint",
    inputs: [{ name: "branch", type: "branch", required: true }],
    outputs: [{ name: "report", type: "summary", optional: false }],
    ...extra,
  });

  /** A Flow of its own that uses the custom Lint Node, fed by the branch of Code a change. */
  async function flowUsingLint() {
    const ann = await memberRow(db, "ann@example.com", "Ann");
    const sample = await sampleFlowId(db);
    const copy = await cloneMyFlow(deps, org, ann, sample);
    if (!copy.ok) throw new Error("clone failed");
    expect(await createMyNode(deps, org, ann, lint())).toMatchObject({ ok: true });
    const library = await loadLibrary(db, org.id);
    const lintId = library.find((n) => n.name === "Lint")!.id;
    const data = (await editorData(deps, org, copy.flowId))!;
    const placed = (name: string) => data.graph.nodes.find((n) => library.find((l) => l.id === n.nodeId)!.name === name)!;
    const placement = { id: crypto.randomUUID(), nodeId: lintId, label: null, extraInstructions: "", enabledOptionalOutputs: [], x: 0, y: 0 };
    const edges = [
      ...data.graph.edges,
      { id: crypto.randomUUID(), fromFlowNodeId: placed("Code a change").id, fromOutput: "branch", toFlowNodeId: placement.id, toInput: "branch" },
    ];
    expect(await saveMyFlow(deps, org, ann, copy.flowId, { name: data.flow.name, nodes: [...data.graph.nodes, placement], edges })).toEqual({ ok: true, problems: 0 });
    return { ann, lintId, flowId: copy.flowId };
  }

  it("any Member creates a Node; the Ticket kind and a bad definition are refused; audit node.create", async () => {
    const ann = await memberRow(db, "ann@example.com");
    expect(await createMyNode(deps, org, ann, lint())).toEqual({ ok: true, flows: 0, withProblems: 0 });
    expect(await createMyNode(deps, org, ann, lint({ kind: "ticket" }))).toMatchObject({ ok: false });
    expect(await createMyNode(deps, org, ann, lint({ command: "" }))).toEqual({ ok: false, error: "A Command Node needs a command." });
    expect((await viewLibrary(deps, org)).find((n) => n.name === "Lint")).toMatchObject({ isSample: false, kind: "command", usedBy: [] });
    expect(await actions()).toEqual(["node.create"]);
  });

  it("issue #94: cloning a sample Node makes an editable copy, avoids a name clash and leaves the sample alone", async () => {
    await sampleFlowId(db);
    const ann = await memberRow(db, "ann@example.com");
    const find = async (name: string) => (await viewLibrary(deps, org)).find((n) => n.name === name)!;
    const sample = await find("Code a change");
    expect(sample.isSample).toBe(true);

    const first = await cloneMyNode(deps, org, ann, sample.id);
    expect(first).toMatchObject({ ok: true, name: "Copy of Code a change" });
    const copy = await find("Copy of Code a change");
    expect(copy).toMatchObject({ isSample: false, kind: sample.kind, instructions: sample.instructions, command: sample.command, inputs: sample.inputs, outputs: sample.outputs, usedBy: [] });

    // A second clone does not clash with the first.
    expect(await cloneMyNode(deps, org, ann, sample.id)).toMatchObject({ ok: true, name: "Copy of Code a change (2)" });

    // The sample is unchanged and its Flows still use it.
    expect(await find("Code a change")).toEqual(sample);
    expect(await actions()).toEqual(["node.create", "node.create"]);

    // Only samples are cloned; the Ticket sample is refused.
    expect(await cloneMyNode(deps, org, ann, copy.id)).toEqual({ ok: false, error: "Only sample Nodes can be cloned." });
    const ticket = (await viewLibrary(deps, org)).find((n) => n.kind === "input")!;
    expect(await cloneMyNode(deps, org, ann, ticket.id)).toMatchObject({ ok: false });
    expect(await cloneMyNode(deps, org, ann, crypto.randomUUID())).toEqual({ ok: false, error: "That Node no longer exists." });
  });

  describe("import and export Nodes (issue #116)", () => {
    const file = (...nodes: object[]) => JSON.stringify({ format: "clauderon-nodes", version: 1, nodes });
    const agent = { name: "Review", kind: "agent", instructions: "Review the branch.", command: null, inputs: [{ name: "branch", type: "branch", required: true }], outputs: [{ name: "summary", type: "summary", optional: false }] };
    const find = async (name: string) => (await viewLibrary(deps, org)).find((n) => n.name === name);

    it("imports into an empty library, with one audit entry per Node", async () => {
      const ann = await memberRow(db, "ann@example.com");
      const result = await importMyNodes(deps, org, ann, file(agent, lint()));
      expect(result).toMatchObject({ ok: true, skipped: [], tickets: [] });
      expect(result.ok && result.created.map((c) => c.name)).toEqual(["Review", "Lint"]);
      expect(await find("Review")).toMatchObject({ isSample: false, kind: "agent", usedBy: [] });
      expect(await actions()).toEqual(["node.create", "node.create"]);
    });

    it("skips a Node the library already has and renames a different one with the same name", async () => {
      const ann = await memberRow(db, "ann@example.com");
      await importMyNodes(deps, org, ann, file(agent));
      const again = await importMyNodes(deps, org, ann, file(agent, { ...agent, instructions: "Something else." }));
      expect(again).toMatchObject({ ok: true, skipped: ["Review"] });
      expect(again.ok && again.created.map((c) => c.name)).toEqual(["Copy of Review"]);
      expect((await find("Review"))!.instructions).toBe("Review the branch.");
      expect(await find("Copy of Review")).toBeDefined();
      // The same Node twice in one file is created once.
      const twice = await importMyNodes(deps, org, ann, file(lint(), lint()));
      expect(twice).toMatchObject({ ok: true, skipped: ["Lint"] });
    });

    it("creates nothing and names the Node when any entry is invalid, or the file is not a Node file", async () => {
      const ann = await memberRow(db, "ann@example.com");
      const bad = await importMyNodes(deps, org, ann, file(agent, lint({ name: "Broken", command: "" })));
      expect(bad).toEqual({ ok: false, error: 'Node "Broken": A Command Node needs a command.' });
      expect(await find("Review")).toBeUndefined();
      expect(await importMyNodes(deps, org, ann, "not json")).toMatchObject({ ok: false });
      expect(await importMyNodes(deps, org, ann, JSON.stringify({ format: "clauderon-flow", version: 1 }))).toMatchObject({ ok: false });
      expect(await importMyNodes(deps, org, ann, file())).toMatchObject({ ok: false });
      expect(await actions()).toEqual([]);
    });

    it("skips a Ticket entry with a message and still creates the rest", async () => {
      const ann = await memberRow(db, "ann@example.com");
      const result = await importMyNodes(deps, org, ann, file({ ...agent, name: "Ticket", kind: "ticket" }, agent));
      expect(result).toMatchObject({ ok: true, tickets: ["Ticket"] });
      expect(result.ok && result.created.map((c) => c.name)).toEqual(["Review"]);
      expect(await find("Ticket")).toBeUndefined();
    });

    it("exports Nodes to a file that imports back, with no ids or dates and tokens masked", async () => {
      const ann = await memberRow(db, "ann@example.com");
      await importMyNodes(deps, org, ann, file({ ...agent, instructions: "Use ghp_abcdefghijklmnopqrstuvwxyz0123456789 to review." }, lint()));
      const ids = (await viewLibrary(deps, org)).map((n) => n.id);
      const exported = await exportMyNodes(deps, org, ids);
      if (!exported.ok) throw new Error(exported.error);
      expect(exported.json).not.toMatch(/ghp_abcdef/);
      const parsed = JSON.parse(exported.json) as { nodes: object[] };
      expect(parsed.nodes).toHaveLength(2);
      for (const n of parsed.nodes) expect(Object.keys(n).sort()).toEqual(["command", "inputs", "instructions", "kind", "name", "outputs"]);
      expect(await exportMyNodes(deps, org, [crypto.randomUUID()])).toEqual({ ok: false, error: "That Node no longer exists." });
      // Back into the same library: both Nodes already exist (the masked one differs, so it is a copy).
      const back = await importMyNodes(deps, org, ann, exported.json);
      expect(back).toMatchObject({ ok: true, skipped: ["Lint"] });
    });
  });

  it("T2-6: editing an unlocked Node re-validates every Flow using it and says how many changed", async () => {
    const { ann, lintId, flowId } = await flowUsingLint();
    expect((await viewLibrary(deps, org)).find((n) => n.id === lintId)!.usedBy.map((u) => u.flowId)).toEqual([flowId]);
    // Renaming keeps the Flow valid.
    expect(await updateMyNode(deps, org, ann, lintId, lint({ name: "Lint code" }))).toEqual({ ok: true, flows: 1, withProblems: 0 });
    // Dropping the input the Flow feeds gives that Flow a problem, and the change is saved.
    expect(await updateMyNode(deps, org, ann, lintId, lint({ inputs: [] }))).toEqual({ ok: true, flows: 1, withProblems: 1 });
    expect((await viewFlows(deps, org)).flows[0]!.problems).toBeGreaterThan(0);
    expect(await actions()).toEqual(expect.arrayContaining(["node.create", "node.update"]));
  });

  it("T2-6: editing or deleting a Node used by a locked Flow is refused, naming the Flow and the Run", async () => {
    const { ann, lintId, flowId } = await flowUsingLint();
    const machine = await machineRow(db, ann.id);
    const ticket = await ticketRow(db, (await projectRow(db)).id, 9);
    const { buildFlowSnapshot, startBatch } = await import("@clauderon/db");
    const started = await startBatch(
      db,
      { orgId: org.id, flowId, flowSnapshot: (await buildFlowSnapshot(db, flowId))!, starter: ann, machineId: machine.id, extraInstructions: "", ticketIds: [ticket.id] },
      new Date(),
    );
    if (!started.ok) throw new Error("start failed");
    const edited = await updateMyNode(deps, org, ann, lintId, lint({ command: "npm run lint:fix" }));
    expect(edited).toMatchObject({ ok: false, error: expect.stringContaining("Basic ticket delivery (copy)") });
    expect(edited).toMatchObject({ error: expect.stringContaining(started.runIds[0]!) });
    expect(await deleteMyNode(deps, org, ann, lintId)).toMatchObject({ ok: false, error: expect.stringContaining("locked") });
    expect((await viewLibrary(deps, org)).find((n) => n.id === lintId)!.command).toBe("npm run lint");
  });

  it("a Node still used by a Flow cannot be deleted; an unused one can; samples never (ADR 0013)", async () => {
    const { ann, lintId } = await flowUsingLint();
    expect(await deleteMyNode(deps, org, ann, lintId)).toMatchObject({ ok: false, error: expect.stringContaining("Used by Basic ticket delivery (copy)") });
    const spare = await createMyNode(deps, org, ann, lint({ name: "Spare" }));
    expect(spare.ok).toBe(true);
    const spareId = (await viewLibrary(deps, org)).find((n) => n.name === "Spare")!.id;
    expect(await deleteMyNode(deps, org, ann, spareId)).toEqual({ ok: true, flows: 0, withProblems: 0 });

    // "Draft a plan" is a sample no Flow places; still, samples are read-only.
    const sampleNode = (await viewLibrary(deps, org)).find((n) => n.isSample && n.name === "Draft a plan")!;
    expect(sampleNode.usedBy).toEqual([]);
    expect(await updateMyNode(deps, org, ann, sampleNode.id, lint({ name: "Draft a plan v2" }))).toMatchObject({ ok: false });
    expect(await deleteMyNode(deps, org, ann, sampleNode.id)).toMatchObject({ ok: false });
  });

  it("T2-11: every Flow and Node change writes an audit entry with the Member's email", async () => {
    const { ann, lintId } = await flowUsingLint();
    await updateMyNode(deps, org, ann, lintId, lint({ name: "Lint 2" }));
    const entries = await db.select().from(schema.auditEntry);
    expect(entries.map((e) => e.action)).toEqual(expect.arrayContaining(["flow.create", "flow.update", "node.create", "node.update"]));
    expect(entries.every((e) => e.actorEmail === "ann@example.com")).toBe(true);
  });
});
