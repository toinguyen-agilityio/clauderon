"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatTime } from "../../../../components/format";
import { MarkdownBody } from "../../../../components/markdown-text";
import { useShellSocket } from "../../../../components/shell-socket";
import { CmdBox } from "../../machines/cmd-box";

type Message = { role: "user" | "assistant"; at: string | null; text: string; calls: { tool: string; target: string | null }[] };
type Loaded = { messages: Message[]; truncated: boolean; source: { attemptId: string; nodeName: string } | null };
type State = { status: "loading" } | { status: "failed"; error: string } | ({ status: "ready" } & Loaded);

/** The command that resumes a session in its worktree, in the Member's own terminal (ADR 0016). */
export function resumeCommand(worktreePath: string, sessionId: string): string {
  return `cd '${worktreePath.replaceAll("'", "'\\''")}' && claude --resume ${sessionId.replace(/[^A-Za-z0-9-]/g, "")}`;
}

/**
 * A Node's Claude transcript (ADR 0016), read from the Starter's Machine when the tab opens and
 * on Refresh: the prompts, Claude's messages and its tool calls, without tool results. Nothing is
 * stored; the live log stays the realtime view.
 */
export function TranscriptView({
  attemptId,
  resume,
  onOpenSource,
}: {
  attemptId: string;
  /** The resume command, for a Failed or Interrupted Run whose worktree is still there. */
  resume: string | null;
  /** Shows the Attempt whose session this one continues. */
  onOpenSource: (attemptId: string) => void;
}) {
  const socket = useShellSocket();
  const [state, setState] = useState<State>({ status: "loading" });
  // The latest request: an answer to an earlier one is ignored.
  const requestId = useRef<string | null>(null);

  useEffect(() => {
    if (!socket) return;
    const onMessage = (e: MessageEvent) => {
      const event = JSON.parse(String(e.data)) as { type?: string; requestId?: string; error?: string } & Partial<Loaded>;
      if (!event.requestId || event.requestId !== requestId.current) return;
      if (event.type === "session.failed") setState({ status: "failed", error: event.error ?? "Could not read the session." });
      if (event.type === "session.transcript") setState({ status: "ready", messages: event.messages ?? [], truncated: event.truncated ?? false, source: event.source ?? null });
    };
    socket.addEventListener("message", onMessage);
    return () => socket.removeEventListener("message", onMessage);
  }, [socket]);

  const load = useCallback(() => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    requestId.current = crypto.randomUUID();
    setState({ status: "loading" });
    socket.send(JSON.stringify({ type: "session.transcript", requestId: requestId.current, attemptId }));
  }, [socket, attemptId]);

  // Ask once the socket is open, and again after it reconnects.
  useEffect(load, [load]);

  return (
    <div className="stack" style={{ gap: 12 }} data-testid="transcript">
      <div className="row" style={{ gap: 8, justifyContent: "space-between" }}>
        <span className="faint small">Read from your Machine just now. Tool results are not shown, and nothing is stored.</span>
        <button type="button" className="btn sm" onClick={load} disabled={!socket || state.status === "loading"}>
          {state.status === "loading" ? "Reading…" : "Refresh"}
        </button>
      </div>

      {resume && (
        <div className="stack" style={{ gap: 6 }} data-testid="resume-command">
          <span className="eyebrow">Continue by hand</span>
          <CmdBox command={resume} />
          <span className="faint small">Run it on your Machine. What you change stays in this Run&apos;s branch, and a later Retry starts from it.</span>
        </div>
      )}

      {state.status === "failed" && (
        <div className="empty card" role="alert">
          <b>Could not read this session</b>
          {state.error}
        </div>
      )}
      {state.status === "loading" && !socket && <span className="faint small">Reconnecting…</span>}
      {state.status === "ready" && (
        <>
          {state.source && (
            <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => onOpenSource(state.source!.attemptId)}>
              Continues the session of {state.source.nodeName}: see its transcript for the earlier turns
            </button>
          )}
          {state.truncated && <span className="faint small">Only the latest messages are shown.</span>}
          {state.messages.length === 0 && <span className="faint small">No messages yet.</span>}
          <ol className="stack" style={{ gap: 10, listStyle: "none", margin: 0, padding: 0 }} aria-label="Transcript">
            {state.messages.map((m, i) => (
              <li key={i} className="card card-pad stack" style={{ gap: 6 }}>
                <span className="eyebrow">
                  {m.role === "user" ? "Prompt" : "Claude"}
                  {m.at && <span className="faint"> · {formatTime(new Date(m.at))}</span>}
                </span>
                {m.text && <MarkdownBody text={m.text} collapsed={m.role === "user"} />}
                {m.calls.map((c, j) => (
                  <span key={j} className="mono small faint">
                    {c.tool}
                    {c.target ? ` ${c.target}` : ""}
                  </span>
                ))}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
