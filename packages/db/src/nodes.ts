import { and, inArray, eq } from "drizzle-orm";
import type { NodeDefinition } from "@clauderon/core";
import type { Db } from "./client";
import { recordFlowVersion } from "./flow-history";
import { flowLocks, flowVisibleTo, nodeVisibleTo, type FlowLock } from "./flows";
import { flow, flowNode, node } from "./schema";

// The Node library (spec M2 §4, FLW-1, FLW-9, FLW-10).

export type LibraryRow = {
  id: string;
  name: string;
  kind: NodeDefinition["kind"];
  instructions: string;
  command: string | null;
  inputs: NodeDefinition["inputs"];
  outputs: NodeDefinition["outputs"];
  model: string | null;
  maxTurns: number | null;
  grillExit: string | null;
  isSample: boolean;
  /** Null for a sample; only the owning Organization changes a Node (ADR 0013). */
  orgId: string | null;
  updatedByEmail: string;
  updatedAt: Date;
  /** The Flows that place this Node, each with the Run that locks it, if any. */
  usedBy: { flowId: string; name: string; lock: FlowLock | null }[];
};

/** The Organization's library Nodes and the samples, with the Flows of the Organization that use them (FLW-9). */
export async function listLibraryRows(db: Db, orgId: string): Promise<LibraryRow[]> {
  const nodes = await db.select().from(node).where(nodeVisibleTo(orgId)).orderBy(node.name);
  const uses = await db
    .select({ nodeId: flowNode.nodeId, flowId: flow.id, name: flow.name })
    .from(flowNode)
    .innerJoin(flow, eq(flow.id, flowNode.flowId))
    .where(flowVisibleTo(orgId));
  const locks = await flowLocks(db, [...new Set(uses.map((u) => u.flowId))], orgId);
  return nodes.map((n) => ({
    id: n.id,
    name: n.name,
    kind: n.kind,
    instructions: n.instructions,
    command: n.command,
    inputs: n.inputs as LibraryRow["inputs"],
    outputs: n.outputs as LibraryRow["outputs"],
    model: n.model,
    maxTurns: n.maxTurns,
    grillExit: n.grillExit,
    isSample: n.isSample,
    orgId: n.orgId,
    updatedByEmail: n.updatedByEmail,
    updatedAt: n.updatedAt,
    usedBy: [...new Map(uses.filter((u) => u.nodeId === n.id).map((u) => [u.flowId, { flowId: u.flowId, name: u.name, lock: locks.get(u.flowId) ?? null }])).values()],
  }));
}

export async function createNode(db: Db, orgId: string, definition: NodeDefinition, actorEmail: string, now: Date): Promise<{ id: string }> {
  const [row] = await db
    .insert(node)
    .values({ ...definition, orgId, isSample: false, updatedByEmail: actorEmail, updatedAt: now })
    .returning({ id: node.id });
  return row!;
}

export type ChangeNodeResult =
  | { ok: true; flows: number }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "locked"; flow: { id: string; name: string }; lock: FlowLock }
  | { ok: false; reason: "in-use"; flows: { id: string; name: string }[] };

/** The Organization's own Node, with the first Flow using it that an Active Run locks (FLW-10), if any. */
async function lockedUse(db: Db, orgId: string, nodeId: string) {
  const row = (await listLibraryRows(db, orgId)).find((n) => n.id === nodeId && n.orgId === orgId);
  const locked = row?.usedBy.find((u) => u.lock);
  return { row, locked };
}

/**
 * Edits a Node (FLW-9). It changes every Flow that uses it, so it is refused
 * while any of them is locked (FLW-10), naming the Flow and the Run. Only the
 * Organization's own Nodes change; samples are read-only (ADR 0013). Returns how many Flows it changed.
 */
export async function updateNode(db: Db, orgId: string, nodeId: string, definition: NodeDefinition, actorEmail: string, now: Date): Promise<ChangeNodeResult> {
  // One transaction, so the edit and a version in the history of each Flow it changes stand or fall together (issue #181).
  return db.transaction(async (tx) => {
    const { row } = await lockedUse(tx, orgId, nodeId);
    if (!row) return { ok: false, reason: "not-found" } as const;
    // Lock the Flows in id order (as `saveFlow` locks its own), then check them again: a Start may have come in between.
    const flowIds = row.usedBy.map((u) => u.flowId).sort();
    if (flowIds.length > 0) await tx.select({ id: flow.id }).from(flow).where(inArray(flow.id, flowIds)).orderBy(flow.id).for("update");
    const { row: locked, locked: stillLocked } = await lockedUse(tx, orgId, nodeId);
    if (stillLocked) return { ok: false, reason: "locked", flow: { id: stillLocked.flowId, name: stillLocked.name }, lock: stillLocked.lock! } as const;
    // A definition without a model or turn limit sets them back to the defaults (#218).
    await tx
      .update(node)
      .set({ ...definition, model: definition.model ?? null, maxTurns: definition.maxTurns ?? null, grillExit: definition.grillExit ?? null, updatedByEmail: actorEmail, updatedAt: now })
      .where(and(eq(node.id, nodeId), eq(node.orgId, orgId)));
    // The edit changes every Flow that uses the Node, so each one gets a version of its own.
    for (const flowId of flowIds) await recordFlowVersion(tx, { flowId, kind: "library-node", actorEmail, now, detail: { nodeId, nodeName: definition.name } });
    return { ok: true, flows: (locked ?? row).usedBy.length } as const;
  });
}

/** Deletes a Node (FLW-9): refused for a locked use (FLW-10) and any Flow that still uses it. */
export async function deleteNode(db: Db, orgId: string, nodeId: string): Promise<ChangeNodeResult> {
  const { row, locked } = await lockedUse(db, orgId, nodeId);
  if (!row) return { ok: false, reason: "not-found" };
  if (locked) return { ok: false, reason: "locked", flow: { id: locked.flowId, name: locked.name }, lock: locked.lock! };
  if (row.usedBy.length > 0) return { ok: false, reason: "in-use", flows: row.usedBy.map((u) => ({ id: u.flowId, name: u.name })) };
  await db.delete(node).where(and(eq(node.id, nodeId), eq(node.orgId, orgId)));
  return { ok: true, flows: 0 };
}
