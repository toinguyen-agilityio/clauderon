import { and, asc, desc, eq, inArray, isNull, ne, notInArray, or, sql } from "drizzle-orm";
import { CLAUDE_MODELS, GRILL_EXITS, type GrillExit, NODE_KINDS, OUTPUT_TYPES, type ClaudeModel, type Flow, type NodeDefinition, type FlowSnapshot, type LibraryNode, type NodeInput, type NodeOutput } from "@clauderon/core";
import type { Db } from "./client";
import { recordFlowVersion } from "./flow-history";
import { batch, flow, flowEdge, flowNode, flowVersion, node, run } from "./schema";

const isOutputType = (t: string): t is NodeInput["type"] => (OUTPUT_TYPES as readonly string[]).includes(t);

/** The Flows an Organization can read: its own and the samples (ADR 0013). Only its own can change. */
export const flowVisibleTo = (orgId: string) => or(eq(flow.orgId, orgId), isNull(flow.orgId));
/** The library Nodes an Organization can read and place: its own and the samples. */
export const nodeVisibleTo = (orgId: string) => or(eq(node.orgId, orgId), isNull(node.orgId));

/** The Node library in the shape the domain core validates. */
export async function loadLibrary(db: Db, orgId: string): Promise<LibraryNode[]> {
  const rows = await db.select().from(node).where(nodeVisibleTo(orgId));
  return rows.map((n) => ({
    id: n.id,
    name: n.name,
    kind: NODE_KINDS.includes(n.kind) ? n.kind : "agent",
    inputs: n.inputs.filter((i) => isOutputType(i.type)) as NodeInput[],
    outputs: n.outputs.filter((o) => isOutputType(o.type)) as NodeOutput[],
  }));
}

/**
 * What a library Node does, by Node id (#321): its instructions or shell command, an Agent or
 * Grill Node's model and turn limit, and when a Grill Node finishes.
 */
export type LibraryNodeSettings = { instructions: string; command: string | null; model: string | null; maxTurns: number | null; grillExit: GrillExit | null };

export async function loadLibrarySettings(db: Db, orgId: string): Promise<Record<string, LibraryNodeSettings>> {
  const rows = await db
    .select({ id: node.id, instructions: node.instructions, command: node.command, model: node.model, maxTurns: node.maxTurns, grillExit: node.grillExit })
    .from(node)
    .where(nodeVisibleTo(orgId));
  return Object.fromEntries(
    rows.map(({ id, grillExit, ...settings }) => [id, { ...settings, grillExit: (GRILL_EXITS as readonly string[]).includes(grillExit ?? "") ? (grillExit as GrillExit) : null }]),
  );
}

export async function loadFlow(db: Db, flowId: string): Promise<Flow> {
  const nodes = await db.select().from(flowNode).where(eq(flowNode.flowId, flowId));
  const edges = await db.select().from(flowEdge).where(eq(flowEdge.flowId, flowId));
  return {
    nodes: nodes.map((n) => ({ id: n.id, nodeId: n.nodeId, x: n.x, y: n.y, enabledOptionalOutputs: n.enabledOptionalOutputs, sessionFrom: n.sessionFromFlowNodeId })),
    edges: edges.map((e) => ({
      id: e.id,
      fromFlowNodeId: e.fromFlowNodeId,
      fromOutput: e.fromOutput,
      toFlowNodeId: e.toFlowNodeId,
      toInput: e.toInput,
    })),
  };
}

export async function listFlows(db: Db, orgId: string) {
  return db.select().from(flow).where(flowVisibleTo(orgId)).orderBy(flow.name);
}

/** The Flow as it is now, frozen into `run.flow_snapshot` at Start. */
export async function buildFlowSnapshot(db: Db, flowId: string): Promise<FlowSnapshot | null> {
  const [row] = await db.select().from(flow).where(eq(flow.id, flowId));
  if (!row) return null;
  const placements = await db.select({ placement: flowNode, node }).from(flowNode).innerJoin(node, eq(node.id, flowNode.nodeId)).where(eq(flowNode.flowId, flowId));
  const { edges } = await loadFlow(db, flowId);
  return {
    name: row.name,
    nodes: placements.map(({ placement, node: n }) => ({
      id: placement.id,
      nodeId: n.id,
      name: placement.label ?? n.name,
      kind: n.kind,
      instructions: n.instructions,
      command: n.command,
      inputs: n.inputs.filter((i) => isOutputType(i.type)) as NodeInput[],
      outputs: n.outputs.filter((o) => isOutputType(o.type)) as NodeOutput[],
      extraInstructions: placement.extraInstructions,
      enabledOptionalOutputs: placement.enabledOptionalOutputs,
      model: (CLAUDE_MODELS as readonly string[]).includes(n.model ?? "") ? (n.model as ClaudeModel) : null,
      maxTurns: n.maxTurns,
      grillExit: (GRILL_EXITS as readonly string[]).includes(n.grillExit ?? "") ? (n.grillExit as GrillExit) : null,
      sessionFrom: placement.sessionFromFlowNodeId,
      x: placement.x,
      y: placement.y,
    })),
    edges,
  };
}

