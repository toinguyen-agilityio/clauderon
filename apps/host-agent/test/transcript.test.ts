import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { registerTranscriptHandlers } from "../src/transcript";
import { FakeLink, FakeSystem } from "./fakes";

const CLAUDE = "/home/ann/.claude";
const WORKTREE = "/home/ann/.clauderon/runs/r1";
// Built with `join`, like the Agent does, so the paths match on Windows too.
const session = (cwd: string, file: string) => join(CLAUDE, "projects", cwd.replace(/[^A-Za-z0-9]/g, "-"), file);

let system: FakeSystem;
let link: FakeLink;

beforeEach(() => {
  system = new FakeSystem();
  link = new FakeLink();
  registerTranscriptHandlers(link, system, { log: () => {}, knownSecrets: ["machine-token-value"], claudeDir: CLAUDE });
});

const jsonl = (...lines: object[]) => lines.map((l) => JSON.stringify(l)).join("\n") + "\n";
const prompt = { type: "user", uuid: "u1", timestamp: "2026-12-01T10:00:00.000Z", cwd: WORKTREE, message: { role: "user", content: "Fix the ledger" } };
const reply = {
  type: "assistant",
  uuid: "u2",
  timestamp: "2026-12-01T10:00:05.000Z",
  cwd: WORKTREE,
  message: { id: "m1", role: "assistant", content: [{ type: "text", text: "Reading with machine-token-value" }, { type: "tool_use", name: "Read", input: { file_path: `${WORKTREE}/src/ledger.ts` } }] },
};

describe("session.read (ADR 0016)", () => {
  it("finds the session in any project folder, even once the worktree is gone, and answers masked", async () => {
    system.files.set(session("/elsewhere", "other.jsonl"), "");
    system.files.set(session(WORKTREE, "sess-1.jsonl"), jsonl(prompt, reply));

    await link.deliver("session.read", { requestId: "q1", sessionId: "sess-1" });

    expect(link.of("session.transcript")).toEqual([
      {
        requestId: "q1",
        found: true,
        truncated: false,
        inherited: 0,
        messages: [
          { role: "user", at: prompt.timestamp, text: "Fix the ledger", calls: [] },
          { role: "assistant", at: reply.timestamp, text: expect.not.stringContaining("machine-token-value"), calls: [{ tool: "Read", target: "src/ledger.ts" }] },
        ],
      },
    ]);
  });

  it("leaves out what a continued session copied from its source", async () => {
    const own = { type: "assistant", uuid: "u9", timestamp: "2026-12-01T11:00:00.000Z", message: { id: "m9", role: "assistant", content: [{ type: "text", text: "Now coding" }] } };
    system.files.set(session(WORKTREE, "sess-1.jsonl"), jsonl(prompt, reply));
    system.files.set(session(WORKTREE, "sess-2.jsonl"), jsonl(prompt, reply, own));

    await link.deliver("session.read", { requestId: "q2", sessionId: "sess-2", sourceSessionId: "sess-1" });

    const [answer] = link.of("session.transcript");
    expect(answer!.inherited).toBe(2);
    expect(answer!.messages.map((m) => m.text)).toEqual(["Now coding"]);
  });

  it("says so when Claude Code no longer has the session, and never reads an odd session id", async () => {
    await link.deliver("session.read", { requestId: "q3", sessionId: "gone" });
    await link.deliver("session.read", { requestId: "q4", sessionId: "../../secrets" });
    expect(link.of("session.transcript")).toEqual([
      { requestId: "q3", found: false, messages: [], truncated: false, inherited: 0 },
      { requestId: "q4", found: false, messages: [], truncated: false, inherited: 0 },
    ]);
  });
});
