# Flow feature: improvement roadmap

From the findings in [flow-test-report.md](flow-test-report.md). Items are ordered by impact on real developers, then effort. IDs match the report. Effort: S is under a day, M is a few days, L is a week or more.

## Readiness at a glance

| Use | Ready? | Blockers |
|---|---|---|
| Supervised team use: a person watches Runs, approves and retries | **Yes**, with FLOW-B1 and FLOW-B2 fixed | none |
| Unattended Runs (Batches overnight, many Tickets) | **Not yet** | P0 below |
| Complex Flows (parallel branches, value-based routing, fix loops) | **No** | P2 below |

## P0: before unattended production use

| # | Item | Why | How | Effort | Touches |
|---|---|---|---|---|---|
| 1 | Ship **FLOW-B1** (Approve passes every input) and **FLOW-B2** (Command inputs by type) | A Run reported Succeeded while a Node was skipped; a script lost its inputs. | Done in this change, with regression tests. | done | `run-engine.ts`, `core/human.ts`, `db/human.ts` |
| 2 | **Node timeouts** (FLOW-I1) | A hung command holds a Slot forever, and the queue behind it stalls. | Add an optional `timeoutMinutes` to library Nodes (defaults: Command 30, Agent/Grill 60) and to the snapshot. Send it in `node.run` as an optional field, so an older Agent ignores it. The Agent calls `terminate` when it expires and reports "Timed out after N min". A Retry works as for any failure. | M | `library.ts`, `snapshot.ts`, protocol `node.run`, `host-agent/nodes.ts`, Node panel, a migration |
| 3 | **Show skipped Nodes** (FLOW-I2) | A green Run whose "Open a pull request" never ran looks like success. | Derive "skipped" from `nextNode` at the end (Nodes without an Attempt), and show "Succeeded, N skipped" with the missing Output that caused it on the Run page, Runs list and notification. Consider a per-Node "must run" flag that fails the Run instead. | S–M | `core/run.ts`, Run page, Runs list, `notices.ts` |

## P1: make it trustworthy and cheaper

| # | Item | Why | How | Effort |
|---|---|---|---|---|
| 4 | **Retry only descendants** (FLOW-I3) | It re-runs independent Agent Nodes, which costs Claude usage and throws away good work. | `nodesFrom` returns the chosen Node and its descendants (reverse `ancestorsOf`); `retryableNodes` is unchanged. Test it with the S7a diamond. | S |
| 5 | **Decide on personal Claude configuration in Runs** (FLOW-I5) | The same Flow behaves differently per Member; seen live (a commit trailer in 1 of 3 runs). | Option A: run Agent Nodes with project-only settings. Option B: keep personal settings but show them on the Machine page and Run. Record the choice as an ADR. | S (decision) + S–M |
| 6 | **Read-only Agent Nodes** (FLOW-I6) | Review and plan Nodes should not be able to change the branch. | A library flag that passes Claude Code a restricted tool set. The Agent fails the Node if HEAD moved or the tree is dirty afterwards, the mirror of the `CLAUDERON_EXPECT_COMMIT` check. | M |
| 7 | **Generic Command Node inputs** (FLOW-I4) | Scripts cannot use a plan, review, decision or the issue body. | For every input, write `$CLAUDERON_INPUT_<NAME>_FILE` in the git dir, as `FILE_ENV` already does. Keep the existing variables. | S |
| 8 | **The Approve page shows every input** (FLOW-I7) | After B1 the reviewer approves values they cannot see. | Render `questions.inputs`, falling back to `input`. | S |
| 9 | **Validate Approve Nodes** (FLOW-I8) | A lone input can be relabelled as another Output type. | `checkNodeDefinition`: each Approve Output must be the type of one of its inputs. | S |

## P2: capabilities for larger Flows

| # | Item | Why | Notes | Effort |
|---|---|---|---|---|
| 10 | **Parallel independent Nodes within a Run** | Independent Agent branches double the wall time today. | Start every reachable Node whose inputs exist, up to a per-Run limit, in the same worktree only for read-only Nodes; writing Nodes stay serial or get their own worktree. This needs an ADR, because it changes RUN-2. | L |
| 11 | **Bounded retry of a sub-path** ("fix until tests pass", N times) | It is the most common real loop, and today each pass needs a person. | Keep the DAG (ADR 0002). Add a per-edge or per-Node policy: on failure of Node X, retry from Node Y with X's failure context, at most N times, each pass a normal Attempt. | M–L |
| 12 | **Value-based routing** | `decision` is only text today; branching works only on whether an Output exists. | A `decision` Output with declared choices, and edges or Nodes enabled per choice; validation that every choice leads somewhere. | L |
| 13 | **A Test run that reflects real pass-through** | The editor's simulation makes up every Output, so it hid FLOW-B1. | Simulate Approve as pass-through and Commands from their inputs, so a skip shows up in Test run. | S |

## P3: hygiene

| # | Item | Effort |
|---|---|---|
| 14 | Record retry-resume and Grill-resume state on the Attempt, not in Gateway memory (FLOW-I9). | S |
| 15 | Delete `.git/clauderon-prompt-<attempt>.md` after Claude exits (FLOW-I10). | S |
| 16 | Stop host-agent tests rewriting the committed `apps/host-agent/.tmp-service-home/*` files (FLOW-I11). | S |
| 17 | Keep `apps/gateway/test/flow-scenarios.test.ts` as the place for new Flow-shape regressions. Promote the live runner to an opt-in script, for example `pnpm --filter @clauderon/host-agent flow:live`, so model or Claude Code upgrades can be re-checked. | S |

## Suggested order

1. Weeks 1–2: items 1–4 and 8 (bugs, timeouts, skipped status, descendant retry, Approve page).
2. Week 3: items 5–7 and 9 (configuration decision, read-only Nodes, Command inputs, Approve validation).
3. Later: items 10–13 behind ADRs, once real usage shows which Flow shapes the team needs most.
