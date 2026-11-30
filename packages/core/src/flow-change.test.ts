import { describe, expect, it } from "vitest";
import { flowChangedSinceRun } from "./flow-change";

describe("flowChangedSinceRun", () => {
  it("warns when someone else changed the Flow after the Member's last Run", () => {
    expect(flowChangedSinceRun({ updatedAtMs: 200, lastRunAtMs: 100, updatedByViewer: false })).toBe(true);
  });

  it("stays quiet when nothing changed since the last Run", () => {
    expect(flowChangedSinceRun({ updatedAtMs: 100, lastRunAtMs: 100, updatedByViewer: false })).toBe(false);
    expect(flowChangedSinceRun({ updatedAtMs: 50, lastRunAtMs: 100, updatedByViewer: false })).toBe(false);
  });

  it("stays quiet when the Member has never run the Flow", () => {
    expect(flowChangedSinceRun({ updatedAtMs: 200, lastRunAtMs: null, updatedByViewer: false })).toBe(false);
  });

  it("stays quiet when the Member made the last change themselves", () => {
    expect(flowChangedSinceRun({ updatedAtMs: 200, lastRunAtMs: 100, updatedByViewer: true })).toBe(false);
  });
});
