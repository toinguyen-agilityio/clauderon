// Whether a Flow was altered since a Member last ran it, so the Flows list and
// the Start Run dialog can warn before the Member starts a Run on their own
// Machine (issue #284, from the security spike #262 / R9). Pure, so it is
// unit-tested; the server supplies the times and who last changed the Flow.

export type FlowChangeInput = {
  /**
   * When someone other than this Member last changed the Flow (ms since epoch),
   * or null if no such change exists. "Change" is any Flow version, including a
   * shared library-Node edit, since each records a Flow version (issue #284).
   */
  lastForeignEditAtMs: number | null;
  /** When this Member last started a Run of the Flow, or null if never. */
  lastRunAtMs: number | null;
};

/**
 * True when someone other than the Member changed the Flow after the Member
 * last ran it. Looking at the newest foreign change (not only the latest change
 * overall) means a small self-edit cannot hide an earlier foreign one. False
 * when the Member has never run it, or no one else has changed it since.
 */
export function flowChangedSinceRun({ lastForeignEditAtMs, lastRunAtMs }: FlowChangeInput): boolean {
  if (lastRunAtMs === null || lastForeignEditAtMs === null) return false;
  return lastForeignEditAtMs > lastRunAtMs;
}
