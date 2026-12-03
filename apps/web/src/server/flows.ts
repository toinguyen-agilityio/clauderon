import { agentSupportsFlowDrafts, buildFlowFile, describeChanges, maskSnapshot, nodeName, type FlowVersionKind, type VersionSnapshot, isMachineReady, parseFlowFile, topologicalOrder, validateFlow, type Flow, type LibraryNode, type NodeKind, isEntryKind, type OutputType } from "@clauderon/core";
import {
  cloneFlow,
  cloneFlowVersion,
  createFlow,
  deleteFlow,
  flowExists,
  getFlowVersion,
  listFlowHistory,
  restoreFlowVersion,
  importFlow,
  listLibraryRows,
  flowLocks,
  getMachineOfMember,
  listFlowRows,
  loadFlow,
  loadFlowDetail,
  loadPlacementLabels,
  loadLibrary,
  loadLibrarySettings,
  recordAudit,
  saveFlow,
  type FlowGraphInput,
  type FlowLock,
  type LibraryNodeSettings,
} from "@clauderon/db";
import type { AppDeps, Viewer, OrgContext } from "./deps";
import { copyName } from "../app/(app)/flows/library/library-view";
import { layerOf } from "../app/(app)/flows/[id]/flow-layout";

// The Flows page (spec M2 §2, FLW-7 … FLW-9) as plain functions over the
// database, so tests drive them directly and pages and actions stay thin.

/** A Flow's placements in execution order; a Flow with a cycle falls back to canvas order (top to bottom, then left to right). */
function executionOrder(graph: Flow) {
  const canvas = [...graph.nodes].sort((a, b) => a.y - b.y || a.x - b.x);
  try {
    const byId = new Map(graph.nodes.map((n) => [n.id, n]));
    return topologicalOrder(graph).flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  } catch {
    return canvas;
  }
}

export type FlowView = {
  id: string;
  name: string;
  isSample: boolean;
  nodeCount: number;
  runCount: number;
  problems: number;
  /**
   * The Nodes of the Flow in the order a Run executes them (canvas order if the Flow has a
   * cycle), each with its step: Nodes on the same step can run side by side.
   */
  nodes: { name: string; kind: NodeKind; step: number }[];
  inputType: OutputType | null;
  updatedByEmail: string;
  updatedByName: string | null;
  updatedAt: Date;
  lock: FlowLock | null;
};

/** Samples and Flows, each with its Node count, problems and the Run that locks it. */
export async function viewFlows(deps: AppDeps, org: OrgContext) {
  const [rows, library] = await Promise.all([listFlowRows(deps.db, org.id), loadLibrary(deps.db, org.id)]);
  // Samples are read-only and shared by every Organization: no lock, which would name another's Run.
  const locks = await flowLocks(
    deps.db,
    rows.filter((r) => !r.isSample).map((r) => r.id),
    org.id,
  );
  const flows: FlowView[] = [];
  const libraryById = new Map(library.map((n) => [n.id, n]));
  for (const r of rows) {
    const graph = await loadFlow(deps.db, r.id);
    const labels = await loadPlacementLabels(deps.db, r.id);
    const steps = layerOf(
      graph.nodes.map((n) => n.id),
      graph.edges.map((e) => ({ from: e.fromFlowNodeId, to: e.toFlowNodeId })),
    );
    flows.push({
      id: r.id,
      name: r.name,
      isSample: r.isSample,
      nodeCount: r.nodeCount,
      runCount: r.runCount,
      problems: validateFlow(graph, library).length,
      nodes: executionOrder(graph).flatMap((n) => {
        const lib = libraryById.get(n.nodeId);
        return lib ? [{ name: labels.get(n.id) ?? lib.name, kind: lib.kind, step: steps.get(n.id) ?? 0 }] : [];
      }),
      inputType: graph.nodes.map((n) => libraryById.get(n.nodeId)).find((l) => l && isEntryKind(l.kind))?.outputs[0]?.type ?? null,
      updatedByEmail: r.updatedByEmail,
      updatedByName: r.updatedByName,
      updatedAt: r.updatedAt,
      lock: locks.get(r.id) ?? null,
    });
  }
  return { samples: flows.filter((f) => f.isSample), flows: flows.filter((f) => !f.isSample) };
}

export type CloneFlowResult = { ok: true; flowId: string; name: string } | { ok: false; error: string };

