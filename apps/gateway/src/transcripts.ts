import { randomUUID } from "node:crypto";
import { TRANSCRIPT_TIMEOUT_MS, agentSupportsTranscripts, mask, type Clock, type TimerHandle } from "@clauderon/core";
import { attemptSession, getMachine, type Db, type Member } from "@clauderon/db";
import { browserRequest, parseBrowserMessage, type BrowserEvent, type LinkSocket, type Payload } from "@clauderon/protocol";
import type { MachineLinks } from "./machine-link";

export type TranscriptsOptions = {
  db: Db;
  links: MachineLinks;
  clock: Clock;
  secrets: readonly string[];
  timeoutMs?: number;
};

/** One request waiting for its Agent's answer. */
type Pending = {
  socket: LinkSocket;
  /** The browser's own id for the request, echoed back. */
  requestId: string;
  attemptId: string;
  machineId: string;
  source: { attemptId: string; nodeName: string } | null;
  timer: TimerHandle;
};

/**
 * A Node's Claude transcript (ADR 0016): the Starter asks, the Gateway checks that they started the
 * Run and asks the Agent on the Run's Machine, which reads and masks Claude Code's session file. The
 * answer goes back to that one socket and is never stored or logged.
 */
export class Transcripts {
  private pending = new Map<string, Pending>();

  constructor(private readonly opts: TranscriptsOptions) {}

  /** Handles one message from an authenticated browser socket; other messages are not ours. */
  async handle(socket: LinkSocket, member: Member, text: string): Promise<void> {
    const request = parseBrowserMessage(browserRequest, text);
    if (request?.type !== "session.transcript") return;
    const { requestId, attemptId } = request;
    const fail = (error: string) => send(socket, { type: "session.failed", requestId, attemptId, error });

    const session = await attemptSession(this.opts.db, attemptId);
    // Someone else's Run looks the same as no Run at all.
    if (!session || session.starterMemberId !== member.id) return fail("Only the person who started this Run can read its Claude session.");
    if (!session.sessionId) return fail("This Attempt has no Claude session.");
    const machine = session.machineId ? await getMachine(this.opts.db, session.machineId) : null;
    if (!machine) return fail("This Run's Machine was removed, and its Claude session with it.");
    if (!this.opts.links.connected(machine.id)) return fail("Your Machine is not connected. Start its Agent and try again.");
    if (!agentSupportsTranscripts(machine.agentVersion)) return fail("Your Machine's Agent is too old to read Claude sessions. Update the Agent and try again.");

    const id = randomUUID();
    const timer = this.opts.clock.setTimeout(() => {
      if (!this.pending.delete(id)) return;
      fail("Your Machine did not answer in time. Try again.");
    }, this.opts.timeoutMs ?? TRANSCRIPT_TIMEOUT_MS);
    this.pending.set(id, { socket, requestId, attemptId, machineId: machine.id, source: session.source ? { attemptId: session.source.attemptId, nodeName: session.source.nodeName } : null, timer });
    this.opts.links.send(machine.id, "session.read", { requestId: id, sessionId: session.sessionId, ...(session.source ? { sourceSessionId: session.source.sessionId } : {}) });
  }

  /** The browser went away: its answers are dropped when they come. */
  drop(socket: LinkSocket): void {
    for (const [id, p] of this.pending) {
      if (p.socket !== socket) continue;
      this.opts.clock.clearTimeout(p.timer);
      this.pending.delete(id);
    }
  }

  /** A `session.transcript` from an Agent: only the Machine that was asked can answer. */
  transcript(payload: Payload<"session.transcript">, machineId: string): void {
    const p = this.pending.get(payload.requestId);
    if (!p || p.machineId !== machineId) return;
    this.pending.delete(payload.requestId);
    this.opts.clock.clearTimeout(p.timer);
    const { requestId, attemptId } = p;
    if (payload.error) return send(p.socket, { type: "session.failed", requestId, attemptId, error: mask(`Could not read the session: ${payload.error}`, this.opts.secrets) });
    if (!payload.found) return send(p.socket, { type: "session.failed", requestId, attemptId, error: "Claude Code no longer has this session on your Machine: it removes old sessions by itself." });
    send(p.socket, {
      type: "session.transcript",
      requestId,
      attemptId,
      // The Agent masked with what it knows; the app's own secrets are masked here too (NFR-1).
      messages: payload.messages.map((m) => ({
        ...m,
        text: mask(m.text, this.opts.secrets),
        calls: m.calls.map((c) => ({ ...c, target: c.target === null ? null : mask(c.target, this.opts.secrets) })),
      })),
      truncated: payload.truncated,
      inherited: payload.inherited,
      source: payload.inherited > 0 ? p.source : null,
    });
  }
}

function send(socket: LinkSocket, event: BrowserEvent): void {
  socket.send(JSON.stringify(event));
}
