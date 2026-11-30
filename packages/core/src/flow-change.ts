// Whether a Flow was altered since a Member last ran it, so the Flows list and
// the Start Run dialog can warn before the Member starts a Run on their own
// Machine (issue #284, from the security spike #262 / R9). Pure, so it is
// unit-tested; the server supplies the times and who last changed the Flow.

export type FlowChangeInput = {
  /** When the Flow was last changed (ms since epoch). */
  updatedAtMs: number;
  /** When this Member last started a Run of the Flow, or null if never. */
  lastRunAtMs: number | null;
  /** The last change was this Member's own, so they already know about it. */
  updatedByViewer: boolean;
};

/**
 * True when someone other than the Member changed the Flow after the Member
 * last ran it. False when the Member has never run it (nothing to compare), or
 * made the last change themselves, or nothing changed since their last Run.
 */
export function flowChangedSinceRun({ updatedAtMs, lastRunAtMs, updatedByViewer }: FlowChangeInput): boolean {
  if (updatedByViewer) return false;
  if (lastRunAtMs === null) return false;
  return updatedAtMs > lastRunAtMs;
}