/** Clone (FLW-8): any Member; a locked Flow can be cloned. Audit `flow.create`. */
export async function cloneMyFlow(deps: AppDeps, org: OrgContext, viewer: Viewer, flowId: string): Promise<CloneFlowResult> {
  const copy = await cloneFlow(deps.db, org.id, flowId, viewer.email, deps.clock.now());
  if (!copy) return { ok: false, error: "That Flow no longer exists." };
  await recordAudit(deps.db, { orgId: org.id, actorEmail: viewer.email, action: "flow.create", subjectType: "flow", subjectId: copy.id, detail: { clonedFrom: flowId, versionId: copy.versionId } });
  return { ok: true, flowId: copy.id, name: copy.name };
}

export type CreateFlowResult = { ok: true; flowId: string; name: string } | { ok: false; error: string };

/**
 * New Flow (FLW-9): any Member; it starts empty and the Member places its Input Node. A name already
 * taken becomes "Copy of <name>" so two Flows are not confused. Audit `flow.create`.
 */
export async function createMyFlow(deps: AppDeps, org: OrgContext, viewer: Viewer, rawName: string): Promise<CreateFlowResult> {
  const wanted = String(rawName ?? "").trim().slice(0, 120);
  if (!wanted) return { ok: false, error: "Give the Flow a name." };
  const names = (await listFlowRows(deps.db, org.id)).map((f) => f.name);
  const name = names.some((x) => x.toLowerCase() === wanted.toLowerCase()) ? copyName(wanted, names) : wanted;
  const created = await createFlow(deps.db, org.id, name, viewer.email, deps.clock.now());
  await recordAudit(deps.db, { orgId: org.id, actorEmail: viewer.email, action: "flow.create", subjectType: "flow", subjectId: created.id, detail: { name, versionId: created.versionId } });
  return { ok: true, flowId: created.id, name: created.name };
}

export type DeleteFlowOutcome = { ok: true } | { ok: false; error: string };

/** Delete (FLW-9): any Flow, samples included; refused for locked Flows; ended Runs stay in the history. Audit `flow.delete`. */
export async function deleteMyFlow(deps: AppDeps, org: OrgContext, viewer: Viewer, flowId: string): Promise<DeleteFlowOutcome> {
  const result = await deleteFlow(deps.db, org.id, flowId, viewer.email, deps.clock.now());
  if (!result.ok) {
    switch (result.reason) {
      case "not-found":
        return { ok: false, error: "That Flow no longer exists." };
      case "locked":
        return { ok: false, error: `Locked by Run ${result.lock.runId} (${result.lock.state.replaceAll("_", " ")}). It can be deleted when that Run ends.` };
    }
  }
  await recordAudit(deps.db, { orgId: org.id, actorEmail: viewer.email, action: "flow.delete", subjectType: "flow", subjectId: flowId, detail: { name: result.name, versionId: result.versionId } });
  return { ok: true };
}

export type EditorData = {
  flow: { id: string; name: string; isSample: boolean };
  library: LibraryNode[];
  /** Each library Node's instructions or command, model and turn limit, shown read-only in the Node panel (#321). */
  settings: Record<string, LibraryNodeSettings>;
  graph: Pick<FlowGraphInput, "nodes" | "edges">;
  lock: FlowLock | null;
  /** Locked Flows (FLW-7) and samples (ADR 0013) open read-only. */
  readOnly: boolean;
};

/** What the canvas editor opens with (spec M2 §3). */
export async function editorData(deps: AppDeps, org: OrgContext, flowId: string): Promise<EditorData | null> {
  const [detail, library, settings] = await Promise.all([loadFlowDetail(deps.db, org.id, flowId), loadLibrary(deps.db, org.id), loadLibrarySettings(deps.db, org.id)]);
  if (!detail) return null;
  const lock = detail.flow.isSample ? null : ((await flowLocks(deps.db, [flowId], org.id)).get(flowId) ?? null);
  return {
    flow: { id: detail.flow.id, name: detail.flow.name, isSample: detail.flow.isSample },
    library,
    settings,
    graph: { nodes: detail.nodes, edges: detail.edges },
    lock,
    readOnly: lock !== null || detail.flow.isSample,
  };
}

