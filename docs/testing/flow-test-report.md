# Flow feature: test report

Date: 2026-12-02. Branch base: `staging` at `aa2e8ed`. Plan: [flow-test-plan.md](flow-test-plan.md). Next steps: [flow-improvement-roadmap.md](flow-improvement-roadmap.md).

## 1. Overall assessment

**The Flow engine is sound, and the team can use it for supervised work once the two bugs fixed here ship. It is not production-ready for unattended Runs yet.**

- The core holds up. Validation, topological execution, the Run state machine, Human Nodes, Retry with failure context, Cancel, heartbeat recovery, the Slot queue and session forking all behaved as designed in every scenario. The existing test suites are broad (848 tests passed before any change).
- Real Agent Nodes do real work. In 3 of 3 live runs, a bug-fix Flow made a correct, committed fix with tests: the repository's own suite and 5 hidden acceptance tests passed every time. A forked review Node then reviewed that fix. A code-review Node found both planted bugs in 3 of 3 runs and edited nothing.
- Two context bugs were found and fixed, with regression tests:
  - **FLOW-B1 (High):** an Approve Node with several inputs passed only the first one through. The Nodes after it were silently skipped, and the Run still reported **Succeeded**.
  - **FLOW-B2 (Medium):** a Command Node got its `summary` and `test-result` inputs only when the inputs carried exactly those names.
- These gaps block unattended production use:
  - no Node timeout, so a hung command holds its Slot until someone cancels it;
  - "Succeeded" does not say that Nodes were skipped;
  - a Retry re-runs independent Nodes, which costs extra Claude usage;
  - an Agent Node's behaviour depends on each Member's personal Claude Code configuration;
  - "do not edit files" in a review Node is only a request in the prompt, not enforced.

## 2. What was run

| Suite | Before | After | Notes |
|---|---|---|---|
| `@clauderon/core` | 178 passed | 181 passed | +3 unit tests for `approvedOutputs` (FLOW-B1) |
| `@clauderon/gateway` | 103 passed | 118 passed | +15 scenario tests (`test/flow-scenarios.test.ts`); T3-1 updated for the new Approve request shape |
| `@clauderon/host-agent` | 131 passed | 131 passed | |
| `@clauderon/db` | 82 passed | 82 passed | |
| `@clauderon/web` | 354 passed, 2 skipped | 354 passed, 2 skipped | |
| `pnpm lint`, `pnpm typecheck`, `pnpm features:check` | | pass | The first `typecheck` run failed in `@clauderon/protocol` with no error shown. Running it again, alone and in the whole workspace, passed; it could not be reproduced. |
| Live runner (L4) | | 3 + 3 + 1 runs | Claude Code 2.1.311, model `sonnet`, real `runNode`, `localSystem`, bash, git, in temp repositories |

Every scenario below was executed. Nothing marked "pass" was judged from code alone; code-only findings are labelled **(code)**.

## 3. Scenario results

L3 times are the engine's own work with a scripted Agent (Postgres round trips included). L4 times are real wall-clock times.

| # | Scenario | Result | Duration | Failed Nodes | Retries | Context issues | Artifact quality |
|---|---|---|---|---|---|---|---|
| S1 | Basic sequential (plan → spec → summary) | **Pass** | 177 ms | none | 0 | none: each prompt holds only what is wired to it | n/a |
| S2a | Bug fix (Ticket → fix → tests → open PR) | **Pass** | 114 ms | none | 0 | none: issue, summary and test result reach the right Nodes | n/a |
| S2b | Bug fix, tests fail, then Retry from fix | **Pass** | 171 ms | tests (deliberate) | 1 | the retried prompt held the failing test's output and the note | n/a |
| S2-live | Bug fix with real Claude, ×3 in parallel | **Pass 3/3** | fix 19.9–21.5 s, tests 0.33 s, review 16.1–21.4 s | none | 0 | none | 3/3 correct: 1 commit touching `src/totals.js` and its test; own suite 7/7; hidden acceptance 5/5 |
| S3 | Code review (PR Input → review → Approve) | **Pass** | 122 ms | none | 0 | none | n/a |
| S3-live | Review a branch with 2 planted bugs, ×3 | **Pass 3/3** | 16.5–17.4 s | none | 0 | none | 3/3 found the SQL injection and the off-by-one paging, with file and line; 0 files edited |
| S4 | Conditional (optional Output decides the branch) | **Pass** | 216 ms | none | 0 | none | the unproduced branch shows "not reached" and the Run still says Succeeded (see FLOW-I2) |
| S5a | Human approval: Reject, Retry, Approve | **Pass** | 234 ms | approve (Reject) | 1 | the Reject feedback reached the re-run plan Node; `code` got plan v2 | n/a |
| S5b | Cancel while waiting for a person | **Pass** | 129 ms | none | 0 | the open request was closed | n/a |
| S6a | Agent returns an unknown Output | **Pass** | 214 ms | spec | 1 | Retry after the failure was refused (`after-failure`) | reason: "Unknown Output wrong" |
| S6b | Machine goes silent mid-Node | **Pass** | 158 ms | work (Interrupted) | 1 | none | Interrupted after 31 s; Retry succeeded |
| S6-live | Real failing command, real kill | **Pass** | kill → result in 1.1 s | n/a | n/a | n/a | `exit 3` gave "Command exited 3" with the last line; kill left no `sleep` process |
| S7a | Diamond join (two branches into one Node) | **Pass** | 177 ms | none | 0 | the join got both parents' Outputs and ran once | n/a |
| S7b | Continued session (fork) | **Pass** | 120 ms; live in S2-live | none | 0 | `--resume <fix session> --fork-session`; live, the review got a new session id 3/3 and did not move HEAD | n/a |
| S7c | Command Node with custom-named inputs | **Fail → fixed** (FLOW-B2) | 109 ms | none | 0 | `summary` and `test-result` were dropped | n/a |
| S7d | Approve Node with two inputs | **Fail → fixed** (FLOW-B1) | 181 ms | none (that was the bug) | 0 | the second input was lost, `code` was skipped, and the Run said Succeeded | n/a |
| S8a | 3 Runs on 2 Slots, finishing out of order | **Pass** | 282 ms | none | 0 | no Run's value appeared in another's prompt; 3 distinct branches and worktrees | n/a |
| S8b | Cancel one of two running Runs | **Pass** | 142 ms | none | 0 | `node.kill` was sent only for the cancelled Run; its late result was ignored; the other succeeded | n/a |

