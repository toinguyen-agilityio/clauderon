# The Agent reads a Node's Claude session on demand

The Run page shows an Agent or Grill Node's live log and, in the Node inspector, one summary per turn: token counts, tool names and targets, and result sizes, never contents (#105). A Starter who wants to know why Claude did something, or to carry on where a failed Node stopped, has nothing more: the reasoning lives only in Claude Code's own session file on the Starter's Machine, `~/.claude/projects/<folder>/<session id>.jsonl`.

**Decision:** the Starter can open a Node's transcript, and the Agent reads it from that file when asked. Nothing of it is stored by the Gateway or the web app.

```
browser ─session.transcript─▶ Gateway ─session.read─▶ Agent on the Starter's Machine
   ▲                             │ checks: Starter, Machine connected, Agent >= 0.8.0
   └──────session.transcript─────┴◀─session.transcript── reads ~/.claude/projects/*/<id>.jsonl, masks
```

- **Who**: only the Run's Starter. The session ran under their Claude login on their Machine (ADR 0001, ADR 0006). The Gateway checks the Starter on every request; the web app shows the Transcript tab and the resume command to the Starter only.
- **What is shown**: Claude's messages, the prompts it was given, and each tool call's name and target (the same `toolTarget`, `scrubTarget` and length cap as the inspector). Tool results, thinking blocks, sidechains and Claude Code's bookkeeping lines are left out. Each message is cut at 8,000 characters and a transcript at 400 messages; the reply says when it was cut.
- **Masking**: the Agent runs `mask` with its known secrets on every text before it sends it (NFR-1). The Gateway passes the reply to the one socket that asked and writes it nowhere, not even to its log.
- **When**: on opening the tab and on Refresh, once the Attempt has a session id. The Run engine stores it when a Claude call ends, so a Node's first call has none while it runs, while a Grill round waiting for answers and a resumed call do; the live log stays the realtime view. The Machine must be connected, and the file must still exist: Claude Code removes old sessions by itself (about 30 days by default), and a removed Machine has none. The browser is told which of these applies.
- **Finding the file**: the Agent looks for `<session id>.jsonl` in every folder under `$CLAUDE_CONFIG_DIR/projects` (default `~/.claude/projects`), because the worktree, whose path names the folder, is gone once a Run succeeds (RUN-14).
- **A continued session** (ADR 0015) is a full copy of its source plus its own turns. The Gateway also sends the source Attempt's session id; the Agent leaves out every line whose `uuid`, or type and timestamp, also appears in the source file, and the tab links to the source Node. If the source file is gone, the whole copy is shown.
- **Resume by hand**: for a Failed or Interrupted Run whose worktree still exists, the Starter can copy `cd '<worktree>' && claude --resume <session id>` and run it in their own terminal. Changes made that way stay in the Run's branch and are seen by a later Retry, and the page says so. Removing a kept worktree is a Cancel of its Run (RUN-8, RUN-14); the Machine page lists the kept worktrees with that action.
- **Protocol**: `session.read` (Gateway → Agent) and `session.transcript` (Agent → Gateway) on the Agent link; `session.transcript` request and `session.transcript` / `session.failed` events on `/browser`. The Gateway sends `session.read` only to an Agent at 0.8.0 or later (`agentSupportsTranscripts`), and gives up after 15 seconds.

## Consequences

The session file's format is Claude Code's own and is not a published contract. The reader skips any line it does not understand, so a format change shows a shorter transcript, not an error; the format seen while writing this was Claude Code 2.1.x.

## Considered Options

- **Store the whole transcript**: readable when the Machine is offline and after Claude Code removes the file, but it reverses #105, puts code and command output from every Run in the database, and makes masking the only thing between a leaked secret and every Member.
- **Show tool results too**: explains more, but tool results are most of a session's bytes and the most likely place for a secret that `mask` does not know.
- **Tail the file while the Node runs**: duplicates the live log and needs a file watcher on every platform.
- **Chat with the session from the web app**: the most convenient, but it adds work outside the Flow's DAG to a Run that has ended, with no Node, Attempt or Output to record it.