const MAX_NODES = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Keeps only well-formed pieces of a graph sent by the browser; anything else is a bad request. */
function cleanGraph(raw: FlowGraphInput): FlowGraphInput | null {
  const name = String(raw?.name ?? "").trim().slice(0, 120);
  if (!name || !Array.isArray(raw.nodes) || !Array.isArray(raw.edges) || raw.nodes.length > MAX_NODES || raw.edges.length > MAX_NODES * 4) return null;
  const nodes = [];
  for (const n of raw.nodes) {
    if (!UUID.test(String(n.id)) || !UUID.test(String(n.nodeId)) || !Number.isFinite(n.x) || !Number.isFinite(n.y)) return null;
    nodes.push({
      id: String(n.id),
      nodeId: String(n.nodeId),
      label: n.label ? String(n.label).slice(0, 120) : null,
      extraInstructions: String(n.extraInstructions ?? "").slice(0, 10_000),
      enabledOptionalOutputs: (Array.isArray(n.enabledOptionalOutputs) ? n.enabledOptionalOutputs : []).map(String),
      sessionFrom: n.sessionFrom == null ? null : String(n.sessionFrom),
      x: n.x,
      y: n.y,
    });
  }
  const placed = new Set(nodes.map((n) => n.id));
  // A continued session names another placement of this graph (ADR 0015).
  if (nodes.some((n) => n.sessionFrom !== null && !placed.has(n.sessionFrom))) return null;
  const edges = [];
  for (const e of raw.edges) {
    if (!UUID.test(String(e.id)) || !placed.has(e.fromFlowNodeId) || !placed.has(e.toFlowNodeId)) return null;
    edges.push({ id: String(e.id), fromFlowNodeId: e.fromFlowNodeId, fromOutput: String(e.fromOutput), toFlowNodeId: e.toFlowNodeId, toInput: String(e.toInput) });
  }
  return { name, nodes, edges };
}

export type SaveFlowOutcome = { ok: true; problems: number } | { ok: false; error: string };

/**
 * Save (FLW-3, FLW-5): stores the graph even with problems, samples included,
 * but a locked Flow is refused on the server (FLW-7). Audit `flow.update`.
 */
export async function saveMyFlow(deps: AppDeps, org: OrgContext, viewer: Viewer, flowId: string, raw: FlowGraphInput): Promise<SaveFlowOutcome> {
  const graph = cleanGraph(raw);
  if (!graph) return { ok: false, error: "That Flow could not be read. Reload the page and try again." };
  const result = await saveFlow(deps.db, org.id, flowId, graph, viewer.email, deps.clock.now());
  if (!result.ok) {
    switch (result.reason) {
      case "not-found":
        return { ok: false, error: "That Flow no longer exists." };
      case "locked":
        return { ok: false, error: `Locked by Run ${result.lock.runId} (${result.lock.state.replaceAll("_", " ")}). Edit it when that Run ends.` };
      case "bad-ids":
        return { ok: false, error: "That Flow could not be read. Reload the page and try again." };
    }
  }
  const library = await loadLibrary(deps.db, org.id);
  const problems = validateFlow(await loadFlow(deps.db, flowId), library).length;
  await recordAudit(deps.db, {
    orgId: org.id,
    actorEmail: viewer.email,
    action: "flow.update",
    subjectType: "flow",
    subjectId: flowId,
    detail: { name: graph.name, nodes: graph.nodes.length, edges: graph.edges.length, problems, ...(result.versionId ? { versionId: result.versionId } : {}) },
  });
  return { ok: true, problems };
}

export type ExportFlowResult = { ok: true; filename: string; json: string } | { ok: false; error: string };

/** Export (issue #98): any Member, any Flow including samples. The file holds no ids, emails or dates. */
export async function exportMyFlow(deps: AppDeps, org: OrgContext, flowId: string): Promise<ExportFlowResult> {
  const detail = await loadFlowDetail(deps.db, org.id, flowId);
  if (!detail) return { ok: false, error: "That Flow no longer exists." };
  const library = new Map((await listLibraryRows(deps.db, org.id)).map((n) => [n.id, n]));
  const placements = [...detail.nodes]
    .sort((a, b) => a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : 1))
    .flatMap((p) => {
      const n = library.get(p.nodeId);
      if (!n) return [];
      const definition = { name: n.name, kind: n.kind, instructions: n.instructions, command: n.command, inputs: n.inputs, outputs: n.outputs };
      return [{ id: p.id, definition, label: p.label, extraInstructions: p.extraInstructions, enabledOptionalOutputs: p.enabledOptionalOutputs, sessionFrom: p.sessionFrom, x: p.x, y: p.y }];
    });
  const file = buildFlowFile({ name: detail.flow.name, placements, edges: detail.edges });
  const slug = detail.flow.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "flow";
  return { ok: true, filename: slug + ".flow.json", json: JSON.stringify(file, null, 2) };
}

