# Spike: forking a Claude session for the next Node (ADR 0015)

> **Status:** run on 2026-12-01 with Claude Code 2.1.331 on macOS, in a scratch git repository, with a Member's own login. Not yet run on Linux or Windows (Git Bash), and not yet on a real Flow.

## Goal

Confirm what ADR 0015 relies on: that `claude -p --resume <id> --fork-session` gives the next Node the earlier Node's context in a new session, leaves the earlier session unchanged, and fails in ways the Agent can recognise.

## Steps

All runs used `-p --output-format stream-json --verbose`, as the Agent does (`apps/host-agent/src/claude.ts`), with the prompt on stdin.

1. Source session: in a repository whose `notes.txt` holds a secret word, `--model haiku --allowedTools Read`, prompt "Read notes.txt and reply with just OK."
2. Fork: same folder, `--resume <source> --fork-session --model haiku`, prompt "Without using any tools: what is the secret word you read earlier?"
3. Fork with another model: as 2 with `--model sonnet`.
4. Unknown session: `--resume 11111111-2222-3333-4444-555555555555 --fork-session`.
5. Fork from another folder: as 2, run from an empty folder that is not the source's.
6. Unknown flag: `claude -p --bogus-fork-flag`, standing in for a Claude Code without `--fork-session`.

## Findings

| Question | Answer |
| --- | --- |
| Does the fork know what the source read? | Yes: it answered with the secret word without any tool call. |
| Does the fork get a new session id? | Yes: the `system`/`init` event and the `result` event both carry the new id, so `node.result.sessionId` needs no change. |
| Is the source session unchanged? | Yes: its file under `~/.claude/projects/<folder>/<id>.jsonl` had the same line count and checksum before and after each fork. |
| Prompt cache, same model, run within minutes | Warm: 42,290 tokens read from cache, 1,837 written (`cache_read_input_tokens`, `cache_creation_input_tokens`). Most of the 42k is Claude Code's own system prompt and tools, which a fresh session also reads, so the extra cost of a fork is the source session's own content. |
| Fork with another `--model` | Works (Sonnet answered correctly), but the cache does not carry over: 44,367 tokens written, none read. |
| Unknown session | Exit code 1, `result` event with `subtype: error_during_execution` and `errors: ["No conversation found with session ID: …"]`, same text on stderr. The Agent's `UNKNOWN_SESSION` pattern (`apps/host-agent/src/nodes.ts`) already matches it, so it reports `sessionGone`. |
| Fork from another folder | Works: Claude Code found the session although it was stored under the source's folder. All Nodes of a Run share one worktree anyway. |
| Claude Code without the flag | Exit code 1 before any event, stderr `error: unknown option '--<flag>'`. `UNKNOWN_SESSION` does not match it: the Agent needs a second pattern for `unknown option '--fork-session'`. |

## Fork or plain resume

Same setup, a new source session A, then:

7. Plain resume as Node B: `--resume A` without `--fork-session`, prompt "Step B: reply with the secret word in lowercase."
8. Resume A again, as a later fork or retry would: "List every step you were asked to do in this conversation."

| Question | Plain `--resume` | `--fork-session` |
| --- | --- | --- |
| Session id of B | The same as A (`init` and `result`) | A new one |
| A's transcript | Grows: 52 → 70 lines, B's turns are now part of A | Unchanged |
| What a later resume of A sees | A's step **and B's step** (8 listed both) | Only A's step |
| Prompt cache, same model | 42,709 read, 1,549 written | 42,290 read, 1,837 written: the same |
| Disk | One file | One more file per fork, a full copy (about 400 KB each here) |

So the two cost the same in tokens; what differs is whether A's session stays A's. With plain resume every later use of A, a re-fork after B fails, a second Node continuing A, or two Nodes continuing A at once, gets B's work mixed in.

## A real Run (2026-12-01)

Issue #304 ran three times on the local app, Agent 0.7.0: twice with Fix continuing Debug / check's session and PR continuing Fix's, once with every Node fresh. All three fixed the bug the same way with a regression test.

- Claude Code's `result` usage of a forked session **includes the usage of the sessions it was forked from**: Fix reported 76,266 cache-creation tokens, Debug's 63,174 plus its own 13,092, which matches the sum of its own turns. The Run engine now subtracts the sources' usage (`ownUsage`).
- Fix + PR, priced as input (cache write ×1.25, cache read ×0.1, output ×5): fresh ≈ 181k, forked ≈ 153k and ≈ 182k. Forked Nodes write far less cache but read more on every turn; the two forked Runs differed more from each other than from the fresh one.
- Fix took 5 turns fresh, 6 and 9 forked; times were the same within a few seconds.

## Still to check

- Linux and Windows (Git Bash) Machines.
- The tokens of the sample "Plan and deliver" Flow, fresh against forked, on a real Ticket.
- The oldest Claude Code release that has `--fork-session`, if any Machine runs an older one.
