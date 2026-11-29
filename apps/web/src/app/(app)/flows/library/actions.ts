"use server";

import { cloneMyNode, createMyNode, deleteMyNode, exportMyNodes, importMyNodes, updateMyNode, type ExportNodesResult, type ImportNodesResult, type LibraryInput, type CloneNodeOutcome, type NodeOutcome } from "../../../../server/library";
import { deps, requireOrg, revalidateOrg } from "../../../../server/runtime";

/** Create (no id) or edit a library Node; the form sends it as one object. */
export async function saveNodeAction(nodeId: string | null, input: LibraryInput): Promise<NodeOutcome> {
  const { member, org } = await requireOrg();
  const result = nodeId ? await updateMyNode(deps(org.id), org, member, nodeId, input) : await createMyNode(deps(org.id), org, member, input);
  await revalidateOrg("/flows/library");
  await revalidateOrg("/flows");
  return result;
}

export async function deleteNodeAction(nodeId: string): Promise<NodeOutcome> {
  const { member, org } = await requireOrg();
  const result = await deleteMyNode(deps(org.id), org, member, nodeId);
  await revalidateOrg("/flows/library");
  return result;
}

/** Import Nodes from a Node file (issue #116). */
export async function importNodesAction(text: string): Promise<ImportNodesResult> {
  const { member, org } = await requireOrg();
  const result = await importMyNodes(deps(org.id), org, member, text);
  await revalidateOrg("/flows/library");
  await revalidateOrg("/flows");
  return result;
}

/** Build the file for the chosen library Nodes (issue #116); the browser saves it. */
export async function exportNodesAction(nodeIds: string[]): Promise<ExportNodesResult> {
  const { org } = await requireOrg();
  return exportMyNodes(deps(org.id), org, nodeIds);
}

/** Clone a sample Node into the library as an editable copy. */
export async function cloneNodeAction(nodeId: string): Promise<CloneNodeOutcome> {
  const { member, org } = await requireOrg();
  const result = await cloneMyNode(deps(org.id), org, member, nodeId);
  await revalidateOrg("/flows/library");
  await revalidateOrg("/flows");
  return result;
}