export type FlowLock = { runId: string; state: (typeof run.$inferSelect)["state"] };

/**
 * The Flows locked by an Active Run (FLW-7): the oldest such
 * Run of each. A query over `run`, never a stored flag, so it cannot be left behind. Shown to an
 * Organization, pass `orgId`: a shared sample is used by every Organization, and a lock must never name
 * another one's Run (ADR 0013).
 */
export async function flowLocks(db: Db, flowIds: readonly string[], orgId?: string): Promise<Map<string, FlowLock>> {
  const locks = new Map<string, FlowLock>();
  if (flowIds.length === 0) return locks;
  const rows = await db
    .select({ flowId: run.flowId, runId: run.id, state: run.state })
    .from(run)
    .where(and(inArray(run.flowId, [...flowIds]), notInArray(run.state, ["succeeded", "cancelled"]), orgId ? eq(run.orgId, orgId) : undefined))
    .orderBy(asc(run.queuedAt), asc(run.id));
  for (const r of rows) if (r.flowId && !locks.has(r.flowId)) locks.set(r.flowId, { runId: r.runId, state: r.state });
  return locks;
}

export type FlowListRow = {
  id: string;
  name: string;
  isSample: boolean;
  clonedFromId: string | null;
  updatedByEmail: string;
  /** The Member's name, when one signed in with that email has a name. */
  updatedByName: string | null;
  updatedAt: Date;
  nodeCount: number;
  /** Runs in the Flow's history; they stay when the Flow is deleted. */
  runCount: number;
};

/** Every Flow with its number of placed Nodes, for the Flows page (FLW-9). */
/**
 * The most recent time each Flow was started by this Member, keyed by flow id
 * (issue #284). Used to flag a Flow changed since the Member last ran it. A
 * Batch whose Flow was deleted (null `flowId`) is skipped.
 */
export async function lastRunAtByMember(db: Db, orgId: string, memberId: string): Promise<Map<string, Date>> {
  const rows = await db
    .select({ flowId: batch.flowId, at: sql<Date>`max(${batch.createdAt})` })
    .from(batch)
    .where(and(eq(batch.orgId, orgId), eq(batch.starterMemberId, memberId)))
    .groupBy(batch.flowId);
  const map = new Map<string, Date>();
  for (const r of rows) if (r.flowId) map.set(r.flowId, r.at instanceof Date ? r.at : new Date(r.at as unknown as string));
  return map;
}

/**
 * The newest Flow change made by someone other than this Member, per flow id
 * (issue #284). Reads `flow_version`, so it covers edits to a Flow's placed
 * Nodes and to a shared library Node (every one records a Flow version). Using
 * the newest *foreign* change — not the latest change overall — means a small
 * self-edit cannot hide an earlier foreign one.
 */
export async function lastForeignFlowEdit(db: Db, orgId: string, viewerEmail: string): Promise<Map<string, { at: Date; actor: string }>> {
  const rows = await db
    .select({ flowId: flowVersion.flowId, at: flowVersion.at, actor: flowVersion.actorEmail })
    .from(flowVersion)
    .where(and(or(eq(flowVersion.orgId, orgId), isNull(flowVersion.orgId)), ne(flowVersion.actorEmail, viewerEmail)))
    .orderBy(desc(flowVersion.at));
  const map = new Map<string, { at: Date; actor: string }>();
  for (const r of rows) {
    if (map.has(r.flowId)) continue; // ordered newest-first, so the first per flow wins
    map.set(r.flowId, { at: r.at instanceof Date ? r.at : new Date(r.at as unknown as string), actor: r.actor });
  }
  return map;
}

export async function listFlowRows(db: Db, orgId: string): Promise<FlowListRow[]> {
  return db
    .select({
      id: flow.id,
      name: flow.name,
      isSample: flow.isSample,
      clonedFromId: flow.clonedFromId,
      updatedByEmail: flow.updatedByEmail,
      updatedByName: sql<string | null>`(select member.name from member where member.email = "flow"."updated_by_email")`,
      updatedAt: flow.updatedAt,
      nodeCount: sql<number>`(select count(*)::int from flow_node where flow_node.flow_id = "flow"."id")`,
      // A sample is used by every Organization; count only this one's Runs.
      runCount: sql<number>`(select count(*)::int from run where run.flow_id = "flow"."id" and run.org_id = ${orgId})`,
    })
    .from(flow)
    .where(flowVisibleTo(orgId))
    .orderBy(flow.name);
}

