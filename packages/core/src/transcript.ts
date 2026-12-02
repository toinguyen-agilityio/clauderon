import { MAX_CALLS_PER_TURN, MAX_TARGET_LENGTH, scrubTarget, toolTarget } from "./inspector";
import { agentAtLeast } from "./run-attachment";

// A Node's Claude transcript, read on demand from Claude Code's session file on the Starter's
// Machine (ADR 0016). Pure: the Agent reads the files and calls these; nothing is stored.

/** The first Agent version that answers `session.read`. */
export const TRANSCRIPTS_MIN_AGENT = "0.8.0";
export const agentSupportsTranscripts = (version: string | null | undefined) => agentAtLeast(version, TRANSCRIPTS_MIN_AGENT);

/** How long the Gateway waits for the Agent's answer. */
export const TRANSCRIPT_TIMEOUT_MS = 15_000;

export const TRANSCRIPT_LIMITS = {
  /** Characters kept of one message; the rest is cut with an ellipsis. */
  messageChars: 8_000,
  /** Messages kept of one transcript, the latest ones. */
  messages: 400,
  /** Characters of all messages together, so one answer stays well under the socket's limit. */
  totalChars: 1_000_000,
} as const;

export type TranscriptCall = { tool: string; target: string | null };
export type TranscriptMessage = {
  role: "user" | "assistant";
  /** ISO time from the session file, when it has one. */
  at: string | null;
  text: string;
  calls: TranscriptCall[];
};
export type Transcript = {
  messages: TranscriptMessage[];
  /** Older messages were left out to stay within `TRANSCRIPT_LIMITS`. */
  truncated: boolean;
  /** Lines left out because they were copied from the session this one continues (ADR 0015). */
  inherited: number;
};

type Block = { type?: string; text?: string; name?: string; input?: unknown };
type Line = {
  type?: string;
  uuid?: string;
  timestamp?: string;
  cwd?: string;
  isSidechain?: boolean;
  isMeta?: boolean;
  message?: { id?: string; role?: string; content?: string | Block[] };
};

function parseLines(jsonl: string): Line[] {
  const lines: Line[] = [];
  for (const raw of jsonl.split("\n")) {
    if (!raw.trim()) continue;
    try {
      const line: unknown = JSON.parse(raw);
      if (typeof line === "object" && line !== null && !Array.isArray(line)) lines.push(line as Line);
    } catch {
      // A half-written last line, or a format this reader does not know: skipped.
    }
  }
  return lines;
}

/** One line's identities: its `uuid`, and its type with its timestamp, in case a copy renumbers lines. */
function keysOf(line: Line): string[] {
  const keys: string[] = [];
  if (line.uuid) keys.push(`u:${line.uuid}`);
  if (line.type && line.timestamp) keys.push(`t:${line.type}:${line.timestamp}`);
  return keys;
}

/** The identities of every line of a session file, to leave out of a session forked from it. */
export function transcriptKeys(jsonl: string): Set<string> {
  return new Set(parseLines(jsonl).flatMap(keysOf));
}

function cut(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** A tool call's target as the inspector keeps it: scrubbed, relative to the session's folder, masked, capped. */
function target(tool: string, input: unknown, cwd: string | undefined, hide: (text: string) => string): string | null {
  const raw = toolTarget(input);
  if (raw === null) return null;
  let kept = scrubTarget(tool, raw);
  if (tool !== "Bash" && cwd && !/^[a-z][a-z0-9+.-]*:\/\//i.test(kept)) {
    const path = kept.replaceAll("\\", "/");
    const root = cwd.replaceAll("\\", "/").replace(/\/+$/, "");
    if (root && path.startsWith(`${root}/`)) kept = path.slice(root.length + 1);
  }
  return cut(hide(kept), MAX_TARGET_LENGTH);
}

/**
 * Reads a Claude Code session file into what the Transcript tab shows (ADR 0016): the prompts,
 * Claude's messages and each tool call's name and target. Tool results, thinking, sidechains and
 * bookkeeping lines are left out; so is every line found in `inherited`, the keys of the session
 * this one was forked from. `hide` masks every text before it is kept.
 */
export function readTranscript(jsonl: string, hide: (text: string) => string, inherited: ReadonlySet<string> = new Set()): Transcript {
  const messages: TranscriptMessage[] = [];
  let skipped = 0;
  // Claude Code writes one line per content block; the blocks of one API message share its id.
  let openId: string | null = null;

  for (const line of parseLines(jsonl)) {
    if ((line.type !== "user" && line.type !== "assistant") || line.isSidechain || line.isMeta || !line.message) continue;
    if (keysOf(line).some((k) => inherited.has(k))) {
      skipped++;
      openId = null;
      continue;
    }
    const content = line.message.content;
    const blocks: Block[] = typeof content === "string" ? [{ type: "text", text: content }] : Array.isArray(content) ? content : [];
    const text = blocks
      .filter((b) => b.type === "text" && typeof b.text === "string" && b.text.trim() !== "")
      .map((b) => b.text!.trim())
      .join("\n\n");

    if (line.type === "user") {
      openId = null;
      // A user line that only carries tool results is not a prompt.
      if (text) messages.push({ role: "user", at: line.timestamp ?? null, text: cut(hide(text), TRANSCRIPT_LIMITS.messageChars), calls: [] });
      continue;
    }

    const calls = blocks
      .filter((b) => b.type === "tool_use")
      .map((b) => ({ tool: cut(b.name ?? "?", 64), target: target(b.name ?? "?", b.input, line.cwd, hide) }));
    if (!text && calls.length === 0) continue;
    const last = messages.at(-1);
    const id = line.message.id ?? null;
    if (last && last.role === "assistant" && id !== null && id === openId) {
      if (text) last.text = cut(last.text ? `${last.text}\n\n${hide(text)}` : hide(text), TRANSCRIPT_LIMITS.messageChars);
      last.calls = [...last.calls, ...calls].slice(0, MAX_CALLS_PER_TURN);
    } else {
      messages.push({ role: "assistant", at: line.timestamp ?? null, text: text ? cut(hide(text), TRANSCRIPT_LIMITS.messageChars) : "", calls: calls.slice(0, MAX_CALLS_PER_TURN) });
    }
    openId = id;
  }

  // Keep the latest messages within both limits.
  let kept = messages.slice(-TRANSCRIPT_LIMITS.messages);
  let total = kept.reduce((n, m) => n + m.text.length, 0);
  while (kept.length > 1 && total > TRANSCRIPT_LIMITS.totalChars) {
    total -= kept[0]!.text.length;
    kept = kept.slice(1);
  }
  return { messages: kept, truncated: kept.length < messages.length, inherited: skipped };
}