export type ImportFlowResult = { ok: true; flowId: string; name: string; createdNodes: number } | { ok: false; error: string };

type Definition = { name: string; kind: string; instructions: string; command: string | null; inputs: unknown; outputs: unknown };
const sameDefinition = (a: Definition, b: Definition) =>
  a.name === b.name && a.kind === b.kind && a.instructions === b.instructions && a.command === b.command && JSON.stringify(a.inputs) === JSON.stringify(b.inputs) && JSON.stringify(a.outputs) === JSON.stringify(b.outputs);

/**
 * Import (issue #98): any Member; the file is checked first and nothing is created if it fails.
 * A Node the library already has (same definition) is reused, a different Node that only shares
 * a name becomes "Copy of <name>", and a Flow whose name is taken becomes "Copy of <name>" too, so
 * nothing is overwritten. Audit `flow.create`.
 */
export async function importMyFlow(deps: AppDeps, org: OrgContext, viewer: Viewer, text: string): Promise<ImportFlowResult> {
  const [rows, flowRows] = await Promise.all([listLibraryRows(deps.db, org.id), listFlowRows(deps.db, org.id)]);
  // Samples first, so an Input in the file means the seeded Node of its type.
  const entries = rows.filter((n) => isEntryKind(n.kind)).sort((a, b) => Number(b.isSample) - Number(a.isSample));
  const parsed = parseFlowFile(text, entries);
  if (!parsed.ok) return parsed;

  const nodeNames = rows.map((n) => n.name);
  const nodes = parsed.flow.nodes.map((n) => {
    const same = n.isEntry ? entries.find((r) => r.outputs[0]?.type === n.definition.outputs[0]?.type) : rows.find((r) => sameDefinition(r, n.definition));
    if (same) return { ref: n.ref, existingId: same.id, definition: n.definition };
    const clash = nodeNames.some((x) => x.toLowerCase() === n.definition.name.toLowerCase());
    const name = clash ? copyName(n.definition.name, nodeNames) : n.definition.name;
    nodeNames.push(name);
    return { ref: n.ref, existingId: null, definition: { ...n.definition, name } };
  });
  const flowNames = flowRows.map((f) => f.name);
  const name = flowNames.some((x) => x.toLowerCase() === parsed.flow.name.toLowerCase()) ? copyName(parsed.flow.name, flowNames) : parsed.flow.name;

  const created = await importFlow(deps.db, org.id, { name, nodes, placements: parsed.flow.placements, edges: parsed.flow.edges }, viewer.email, deps.clock.now());
  await recordAudit(deps.db, { orgId: org.id, actorEmail: viewer.email, action: "flow.create", subjectType: "flow", subjectId: created.id, detail: { imported: true, newNodes: created.createdNodes, versionId: created.versionId } });
  return { ok: true, flowId: created.id, name: created.name, createdNodes: created.createdNodes };
}

export type FlowBuildAvailability = { ok: true; machine: string } | { ok: false; reason: string };

/** Whether the viewer's own Machine can draft a Flow now (ADR 0008): Claude runs there, never here. */
export async function flowBuildAvailability(deps: AppDeps, org: OrgContext, viewer: Viewer): Promise<FlowBuildAvailability> {
  const machine = await getMachineOfMember(deps.db, viewer.id);
  if (!machine?.tokenHash) return { ok: false, reason: "Pair your Machine first: Claude runs on your own computer." };
  if (!isMachineReady(machine)) return { ok: false, reason: "Your Machine is not ready. Open Machines to see why." };
  if (!agentSupportsFlowDrafts(machine.agentVersion)) return { ok: false, reason: "Update your Machine's Agent to build Flows with it." };
  return { ok: true, machine: machine.name ?? machine.hostname ?? "your Machine" };
}

// Flow history (issue #181): the versions of a Flow, what changed in each, restore and clone.

const KIND_LABEL: Record<FlowVersionKind, string> = {
  create: "Created",
  clone: "Cloned",
  import: "Imported",
  update: "Edited",
  restore: "Restored",
  "library-node": "Library Node changed",
  delete: "Deleted",
  baseline: "Existing before history",
};

export type HistoryEntryView = {
  id: string;
  seq: number;
  kind: FlowVersionKind;
  label: string;
  actorEmail: string;
  actorName: string | null;
  at: Date;
  /** What changed, in plain words. */
  summary: string[];
  /** For a clone or an import, where it came from; for a restore, the version restored. */
  clonedFrom: string | null;
  restoredFromVersionId: string | null;
};