/**
 * Creates a new, empty, non-sample Flow. The Member places its one Input Node (FLW-5)
 * from the library, so a new Flow is not tied to Tickets.
 */
export async function createFlow(db: Db, orgId: string, name: string, actorEmail: string, now: Date): Promise<{ id: string; name: string; versionId: string }> {
  return db.transaction(async (tx) => {
    const [created] = await tx.insert(flow).values({ orgId, name, isSample: false, updatedByEmail: actorEmail, updatedAt: now }).returning();
    const version = await recordFlowVersion(tx, { flowId: created!.id, kind: "create", actorEmail, now });
    return { id: created!.id, name: created!.name, versionId: version!.id };
  });
}

/** `<name> (copy)`, then `(copy 2)`, `(copy 3)`… the first one not in `taken`. */
export function copyName(name: string, taken: ReadonlySet<string>): string {
  let candidate = `${name} (copy)`;
  for (let n = 2; taken.has(candidate); n++) candidate = `${name} (copy ${n})`;
  return candidate;
}

/**
 * Copies a Flow, its placements and edges into a new non-sample Flow named
 * `<name> (copy)`, or `(copy 2)`, `(copy 3)`… when that is taken (FLW-8). Library Nodes are shared, not copied.
 */
export async function cloneFlow(db: Db, orgId: string, flowId: string, actorEmail: string, now: Date): Promise<{ id: string; name: string; versionId: string } | null> {
  return db.transaction(async (tx) => {
    const [source] = await tx.select().from(flow).where(and(eq(flow.id, flowId), flowVisibleTo(orgId)));
    if (!source) return null;
    const taken = new Set((await tx.select({ name: flow.name }).from(flow).where(flowVisibleTo(orgId))).map((r) => r.name));
    const [copy] = await tx
      .insert(flow)
      .values({ orgId, name: copyName(source.name, taken), isSample: false, clonedFromId: source.id, updatedByEmail: actorEmail, updatedAt: now })
      .returning();
    const placements = await tx.select().from(flowNode).where(eq(flowNode.flowId, flowId));
    const ids = new Map<string, string>();
    for (const p of placements) {
      const [made] = await tx
        .insert(flowNode)
        .values({
          flowId: copy!.id,
          nodeId: p.nodeId,
          label: p.label,
          extraInstructions: p.extraInstructions,
          enabledOptionalOutputs: p.enabledOptionalOutputs,
          x: p.x,
          y: p.y,
        })
        .returning({ id: flowNode.id });
      ids.set(p.id, made!.id);
    }
    await linkSessionSources(tx, placements.map((p) => ({ id: ids.get(p.id)!, sessionFrom: p.sessionFromFlowNodeId })), ids);
    const edges = await tx.select().from(flowEdge).where(eq(flowEdge.flowId, flowId));
    for (const e of edges) {
      await tx.insert(flowEdge).values({
        flowId: copy!.id,
        fromFlowNodeId: ids.get(e.fromFlowNodeId)!,
        fromOutput: e.fromOutput,
        toFlowNodeId: ids.get(e.toFlowNodeId)!,
        toInput: e.toInput,
      });
    }
    const version = await recordFlowVersion(tx, { flowId: copy!.id, kind: "clone", actorEmail, now, detail: { clonedFrom: source.id } });
    return { id: copy!.id, name: copy!.name, versionId: version!.id };
  });
}

export type DeleteFlowResult =
  | { ok: true; name: string; versionId: string }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "locked"; lock: FlowLock };

/**
 * Deletes one of the Organization's own Flows (FLW-9; samples are read-only, ADR 0013), refused for a Flow locked by an
 * Active Run (FLW-7). Checked here, not only in the page. Ended Runs stay in the
 * history: their `flow_id` becomes null and they keep their Flow snapshot.
 */