### Scores by dimension

| Dimension | Score | Evidence |
|---|---|---|
| Correctness | Good after the fixes | All 15 L3 scenarios and 7 live runs pass. B1 and B2 were real wrong results before. |
| Reliability | Good | The live results were consistent: 3/3 identical outcomes, 5 turns per fix each time. Heartbeat, resume and orphan kill are covered by L2/L3. |
| Context | Good for Agent Nodes, weak for Command Nodes | Agent prompts carry every input by name. Command Nodes see only fixed env vars (FLOW-I4). |
| Recovery | Good but manual | Retry, Interrupt and Cancel all work. Nothing retries or times out on its own (FLOW-I1). |
| Usability | Fair | Validation messages name the Node and port. Gaps: Succeeded hides skipped Nodes (FLOW-I2); Approve shows only its first input (FLOW-I7). |
| Efficiency | Fair | One Node at a time even when branches are independent; a Retry re-runs independent Nodes (FLOW-I3). |

### Tokens (as reported by Claude Code, model `sonnet`)

| Node | Input tokens (incl. cache) | of which cache read | Output tokens | Turns |
|---|---|---|---|---|
| Fix (fresh), runs 1/2/3 | 201,804 / 203,246 / 203,237 | 160,769 / 161,583 / 161,582 | 1,243 / 1,468 / 1,397 | 5 / 5 / 5 |
| Review (forked), own share after `ownUsage` | 96,005 / 97,012 / 96,960 | n/a | 1,113 / 1,846 / 2,161 | 2 / 2 / 2 |
| Code review (fresh), runs 1/2/3 | 88,736 / 133,615 / 88,754 | n/a | 1,323 / 972 / 1,418 | n/a |

No money cost is shown, by design (TRK-4). The three live bug-fix pipelines ran in parallel and finished in 45 s.

## 4. Evidence and how to reproduce

**L3 scenarios.** Run `pnpm db:up`, then `set -a; . ./.env; set +a`, then `pnpm --filter @clauderon/gateway exec vitest run test/flow-scenarios.test.ts --reporter=verbose`. Each scenario builds its Flow from custom Nodes, asserts `validateFlow` is clean, starts Runs with `startBatch`, and drives the real `RunEngine` with a scripted `FakeAgent` that answers each Node by step key. It then asserts the Run and per-Node states, stored Outputs, and the exact prompt and env each Node received.

**L4 live runner** (a script kept outside the repo; the procedure is short enough to redo):
1. Create a temp git repository with `src/totals.js`, which has two bugs: quantity is ignored, and the percent is treated as a fraction. Add `test/totals.test.js`, which does not cover the bugs, and check out a branch.
2. Call `runNode` from `apps/host-agent/src/nodes.ts` with `localSystem` and the payloads the Gateway sends:
   - Fix: `buildAgentPrompt` with the issue as input, Outputs `branch` and `summary`, `CLAUDERON_EXPECT_COMMIT=1`, `maxTurns` 40.
   - Run tests: the command `npm test`.
   - Review: `buildForkPrompt` with `resumeSessionId` set to the fix session and `forkSession: true`.