export type FlowHistoryView = {
  flowId: string;
  /** The Flow's name now, or its last name when it is deleted. */
  name: string;
  deleted: boolean;
  lock: FlowLock | null;
  entries: HistoryEntryView[];
};

/** A Flow's history, newest first; also for a deleted Flow. Null when no version of this id was ever recorded. */
export async function viewFlowHistory(deps: AppDeps, org: OrgContext, flowId: string): Promise<FlowHistoryView | null> {
  const [list, exists] = await Promise.all([listFlowHistory(deps.db, org.id, flowId), flowExists(deps.db, flowId)]);
  if (list.length === 0) return null;
  const lock = exists ? ((await flowLocks(deps.db, [flowId], org.id)).get(flowId) ?? null) : null;
  return {
    flowId,
    name: list[0]!.flowName,
    deleted: !exists,
    lock,
    entries: list.map((v) => ({
      id: v.id,
      seq: v.seq,
      kind: v.kind,
      label: KIND_LABEL[v.kind],
      actorEmail: v.actorEmail,
      actorName: v.actorName,
      at: v.at,
      summary: v.kind === "baseline" || v.summary.length > 0 ? describeChanges(v.summary) : [],
      clonedFrom: v.detail.clonedFrom ?? null,
      restoredFromVersionId: v.detail.restoredFromVersionId ?? null,
    })),
  };
}

export type SnapshotView = {
  name: string;
  nodes: { name: string; kind: string; instructions: string; extraInstructions: string }[];
  /** Each connection in words, e.g. "Plan (plan) → Approve (plan)". */
  edges: string[];
  /** The same connections as parts, in the same order, for a page that lays them out. */
  links: { from: string; output: string; to: string; input: string }[];
};

/** A version's graph as lists a page can show; masked (NFR-1). */
function snapshotView(raw: VersionSnapshot): SnapshotView {
  const snapshot = maskSnapshot(raw);
  const byId = new Map(snapshot.nodes.map((n) => [n.id, nodeName(n)]));
  return {
    name: snapshot.name,
    nodes: snapshot.nodes.map((n) => ({ name: nodeName(n), kind: n.definition.kind, instructions: n.definition.kind === "command" ? (n.definition.command ?? "") : n.definition.instructions, extraInstructions: n.extraInstructions })),
    edges: snapshot.edges.map((e) => `${byId.get(e.fromFlowNodeId) ?? "?"} (${e.fromOutput}) → ${byId.get(e.toFlowNodeId) ?? "?"} (${e.toInput})`),
    links: snapshot.edges.map((e) => ({ from: byId.get(e.fromFlowNodeId) ?? "?", output: e.fromOutput, to: byId.get(e.toFlowNodeId) ?? "?", input: e.toInput })),
  };
}

export type ChangeStatus = "added" | "removed" | "changed" | "same";
type SnapshotNode = SnapshotView["nodes"][number];
export type NodeChange = { status: ChangeStatus; name: string; kind: string; before: SnapshotNode | null; after: SnapshotNode | null; fields: ("kind" | "instructions" | "extraInstructions")[] };
export type LinkChange = { status: Exclude<ChangeStatus, "changed">; link: SnapshotView["links"][number] };

/** Keys a list by a name, numbering repeats ("Plan", "Plan#2") so two Nodes of one name still pair up in order. */
function keyed<T>(items: T[], name: (item: T) => string): Map<string, T> {
  const seen = new Map<string, number>();
  return new Map(
    items.map((item) => {
      const n = (seen.get(name(item)) ?? 0) + 1;
      seen.set(name(item), n);
      return [n === 1 ? name(item) : `${name(item)}#${n}`, item];
    }),
  );
}

/**
 * What one version changed, Node by Node and connection by connection. Nodes pair up by name (a
 * snapshot keeps no stable id a reader can show), so a renamed Node reads as one removed and one
 * added. With no version before (the first one), everything is "same".
 */
