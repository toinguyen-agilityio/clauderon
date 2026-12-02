# Flow feature: test plan

Scope: the Flow feature end to end, from defining a Flow to a finished Run. Terms (Flow, Node, Run, Attempt, Machine, Agent, Slot, Starter) are as in `CONTEXT.md`. Results are in [flow-test-report.md](flow-test-report.md); what to do next is in [flow-improvement-roadmap.md](flow-improvement-roadmap.md).

## 1. What was inspected (the code, not the docs)

| Area | Where it lives | What the code actually does |
|---|---|---|
| Flow model and validation | `packages/core/src/flow.ts` | A Flow is placements of library Nodes plus typed edges. `validateFlow` checks: one Input Node, at least one end Node, no cycles, matching Output/input types, one edge per input, required inputs and input groups connected, optional Outputs turned on, `sessionFrom` pointing to an ancestor Agent/Grill Node. Start is refused for a Flow with problems (`apps/web/src/server/start.ts`). |
| Node types | `packages/core/src/library.ts`, `flow.ts` | `input` (and legacy `ticket`), `agent` (`claude -p`), `command` (bash), `approve`, `grill`. Agent/Grill have a model and a turn limit (default 200). `checkNodeDefinition` validates names, kinds, ports and limits. |
| Execution order | `topologicalOrder`, `nextNode` (`packages/core/src/run.ts`) | **One Node at a time** per Run, in topological order, ties by canvas y, x, id. A Node runs when every *required* input was produced; otherwise it is "not reached" and skipped. A Run with nothing left to run succeeds. |
| Run engine | `apps/gateway/src/run-engine.ts` | Owns all Run state in Postgres; serialises work; schedules Runs onto Slots; login check, then `workspace.prepare`, then Nodes; stores Outputs; fails the Run on the first failed Node. |
| Context passing | `inputsOf`, `buildAgentPrompt`, `commandEnv` | Agent Nodes get each input as a `## <name>` section of the prompt. Command Nodes get only fixed env vars (`CLAUDERON_ISSUE_NUMBER`, `TITLE`, `BASE`, `BRANCH`, and the `summary` / `test-result` inputs as files). Approve passes its input through. |
| Claude sessions | `runner.ts` (`sessionSource`, `resumableSession`, `ownUsage`), `apps/host-agent/src/claude.ts` | Fresh session per Agent Node by default; `sessionFrom` forks an earlier Node's session (`--resume --fork-session`); a Retry within 5 minutes of a small failed session resumes it; Grill rounds and "Continue" after the turn limit resume the same session. Falls back to a fresh session when the session is gone. |
| Worktree isolation | `apps/host-agent/src/workspace.ts` | One clone per Project and one git worktree and branch `clauderon/<issue>-<slug>-<run id>` per Run under `~/.clauderon`; removed when a Run Succeeds or is Cancelled, kept while Failed/Interrupted. |
| Failure, retry, resume, cancel | `packages/db/src/runs.ts`, `machine-watch.ts` | Failed/Interrupted Runs keep the Flow lock and worktree; Retry from the failed Node or an earlier one supersedes that Node and every later one in topological order, with a retry context (feedback, error, last log lines, note). Heartbeat 10 s; 30 s silence interrupts Running Runs. Cancel ends any Active Run at once and kills its process group (SIGTERM, SIGKILL after 10 s). |
| History and status | `attempt`, `output`, `log_chunk`, `audit_entry` tables; Run page | Every Attempt is kept (superseded ones flagged), with Outputs, logs (90 days), tokens and per-turn data. |

## 2. Test levels

| Level | Tooling | What it proves |
|---|---|---|
| L1 Unit | Vitest, `packages/core/test` (existing, 178 tests) | Validation rules, ordering, state machine, prompt building, result checks. |
| L2 Integration | Vitest, Postgres from `pnpm db:up`, the real Gateway and Run engine, `FakeAgent` from `@clauderon/testing` (existing gateway, db and web suites) | DB state, scheduling, Human Nodes, Retry, Cancel, heartbeat recovery. |
| L3 Flow scenarios (new) | `apps/gateway/test/flow-scenarios.test.ts` | The eight real-world Flow shapes below, built from custom Nodes, run through the real engine. A scripted Agent answers each Node by step, so context reaching each Node is asserted exactly. |
| L4 Live runner (new, manual) | A script that drives the real Agent code (`runNode`, `registerNodeHandlers`, `localSystem`), real bash, git and `claude -p` in throwaway git repositories | Real Agent Nodes change code; artifacts are verified independently (own suite, hidden acceptance tests, git history). Repeated 3 times. Also a real failing command, input files, a real kill. |
| L5 UI | Code reading of the editor, Node panel and Run page; existing web tests | Not driven in a browser in this pass (needs Google sign-in and a paired Machine); see the report's limits. |

Test data rule: every test uses its own throwaway database (`createTestDatabase`) or a throwaway git repository under the system temp folder. No production data, no real GitHub repository and no existing user Project is touched; no pull request is opened.

## 3. Test cases

### Functional