3. Check each result with `checkAgentResult`, as the Gateway does.
4. Verify the work yourself, not from the agent's claims:
   - `git rev-list --count`, the changed files and a clean working tree;
   - the repository's own suite;
   - a hidden acceptance test added only after the run: quantity defaults, 0/100 percent, `RangeError` out of range.
5. Code review: a fresh Agent Node on a branch whose commit plants string-built SQL and 1-based paging that skips the first page. Check that the review names both bugs and that `git status` stays clean.
6. Mechanics, with no AI:
   - `exit 3`;
   - `$CLAUDERON_SUMMARY_FILE` and `$CLAUDERON_TEST_RESULT_FILE`: written inside `.git` and never tracked;
   - `CLAUDERON_EXPECT_COMMIT` with no commit, which gives "no commit on the branch";
   - `registerNodeHandlers` running `sleep 60`, then `node.kill` after 1 s.

## 5. Bugs found

### FLOW-B1: An Approve Node with several inputs drops all but the first; the Run reports Succeeded (High, fixed)

- **Root cause:** `RunEngine.advance` stored only `inputs[0]` in the Approve request. `respondToHuman` (`packages/db/src/human.ts`) wrote one Output from it. The Nodes after it lacked their other required inputs, so `nextNode` treated them as "not reached". With nothing left to run, the Run moved to `succeeded`.
- **Repro (before the fix):** library Approve Node with inputs `plan` and `spec` and Outputs `plan` and `spec`. Flow: Ticket → Agent(plan, spec) → Approve → Agent(code, needs plan and spec). Approve the request. Result: Run `succeeded`, `code` "not reached", and the Approve Attempt has only the `plan` Output. Test: `regression FLOW-B1` in `flow-scenarios.test.ts`.
- **Fix:**
  - The engine stores every input (`questions.inputs`) and keeps `input` as the first one, so the pages and an older web app keep working.
  - The new `approvedOutputs` in `packages/core/src/human.ts` passes each input through to the Output of its type, preferring the one with the same name.
  - A request stored by an older Gateway (no `inputs`) behaves exactly as before.
  - Unit tests are in `packages/core/test/human.test.ts`.
- **Why it slipped:** the editor's Test run (`simulate.ts`) makes up every Output for every Node, so it could never show this.

### FLOW-B2: A Command Node gets `summary` and `test-result` only when the inputs carry exactly those names (Medium, fixed)

- **Root cause:** `RunEngine.commandEnv` matched inputs by **name** (`name === "summary"`). Members name a custom Node's inputs freely, for example `notes` of type `summary`.
- **Repro:** a Command Node with inputs `notes: summary` and `checks: test-result`, wired from an Agent. Before the fix, its env had neither `CLAUDERON_SUMMARY` nor `CLAUDERON_TEST_RESULT`, and the Run still succeeded. Test: `regression FLOW-B2`.
- **Fix:** match by the input's **type**. The seeded Nodes name these inputs after their type, so they behave the same.

## 6. Reliability and usability issues (not fixed here)