export function compareSnapshots(before: SnapshotView | null, after: SnapshotView): { nodes: NodeChange[]; links: LinkChange[] } {
  if (!before) {
    return {
      nodes: after.nodes.map((n) => ({ status: "same", name: n.name, kind: n.kind, before: null, after: n, fields: [] })),
      links: after.links.map((link) => ({ status: "same", link })),
    };
  }
  const old = keyed(before.nodes, (n) => n.name);
  const now = keyed(after.nodes, (n) => n.name);
  const nodes: NodeChange[] = [];
  for (const [key, a] of now) {
    const b = old.get(key);
    if (!b) {
      nodes.push({ status: "added", name: a.name, kind: a.kind, before: null, after: a, fields: [] });
      continue;
    }
    const fields = (["kind", "instructions", "extraInstructions"] as const).filter((f) => a[f] !== b[f]);
    nodes.push({ status: fields.length > 0 ? "changed" : "same", name: a.name, kind: a.kind, before: b, after: a, fields });
  }
  for (const [key, b] of old) if (!now.has(key)) nodes.push({ status: "removed", name: b.name, kind: b.kind, before: b, after: null, fields: [] });

  const text = (l: SnapshotView["links"][number]) => `${l.from}\u0000${l.output}\u0000${l.to}\u0000${l.input}`;
  const oldLinks = keyed(before.links, text);
  const newLinks = keyed(after.links, text);
  const links: LinkChange[] = [...newLinks].map(([key, link]) => ({ status: oldLinks.has(key) ? "same" : "added", link }));
  for (const [key, link] of oldLinks) if (!newLinks.has(key)) links.push({ status: "removed", link });
  return { nodes, links };
}

export type FlowVersionView = {
  entry: HistoryEntryView;
  flowName: string;
  deleted: boolean;
  lock: FlowLock | null;
  before: SnapshotView | null;
  after: SnapshotView;
  /** How many versions the Flow has, and the ids of the versions on either side, for stepping through. */
  count: number;
  olderId: string | null;
  newerId: string | null;
};

/** One version with the graph before and after it. */
export async function viewFlowVersion(deps: AppDeps, org: OrgContext, flowId: string, versionId: string): Promise<FlowVersionView | null> {
  const found = await getFlowVersion(deps.db, org.id, flowId, versionId);
  const history = await viewFlowHistory(deps, org, flowId);
  const entry = history?.entries.find((e) => e.id === versionId);
  if (!found || !history || !entry) return null;
  // Entries are newest first.
  const at = history.entries.indexOf(entry);
  return {
    entry,
    flowName: history.name,
    deleted: history.deleted,
    lock: history.lock,
    before: found.previous ? snapshotView(found.previous.snapshot) : null,
    after: snapshotView(found.version.snapshot),
    count: history.entries.length,
    olderId: history.entries[at + 1]?.id ?? null,
    newerId: history.entries[at - 1]?.id ?? null,
  };
}

export type RestoreOutcome = { ok: true } | { ok: false; error: string };

/** Restore (issue #181): any Member; same lock rule as a save (FLW-7). Audit `flow.restore`. */
export async function restoreMyFlowVersion(deps: AppDeps, org: OrgContext, viewer: Viewer, flowId: string, versionId: string): Promise<RestoreOutcome> {
  const result = await restoreFlowVersion(deps.db, org.id, flowId, versionId, viewer.email, deps.clock.now());
  if (!result.ok) {
    switch (result.reason) {
      case "not-found":
        return { ok: false, error: "That Flow or version no longer exists. To use a deleted Flow, clone it from its history." };
      case "locked":
        return { ok: false, error: `Locked by Run ${result.lock.runId} (${result.lock.state.replaceAll("_", " ")}). Restore it when that Run ends.` };
      case "bad-ids":
        return { ok: false, error: "That version could not be restored. Clone it instead." };
    }
  }
  await recordAudit(deps.db, { orgId: org.id, actorEmail: viewer.email, action: "flow.restore", subjectType: "flow", subjectId: flowId, detail: { restoredFromVersionId: versionId, versionId: result.versionId } });
  return { ok: true };
}

/** Clone a version of a deleted Flow into a new Flow (issue #181). Audit `flow.create`. */
export async function cloneMyDeletedFlow(deps: AppDeps, org: OrgContext, viewer: Viewer, flowId: string, versionId: string): Promise<CloneFlowResult> {
  const copy = await cloneFlowVersion(deps.db, org.id, flowId, versionId, viewer.email, deps.clock.now());
  if (!copy.ok) return { ok: false, error: "That version no longer exists." };
  await recordAudit(deps.db, { orgId: org.id, actorEmail: viewer.email, action: "flow.create", subjectType: "flow", subjectId: copy.id, detail: { clonedFrom: flowId, versionId: copy.versionId } });
  return { ok: true, flowId: copy.id, name: copy.name };
}
