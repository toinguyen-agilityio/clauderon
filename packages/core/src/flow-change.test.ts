import { describe, expect, it } from "vitest";
import { flowChangedSinceRun } from "./flow-change";

describe("flowChangedSinceRun", () => {
  it("warns when someone else changed the Flow after the Member's last Run", () => {
    expect(flowChangedSinceRun({ lastForeignEditAtMs: 200, lastRunAtMs: 100 })).toBe(true);
  });

  it("stays quiet when no foreign change is newer than the last Run", () => {
    expect(flowChangedSinceRun({ lastForeignEditAtMs: 100, lastRunAtMs: 100 })).toBe(false);
    expect(flowChangedSinceRun({ lastForeignEditAtMs: 50, lastRunAtMs: 100 })).toBe(false);
  });

  it("stays quiet when the Member has never run the Flow", () => {
    expect(flowChangedSinceRun({ lastForeignEditAtMs: 200, lastRunAtMs: null })).toBe(false);
  });

  it("stays quiet when no one else has changed it (only the Member has)", () => {
    expect(flowChangedSinceRun({ lastForeignEditAtMs: null, lastRunAtMs: 100 })).toBe(false);
  });

  it("warns on an earlier foreign edit even if the Member edited more recently", () => {
    // The server passes the newest *foreign* edit, which is after the last Run,
    // so a later self-edit cannot hide it.
    expect(flowChangedSinceRun({ lastForeignEditAtMs: 150, lastRunAtMs: 100 })).toBe(true);
  });
});
