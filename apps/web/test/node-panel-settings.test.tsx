// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LibraryNode } from "@clauderon/core";

vi.mock("next/navigation", () => ({
  usePathname: () => "/o/acme/flows/f1",
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

import { OrgProvider } from "../src/components/org-link";
import { NodePanel, type NodeSettings } from "../src/app/(app)/flows/[id]/node-panel";
import type { Placement } from "../src/app/(app)/flows/[id]/flow-node";

afterEach(cleanup);

const placement = { id: "p1", nodeId: "n1", x: 0, y: 0, label: null, extraInstructions: "", enabledOptionalOutputs: [], sessionFrom: null } as unknown as Placement;

function panel(lib: LibraryNode, settings?: NodeSettings) {
  return render(
    <OrgProvider slug="acme">
      <NodePanel
        placement={placement}
        lib={lib}
        settings={settings}
        readOnly={false}
        usedOutputs={new Set()}
        links={{ from: new Map(), to: new Map() }}
        problems={[]}
        sessionSources={[]}
        onChange={() => {}}
        onClose={() => {}}
      />
    </OrgProvider>,
  );
}

const agent: LibraryNode = { id: "n1", name: "Code a change", kind: "agent", inputs: [], outputs: [] };
const none: NodeSettings = { instructions: "", command: null, model: null, maxTurns: null, grillExit: null };
const command: LibraryNode = { id: "n2", name: "Run tests", kind: "command", inputs: [], outputs: [] };

describe("NodePanel library settings (#321)", () => {
  it("shows an Agent Node's instructions, model and turn limit, read-only, with a link to edit it in the library", () => {
    panel(agent, { ...none, instructions: "Write the change and its tests.", model: "sonnet", maxTurns: 50 });
    const section = screen.getByRole("region", { name: "Library Node" });
    expect(within(section).getByText("Write the change and its tests.")).toBeTruthy();
    expect(within(section).getByText("Sonnet")).toBeTruthy();
    expect(within(section).getByText("50")).toBeTruthy();
    expect(within(section).queryByRole("textbox")).toBeNull();
    expect(within(section).getByRole("link", { name: "Edit in library" }).getAttribute("href")).toBe("/o/acme/flows/library?node=n1");
  });

  it("says Default for a model and turn limit that are not set", () => {
    panel(agent, none);
    const section = screen.getByRole("region", { name: "Library Node" });
    expect(within(section).getByText("Default")).toBeTruthy();
    expect(within(section).getByText("200 (default)")).toBeTruthy();
    expect(within(section).getByText("No instructions.")).toBeTruthy();
  });

  it("shows a Command Node's shell command", () => {
    panel(command, { ...none, command: "pnpm test" });
    const section = screen.getByRole("region", { name: "Library Node" });
    expect(within(section).getByText("Shell command")).toBeTruthy();
    expect(within(section).getByText("pnpm test")).toBeTruthy();
    expect(within(section).queryByText("Model")).toBeNull();
  });

  it("shows a Grill Node's model, turn limit and when it finishes", () => {
    panel({ id: "n4", name: "Grill the plan", kind: "grill", inputs: [], outputs: [] }, { ...none, instructions: "Ask about gaps.", grillExit: "approval" });
    const section = screen.getByRole("region", { name: "Library Node" });
    expect(within(section).getByText("Ask about gaps.")).toBeTruthy();
    expect(within(section).getByText("Finishes when")).toBeTruthy();
    expect(within(section).getByText("Answered and approved")).toBeTruthy();
  });

  it("shows an Approve or Input Node's instructions, without a model or turn limit", () => {
    for (const kind of ["approve", "input"] as const) {
      panel({ id: `n-${kind}`, name: kind, kind, inputs: [], outputs: [] }, { ...none, instructions: `What the ${kind} step asks.` });
      const section = screen.getByRole("region", { name: "Library Node" });
      expect(within(section).getByText(`What the ${kind} step asks.`)).toBeTruthy();
      expect(within(section).queryByText("Model")).toBeNull();
      expect(within(section).getByRole("link", { name: "Edit in library" }).getAttribute("href")).toBe(`/o/acme/flows/library?node=n-${kind}`);
      cleanup();
    }
  });

  it("shows nothing without settings (a Node the library no longer has)", () => {
    panel(agent);
    expect(screen.queryByRole("region", { name: "Library Node" })).toBeNull();
  });
});