| ID | Severity | Issue | Evidence | Recommendation |
|---|---|---|---|---|
| FLOW-I1 | High | **No wall-clock timeout for any Node.** A hung command (a watch-mode test runner, a server, a prompt waiting for input) runs until a person cancels it, and holds its Slot all that time. Agent Nodes are bounded only by turns. | **(code)** no timeout in `apps/host-agent/src/nodes.ts`, `local-system.ts` or `run-engine.ts`. | A per-Node timeout (library field, sensible default such as 30 min for Command and 60 min for Agent), enforced by the Agent with the existing `terminate`, failing the Attempt with "Timed out after N min". |
| FLOW-I2 | Medium | **"Succeeded" hides skipped Nodes.** When an optional Output is missing, everything after it is "not reached" and the Run is green. That includes "Open a pull request", whose `pull-request` Output is optional. | S4: the Run succeeded with `implement` not reached. | Show "Succeeded, N Nodes skipped" on the Run and in the list, and name the missing Output that caused it. |
| FLOW-I3 | Medium | **Retry re-runs independent Nodes.** `nodesFrom` supersedes the chosen Node and *every later Node in topological order*, not just its descendants. A Retry of one branch re-runs a sibling branch's Agent Nodes. | **(code)** `packages/db/src/runs.ts` `nodesFrom`. For the S7a diamond, retrying `spec` also re-runs `context`. | Supersede only the chosen Node's descendants (keep the "cannot retry past the failure" rule). |
| FLOW-I4 | Medium | **Command Nodes see few inputs.** Only `summary` and `test-result` (as files), plus the issue number, title, base and branch. `plan`, `spec`, `review`, `text`, `decision`, `context`, `pull-request` and the issue body never reach a script. | **(code)** `commandEnv`. | Write every input to `$CLAUDERON_INPUT_<NAME>_FILE` (JSON or text) in the git dir, as the two existing files are. |
| FLOW-I5 | Medium | **Agent Nodes inherit the Member's personal Claude Code configuration.** That includes `~/.claude/CLAUDE.md`, user settings, hooks and MCP servers, so the same Flow behaves differently per Member. | Live S2: run 3 of 3 committed with a `Co-Authored-By` trailer and runs 1–2 did not. The forked review flagged the trailer as breaking the user's personal global rules. | Decide and document. Either run with project-only settings (Claude Code's setting-source options), or show on the Run which personal config applied. |
| FLOW-I6 | Medium | **Review Nodes are not read-only.** Every Agent Node runs with `--dangerously-skip-permissions`; "Do not edit files" is only a prompt instruction. | Live: 6/6 review runs complied, but nothing enforces it. **(code)** `CLAUDE_ARGS` in `apps/host-agent/src/claude.ts`. | A per-Node "read-only" switch that passes a restricted tool list (no Edit/Write, git commands limited), and fails the Node if HEAD or the tree changed. |
| FLOW-I7 | Low | **The Approve page shows only the first input.** After FLOW-B1 every input passes through, but `apps/web/src/server/runs.ts` shows `questions.input` only. | **(code)** | Show every `questions.inputs` entry. |
| FLOW-I8 | Low | **Approve can relabel a value's type.** A single input whose type no Output has is written to the first Output whatever its type, for example a plan stored as `pull-request`. This is kept for compatibility. | **(code)**, unit test "keeps a lone input going to the first Output". | Refuse, in `checkNodeDefinition`, an Approve Node whose Outputs are not types of its inputs. |
| FLOW-I9 | Low | **Restart edge cases in Retry and Grill resume.** `retryResumed` and `resumedRounds` live in Gateway memory. After a Gateway restart, a retried Attempt whose old session is gone fails instead of starting fresh. | **(code)** `run-engine.ts`. | Record the resume on the Attempt, as `sessionSourceAttemptId` already is for forks. |
| FLOW-I10 | Low | **Prompt files stay in the worktree's git dir.** `.git/clauderon-prompt-<attempt>.md` is never deleted; it goes only with the worktree, which a Failed Run keeps. | Live: 2 files left per run. | Delete it after Claude exits. |
| FLOW-I11 | Low | **Host-agent tests rewrite committed files.** They write machine-specific paths into the committed `apps/host-agent/.tmp-service-home/*` files, leaving a dirty tree after `pnpm test`. | Seen in this pass; restored by hand. | Untrack the folder and write to a temp dir. |

## 7. Missing capabilities

- **Parallel Nodes within a Run.** The engine runs one Node at a time (RUN-2), even for independent branches. S7a ran `spec` and then `context`. In a real Flow two Agent Nodes would double the wall time.
- **Explicit conditional routing.** Branching works only on whether an optional Output was produced. There is no "if decision = X then …" on a value, and the `decision` type is just text.
- **Loops**, such as "fix until the tests pass". Cycles are forbidden (ADR 0002), so this needs a person's Retry each time. A bounded "retry this sub-path up to N times on failure" would cover the common case without cycles.
- **Timeouts and automatic retry policies** (see FLOW-I1).
- **Read-only Agent Nodes** (see FLOW-I6).
- **Generic Command Node inputs** (see FLOW-I4).
- **Status for skipped work** (see FLOW-I2).

## 8. Limits of this pass (not verified)

- The UI was not driven in a browser: it needs Google sign-in and a paired Machine. Flow creation and editing were judged from the editor code and the existing web tests (`m2`, `flow-history`, `flow-editor-model`).
- No full-stack live Run (web → Gateway → paired Agent → GitHub). `workspace.prepare` (clone and worktree from GitHub) and `clauderon-open-pr` were not run live; their existing tests cover them (`handlers.test.ts`, `open-pr.test.ts`). The live runner exercised the Agent's Node execution and the Gateway's result checks, not the network link.
- No live Grill Node. Grill rounds are covered by L2 tests with a scripted Agent.
- The AI scenarios used one small repository, one model (`sonnet`) and 3 repetitions each. Results on larger codebases will vary more.

## 9. Recommended improvements, by impact

1. Ship FLOW-B1 and FLOW-B2 (this change).
2. Node timeouts (FLOW-I1).
3. Show skipped Nodes on "Succeeded" (FLOW-I2).
4. Retry only descendants (FLOW-I3).
5. A decision on personal Claude configuration in Runs (FLOW-I5), and read-only review Nodes (FLOW-I6).
6. Generic Command Node inputs (FLOW-I4) and the Approve page showing every input (FLOW-I7).
7. Parallel independent Nodes, and bounded retry loops.

Details, effort and order are in [flow-improvement-roadmap.md](flow-improvement-roadmap.md).