export async function deleteFlow(db: Db, orgId: string, flowId: string, actorEmail: string, now: Date): Promise<DeleteFlowResult> {
  // The row lock makes a Start of this Flow (`startBatch` locks it too) wait for the delete, or
  // the delete wait for the Start and then see its Run: never a Run whose Flow vanishes under it.
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(flow).where(and(eq(flow.id, flowId), eq(flow.orgId, orgId))).for("update");
    if (!row) return { ok: false, reason: "not-found" } as const;
    const lock = (await flowLocks(tx, [flowId])).get(flowId);
    if (lock) return { ok: false, reason: "locked", lock } as const;
    // The last state goes into the history first: it is what a Member can clone or restore later (issue #181).
    const version = await recordFlowVersion(tx, { flowId, kind: "delete", actorEmail, now });
    await tx.delete(flow).where(eq(flow.id, flowId));
    return { ok: true, name: row.name, versionId: version!.id } as const;
  });
}

export type PlacementInput = {
  id: string;
  nodeId: string;
  label: string | null;
  extraInstructions: string;
  enabledOptionalOutputs: string[];
  /** Another placement of the same Flow, by id (ADR 0015). */
  sessionFrom?: string | null;
  x: number;
  y: number;
};

export type FlowGraphInput = {
  name: string;
  nodes: PlacementInput[];
  edges: { id: string; fromFlowNodeId: string; fromOutput: string; toFlowNodeId: string; toInput: string }[];
};

/** The labels set on a Flow's placements, by placement id; placements without one are left out. */
export async function loadPlacementLabels(db: Db, flowId: string): Promise<Map<string, string>> {
  const rows = await db.select({ id: flowNode.id, label: flowNode.label }).from(flowNode).where(eq(flowNode.flowId, flowId));
  return new Map(rows.flatMap((r) => (r.label ? [[r.id, r.label] as const] : [])));
}

/** A Flow with what the editor needs beyond the domain shape: labels and extra instructions. */
export async function loadFlowDetail(db: Db, orgId: string, flowId: string) {
  const [row] = await db.select().from(flow).where(and(eq(flow.id, flowId), flowVisibleTo(orgId)));
  if (!row) return null;
  const nodes = await db.select().from(flowNode).where(eq(flowNode.flowId, flowId));
  const { edges } = await loadFlow(db, flowId);
  return {
    flow: { id: row.id, name: row.name, isSample: row.isSample, clonedFromId: row.clonedFromId, updatedByEmail: row.updatedByEmail, updatedAt: row.updatedAt },
    nodes: nodes.map((n) => ({
      id: n.id,
      nodeId: n.nodeId,
      label: n.label,
      extraInstructions: n.extraInstructions,
      enabledOptionalOutputs: n.enabledOptionalOutputs,
      sessionFrom: n.sessionFromFlowNodeId,
      x: n.x,
      y: n.y,
    })),
    edges,
  };
}

export type SaveFlowResult =
  | { ok: true; /** The version this save recorded; null when nothing changed. */ versionId: string | null }
  | { ok: false; reason: "not-found" | "bad-ids" }
  | { ok: false; reason: "locked"; lock: FlowLock };

/**
 * Stores the graph of one of the Organization's own Flows (FLW-3, FLW-6; samples are read-only, ADR 0013): a Flow locked by an
 * Active Run is refused here, on the server, not only in the editor (FLW-7). The graph
 * is saved even with problems so work is not lost (FLW-5); Start refuses it.
 */
export async function saveFlow(db: Db, orgId: string, flowId: string, input: FlowGraphInput, actorEmail: string, now: Date): Promise<SaveFlowResult> {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(flow).where(and(eq(flow.id, flowId), eq(flow.orgId, orgId))).for("update");
    if (!row) return { ok: false, reason: "not-found" };
    // Node ids come from the browser too; one the Organization cannot read must not be placed.
    const nodeIds = [...new Set(input.nodes.map((n) => n.nodeId))];
    if (nodeIds.length > 0) {
      const usable = await tx.select({ id: node.id }).from(node).where(and(inArray(node.id, nodeIds), nodeVisibleTo(orgId)));
      if (usable.length !== nodeIds.length) return { ok: false, reason: "bad-ids" };
    }
      const lock = (await flowLocks(tx as unknown as Db, [flowId])).get(flowId);
    if (lock) return { ok: false, reason: "locked", lock };

    // Placement ids come from the browser; one that belongs to another Flow would clash.
    const ids = input.nodes.map((n) => n.id);
    if (ids.length > 0) {
      const taken = await tx.select({ id: flowNode.id }).from(flowNode).where(and(inArray(flowNode.id, ids), ne(flowNode.flowId, flowId)));
      if (taken.length > 0) return { ok: false, reason: "bad-ids" };
    }
    // A continued session names another placement of this same Flow (ADR 0015).
    if (input.nodes.some((n) => n.sessionFrom && !ids.includes(n.sessionFrom))) return { ok: false, reason: "bad-ids" };

    await tx.delete(flowNode).where(eq(flowNode.flowId, flowId)); // edges go with them
    for (const n of input.nodes) {
      await tx.insert(flowNode).values({
        id: n.id,
        flowId,
        nodeId: n.nodeId,
        label: n.label,
        extraInstructions: n.extraInstructions,
        enabledOptionalOutputs: n.enabledOptionalOutputs,
        sessionFromFlowNodeId: n.sessionFrom ?? null,
        x: n.x,
        y: n.y,
      });
    }
    for (const e of input.edges) {
      await tx.insert(flowEdge).values({
        id: e.id,
        flowId,
        fromFlowNodeId: e.fromFlowNodeId,
        fromOutput: e.fromOutput,
        toFlowNodeId: e.toFlowNodeId,
        toInput: e.toInput,
      });
    }
    await tx.update(flow).set({ name: input.name, updatedByEmail: actorEmail, updatedAt: now }).where(eq(flow.id, flowId));
    const version = await recordFlowVersion(tx, { flowId, kind: "update", actorEmail, now });
    return { ok: true, versionId: version?.id ?? null };
  });
}

