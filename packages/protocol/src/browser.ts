import { z } from "zod";

type TranscriptMessage = { role: "user" | "assistant"; at: string | null; text: string; calls: { tool: string; target: string | null }[] };

// Browser <-> Gateway messages (spec M1 §5.1): live logs and Run changes on `/browser`.

export const browserRequest = z.discriminatedUnion("type", [
  /** Live log lines of one Attempt, after `afterSeq` (backfilled from storage first). */
  z.object({ type: z.literal("subscribe.log"), attemptId: z.string(), afterSeq: z.number().int().optional() }),
  z.object({ type: z.literal("unsubscribe.log"), attemptId: z.string() }),
  /** A `run.changed` whenever the Run's state or Attempts change. */
  z.object({ type: z.literal("subscribe.run"), runId: z.string() }),
  /** A `needs.changed` whenever a Run starts or stops waiting for a person (the Needs you list). */
  z.object({ type: z.literal("subscribe.needs") }),
  /** A Flow Draft (ADR 0008) on the Member's own Machine, from a description. */
  z.object({ type: z.literal("draft.start"), draftId: z.string().uuid(), description: z.string().min(1).max(4_000) }),
  /** Change the draft as the note says; `flow` is the draft the browser shows, for when the session is gone. */
  z.object({ type: z.literal("draft.revise"), draftId: z.string().uuid(), description: z.string().max(4_000), flow: z.string().max(1_000_000), note: z.string().min(1).max(4_000) }),
  z.object({ type: z.literal("draft.cancel"), draftId: z.string().uuid() }),
  /** A Node's Claude transcript, read from the Starter's Machine (ADR 0016); only the Starter gets it. */
  z.object({ type: z.literal("session.transcript"), requestId: z.string().min(1).max(64), attemptId: z.string().uuid() }),
]);
export type BrowserRequest = z.infer<typeof browserRequest>;

/** What a `notify` is about (#198): the Run needs a person, ended, or someone else acted on it. */
export const NOTIFY_KINDS = ["needs_human", "succeeded", "failed", "interrupted", "approved", "rejected", "answered", "cancelled", "retried"] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];

/**
 * Sent only to the Run's Starter (#198). Plain text from the Ticket and the
 * Flow; never secrets. `request` says what a `needs_human` asks for; `actor`
 * is who acted, for the actions of another Member.
 */
export const notifyEvent = z.object({
  type: z.literal("notify"),
  kind: z.enum(NOTIFY_KINDS),
  runId: z.string(),
  /** The Run's Organization, so the notification opens the Run there (ADR 0013); absent from an older Gateway. */
  orgSlug: z.string().optional(),
  ticketKey: z.string(),
  ticketTitle: z.string(),
  flowName: z.string(),
  nodeName: z.string().optional(),
  request: z.enum(["approve", "grill", "turns"]).optional(),
  actor: z.string().optional(),
});
export type NotifyEvent = z.infer<typeof notifyEvent>;

export type BrowserEvent =
  | { type: "log"; attemptId: string; seq: number; stream: "stdout" | "stderr" | "system"; text: string }
  | { type: "run.changed"; runId: string }
  /** The set of open human requests changed; the browser fetches the list again. */
  | { type: "needs.changed" }
  /** A checked Flow file (JSON text) and the names of the Nodes it would add to the library. */
  | { type: "draft.ready"; draftId: string; flow: string; newNodes: string[] }
  | { type: "draft.failed"; draftId: string; error: string }
  /** The transcript a `session.transcript` request asked for (ADR 0016). */
  | {
      type: "session.transcript";
      requestId: string;
      attemptId: string;
      messages: TranscriptMessage[];
      truncated: boolean;
      inherited: number;
      /** The Node whose session this one continues, when lines were left out for it. */
      source: { attemptId: string; nodeName: string } | null;
    }
  | { type: "session.failed"; requestId: string; attemptId: string; error: string }
  | NotifyEvent;

/** Parses a browser message with `schema`, or null when it is not valid. */
export function parseBrowserMessage<T>(schema: z.ZodType<T>, text: string): T | null {
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
