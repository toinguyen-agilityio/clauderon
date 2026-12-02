import { describe, expect, it } from "vitest";
import { TRANSCRIPT_LIMITS, agentSupportsTranscripts, readTranscript, transcriptKeys } from "../src/transcript";

const hide = (text: string) => text.replaceAll("s3cret", "****");
const jsonl = (...lines: unknown[]) => lines.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n");
const user = (uuid: string, content: unknown, extra: object = {}) => ({ type: "user", uuid, timestamp: `t-${uuid}`, message: { role: "user", content }, ...extra });
const assistant = (uuid: string, id: string, content: unknown[], extra: object = {}) => ({ type: "assistant", uuid, timestamp: `t-${uuid}`, cwd: "/w", message: { id, role: "assistant", content }, ...extra });

describe("readTranscript (ADR 0016)", () => {
  it("keeps prompts, Claude's text and tool calls, and leaves out tool results, thinking, sidechains and bookkeeping", () => {
    const text = jsonl(
      { type: "ai-title", aiTitle: "x" },
      user("u1", "Fix it with s3cret"),
      assistant("a1", "m1", [{ type: "thinking", thinking: "hmm" }]),
      assistant("a2", "m1", [{ type: "text", text: "Looking" }]),
      assistant("a3", "m1", [{ type: "tool_use", name: "Bash", input: { command: "TOKEN=s3cret pnpm test --filter x" } }]),
      user("u2", [{ type: "tool_result", content: "lots of output" }]),
      assistant("a4", "m2", [{ type: "tool_use", name: "Edit", input: { file_path: "/w/src/a.ts" } }]),
      assistant("a5", "m3", [{ type: "text", text: "side" }], { isSidechain: true }),
      user("u3", "<caveat>", { isMeta: true }),
      "{ not json",
    );
    expect(readTranscript(text, hide)).toEqual({
      messages: [
        { role: "user", at: "t-u1", text: "Fix it with ****", calls: [] },
        { role: "assistant", at: "t-a2", text: "Looking", calls: [{ tool: "Bash", target: "pnpm test" }] },
        { role: "assistant", at: "t-a4", text: "", calls: [{ tool: "Edit", target: "src/a.ts" }] },
      ],
      truncated: false,
      inherited: 0,
    });
  });

  it("leaves out lines copied from the source session, by uuid or by type and time", () => {
    const source = jsonl(user("u1", "Plan it"), assistant("a1", "m1", [{ type: "text", text: "Plan" }]));
    const forked = jsonl(user("u1", "Plan it"), { ...assistant("x1", "m1", [{ type: "text", text: "Plan" }]), timestamp: "t-a1" }, user("u2", "Now code it"));
    const result = readTranscript(forked, hide, transcriptKeys(source));
    expect(result.inherited).toBe(2);
    expect(result.messages.map((m) => m.text)).toEqual(["Now code it"]);
  });

  it("cuts long messages and keeps only the latest ones", () => {
    const long = "x".repeat(TRANSCRIPT_LIMITS.messageChars + 10);
    const lines = Array.from({ length: TRANSCRIPT_LIMITS.messages + 5 }, (_, i) => user(`u${i}`, i === TRANSCRIPT_LIMITS.messages + 4 ? long : `m${i}`));
    const result = readTranscript(jsonl(...lines), hide);
    expect(result.truncated).toBe(true);
    expect(result.messages).toHaveLength(TRANSCRIPT_LIMITS.messages);
    expect(result.messages[0]!.text).toBe("m5");
    expect(result.messages.at(-1)!.text).toHaveLength(TRANSCRIPT_LIMITS.messageChars + 1);
  });

  it("is answered by Agents from 0.8.0", () => {
    expect(agentSupportsTranscripts("0.7.9+abc")).toBe(false);
    expect(agentSupportsTranscripts("0.8.0-dev")).toBe(true);
    expect(agentSupportsTranscripts(null)).toBe(false);
  });
});