export type ImportFlowPlan = {
  name: string;
  /** Each Node the file uses: an existing library Node to reuse, or a new definition to create. */
  nodes: { ref: string; existingId: string | null; definition: NodeDefinition }[];
  placements: { id: string; node: string; label: string | null; extraInstructions: string; enabledOptionalOutputs: string[]; sessionFrom?: string | null; x: number; y: number }[];
  edges: { from: string; output: string; to: string; input: string }[];
};

/**
 * Creates a non-sample Flow from an imported file (issue #98), with any Nodes it needs that the
 * library lacks, in one transaction. Nothing existing is changed: only rows are added.
 */
export async function importFlow(db: Db, orgId: string, plan: ImportFlowPlan, actorEmail: string, now: Date): Promise<{ id: string; name: string; createdNodes: number; versionId: string }> {
  return db.transaction(async (tx) => {
    const wanted = plan.nodes.flatMap((n) => (n.existingId ? [n.existingId] : []));
    const usable = new Set(wanted.length === 0 ? [] : (await tx.select({ id: node.id }).from(node).where(and(inArray(node.id, wanted), nodeVisibleTo(orgId)))).map((r) => r.id));
    const nodeIds = new Map<string, string>();
    let createdNodes = 0;
    for (const n of plan.nodes) {
      // A Node another Organization owns is never reused: the import makes its own.
      if (n.existingId && usable.has(n.existingId)) {
        nodeIds.set(n.ref, n.existingId);
        continue;
      }
      const [made] = await tx.insert(node).values({ ...n.definition, orgId, isSample: false, updatedByEmail: actorEmail, updatedAt: now }).returning({ id: node.id });
      nodeIds.set(n.ref, made!.id);
      createdNodes++;
    }
    const [created] = await tx.insert(flow).values({ orgId, name: plan.name, isSample: false, updatedByEmail: actorEmail, updatedAt: now }).returning();
    const placementIds = new Map<string, string>();
    for (const p of plan.placements) {
      const [made] = await tx
        .insert(flowNode)
        .values({ flowId: created!.id, nodeId: nodeIds.get(p.node)!, label: p.label, extraInstructions: p.extraInstructions, enabledOptionalOutputs: p.enabledOptionalOutputs, x: p.x, y: p.y })
        .returning({ id: flowNode.id });
      placementIds.set(p.id, made!.id);
    }
    await linkSessionSources(tx, plan.placements.map((p) => ({ id: placementIds.get(p.id)!, sessionFrom: p.sessionFrom ?? null })), placementIds);
    for (const e of plan.edges) {
      await tx.insert(flowEdge).values({ flowId: created!.id, fromFlowNodeId: placementIds.get(e.from)!, fromOutput: e.output, toFlowNodeId: placementIds.get(e.to)!, toInput: e.input });
    }
    const version = await recordFlowVersion(tx, { flowId: created!.id, kind: "import", actorEmail, now });
    return { id: created!.id, name: created!.name, createdNodes, versionId: version!.id };
  });
}

/**
 * Points each copied placement at the copy of the placement whose session it continues (ADR 0015),
 * once every copy has its new id. A source that was not copied leaves the copy starting fresh.
 */
export async function linkSessionSources(tx: Db, placements: readonly { id: string; sessionFrom: string | null }[], newIds: ReadonlyMap<string, string>): Promise<void> {
  for (const p of placements) {
    const source = p.sessionFrom ? newIds.get(p.sessionFrom) : undefined;
    if (source) await tx.update(flowNode).set({ sessionFromFlowNodeId: source }).where(eq(flowNode.id, p.id));
  }
}