| ID | Case | Level | Expected |
|---|---|---|---|
| F1 | Create, edit, save, delete, clone a Flow; edit lock while a Run uses it; history and restore | L2 (web `m2`, `flow-history`) | Saved graph round-trips; locked Flow refuses edit/delete; every change audited. |
| F2 | Sequential execution | L3 S1 | Nodes run in dependency order; each gets the Output wired to it and nothing else. |
| F3 | Conditional branching | L3 S4 | The branch whose input was produced runs; the other is "not reached"; the Run succeeds. |
| F4 | Parallel execution | L3 S7, S8 | Within a Run: Nodes are serial (documented limit). Across Runs: up to the Machine's Slots at once. |
| F5 | Input/output mapping | L3 S1, S2, S7 | Agent prompts carry inputs by name; Command Nodes get the documented env vars; Approve passes inputs through. |
| F6 | Node configuration validation | L1 (`flow.test.ts`, `library.test.ts`), L3 (every scenario asserts `validateFlow` is clean) | Invalid graphs and definitions are refused with a message that names the Node and port. |

### Execution reliability

| ID | Case | Level | Expected |
|---|---|---|---|
| R1 | A Node fails (Agent without its required Output; Command exit ≠ 0) | L3 S2, S6; L4 mechanics | Attempt and Run fail with an actionable reason; later Nodes "not reached". |
| R2 | Retry a failed Node | L3 S2, S5, S6 | New Attempt numbers; earlier Attempts kept; retry context in the prompt; Retry past the failure refused. |
| R3 | Resume an interrupted Run | L3 S6; L2 `m3` T3-9 to T3-11 | Short drop resumes; 30 s silence interrupts; Retry continues it. |
| R4 | Cancel | L3 S5, S8; L4 kill | Ends at once, closes open requests, kills the process group, ignores a late result, frees the Slot. |
| R5 | Timeout handling | Code inspection | No wall-clock timeout exists for any Node (finding). |
| R6 | Concurrent Runs | L3 S8; L4 (3 live iterations in parallel) | Slots respected, FIFO queue, no cross-Run leakage. |
| R7 | Partial failure | L3 S2 | Successful Nodes' Outputs survive; a Retry re-runs only from the chosen Node. |

### Context management

| ID | Case | Level | Expected |
|---|---|---|---|
| C1 | Outputs reach the Nodes wired to them | L3 S1, S7 | Each prompt contains the upstream Output; unrelated Outputs are absent. |
| C2 | Context is not lost or overwritten | L3 S7 (join), FLOW-B1, FLOW-B2 | Both parents' Outputs reach a join; Approve keeps every input; Command Nodes receive their inputs. |
| C3 | Session isolation between Runs | L3 S8; L4 | Distinct session per Attempt; no other Run's values in a prompt. |
| C4 | Worktree isolation between Runs | L3 S8 (distinct branch and worktree per Run); host-agent `handlers.test.ts` | One worktree and branch per Run. |
| C5 | Session fork/resume | L3 S7; L2 `m3` (#218, ADR 0015); L4 review step | Fork sends `--resume <id> --fork-session` and gets a new session id; fallback to fresh when gone. |

### User experience

| ID | Case | Level | Expected |
|---|---|---|---|
| U1 | Flow creation is understandable | Code reading (editor, validation messages) | Problems say what is wrong and where. |
| U2 | Invalid configuration feedback | L1 | Messages name the Node/port and the fix. |
| U3 | Status accuracy | L3 (every scenario checks Run and per-Node state) | Run state matches what actually ran. |
| U4 | Actionable errors | L3 S2, S6; L4 | Failure reason says which Node and why. |
| U5 | Run history | L3 S2 (attempt numbers, superseded flags) | Attempts per Node are traceable. |

## 4. Real-world scenarios

| # | Scenario | Flow | Where |
|---|---|---|---|
| S1 | Basic sequential | Input(plan) → draft (spec) → summarise (summary) | L3 |
| S2 | Bug fixing | Ticket → fix (branch, summary) → tests (command) → open PR; plus failing tests then Retry | L3, and live in L4 (3 runs) |
| S3 | Code review | Input(pull request) → review (Agent) → Approve | L3, and the live review step in L4 |
| S4 | Conditional | Input(text) → triage (decision, optional plan) → implement (needs plan) / report (needs decision) | L3 |
| S5 | Human approval | Ticket → plan → Approve → code; Reject, Retry, Approve; Cancel while waiting | L3 |
| S6 | Deliberately failing node | Agent with an unknown Output; Machine going silent mid-Node | L3, and real failing command in L4 |
| S7 | Multiple dependent nodes | Diamond join; continued session; Command and Approve Nodes with several inputs | L3 |
| S8 | Concurrent execution | 3 Runs on 2 Slots, finishing out of order; cancel one of two | L3, and 3 live iterations in parallel in L4 |

## 5. Evaluation criteria

Each scenario is scored on Correctness, Reliability, Context, Recovery, Usability and Efficiency, and records pass/fail, duration, failed Nodes, retry count, context issues, artifact quality and tokens where available. A scenario passes only with execution evidence (a test run or a recorded live run); anything judged from code alone is marked as such.

## 6. How to run

```sh
pnpm db:up
set -a; . ./.env; set +a
pnpm --filter @clauderon/gateway exec vitest run test/flow-scenarios.test.ts   # L3
pnpm --filter @clauderon/core exec vitest run                                 # L1
pnpm test                                                                     # everything
```

The L4 live check needs Claude Code and gh logged in on the computer, and costs Claude usage under that login. Its procedure is in the report, section 4.
