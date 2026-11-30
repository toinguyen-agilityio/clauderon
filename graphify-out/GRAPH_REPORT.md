# Graph Report - clauderon  (2026-11-30)

## Corpus Check
- 494 files · ~442,907 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .css 3, .example 2)

## Summary
- 3950 nodes · 10168 edges · 175 communities (157 shown, 18 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 296 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f90d393a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- gateway/test/m3.test.ts
- src/access.ts
- RunEngine
- run-engine.ts
- src/runs.ts
- gateway.ts
- Changelog
- host-agent/src/main.ts
- web/package.json
- flow-canvas.tsx
- server/runs.ts
- (app)/layout.tsx
- library-view.ts
- FakeClock
- machines/[id]/page.tsx
- check
- createGateway
- claude.ts
- host-agent/package.json
- server/github-access.ts
- pairings.ts
- service.ts
- fakes.ts
- package.json
- flow-drafts.ts
- pair.ts
- FakeGitHub
- flow-draft.ts
- agent-dist.ts
- build-flow.tsx
- db/package.json
- flow.ts
- tickets.ts
- server/library.ts
- gateway/package.json
- tour-provider.tsx
- projects/page.tsx
- services
- live-hub.ts
- Clauderon — Requirements v1 (final)
- M1 — Walking skeleton
- machines/actions.ts
- Agent
- flows/page.tsx
- Web app endpoints
- flow-editor.tsx
- run-flow-diagram.tsx
- db/src/schema.ts
- devDependencies
- README.md
- deps
- flow-editor.tsx
- features/package.json
- src/flows.ts
- testing/package.json
- build.ts
- deploy.sh
- Architecture overview
- compilerOptions
- Database schema and migration guide
- steps
- flows-list.tsx
- core/src/index.ts
- listProjects
- Deploying Clauderon
- react
- server/runs.ts
- mask
- environment
- postgres
- web/test/m3.test.ts
- protocol/package.json
- tasks
- ref_node_path
- build-report.mjs
- m1.test.ts
- compose.yml
- runner.ts
- core/package.json
- agent.ts
- start.ts
- postgres
- members/actions.ts
- M4 — Refinement and release
- Deployment guide
- web
- gateway
- backup.sh
- migrate
- healthcheck
- build
- Installation guide
- runner.ts
- Clauderon
- Troubleshooting guide
- server.test.ts
- server/runtime.ts
- server/machines.ts
- after-pr-merge.mjs
- pnpm-workspace.yaml
- { GET, POST }
- server/projects.ts
- ListSkeleton
- src/library.ts
- workspace.ts
- The whole app is self-hosted on the Pod Host and reached over Tailscale
- gateway/test/m3.test.ts
- databases
- M3 — People in the loop
- Remove Dry-run; keep the editor's Test run
- 3. Day by day
- pull_request_template.md
- cloudflared
- Clauderon at a glance
- normalizeEmail
- core/src/index.ts
- Clauderon
- state-pill.tsx
- DESIGN.md
- M0 — Foundations
- report.js
- scripts
- Environment variables
- Issue tracker: GitHub
- Language
- disk.ts
- 0010-the-github-token-is-set-on-the-projects-page.md
- Log a bug
- The Agent ships as one bundle with its own Node, and checks its Machine
- Domain Docs
- ticket-status-after-merge.md
- Pods push and open pull requests with their own git/gh login
- Flows are typed DAGs without cycles, run one Node at a time
- Pods are per-Member Docker containers on one Pod Host, driven by a Host Agent
- The web app runs on Vercel, with an always-on Gateway for long-lived connections
- gateway/src/machines.ts
- AGENTS.md
- Clauderon docs
- org-admin.ts
- human-form.tsx
- start-flow.tsx
- flow-file.ts
- host-agent/src/nodes.ts
- result
- core/src/flow-history.ts
- FlowDrafts
- messages.ts
- audit/page.tsx
- db/src/index.ts
- server/orgs.ts
- server/github.ts
- run-attachment.ts
- gateway.ts
- node-file.ts
- viewRun
- runs/page.tsx
- markdown-text.tsx
- doctor-card.tsx
- Flow Drafts run Claude Code on the Member's Machine, outside any Run
- Member
- flows-changed.test.ts
- Contributing
- The web app runs on Vercel, with an always-on Gateway for long-lived connections
- The whole app is self-hosted on the Pod Host and reached over Tailscale
- react-dom
- remark-gfm
- Spike M0-02: Claude Code headless in the Pod image
- limits.ts
- agent-install.ts
- Organizations are the tenant boundary
- Run attachments reach the Machine through the Gateway, stored encrypted until delivered
- triage-labels.md

## God Nodes (most connected - your core abstractions)
1. `deps()` - 119 edges
2. `requireOrg` - 91 edges
3. `vitest` - 88 edges
4. `Link()` - 64 edges
5. `react` - 64 edges
6. `Db` - 56 edges
7. `RunEngine` - 45 edges
8. `Icon` - 45 edges
9. `revalidateOrg()` - 43 edges
10. `next` - 38 edges

## Surprising Connections (you probably didn't know these)
- ``POST /api/flows/{id}/start`` --references--> `startFromForm()`  [INFERRED]
  docs/api.md → apps/web/src/server/start.ts
- `Architecture` --references--> `System`  [INFERRED]
  CLAUDE.md → apps/host-agent/src/system.ts
- `Naming` --references--> `Member`  [INFERRED]
  docs/specs/README.md → packages/db/src/access.ts
- `9. Seeds (FLW-8)` --references--> `validateFlow()`  [INFERRED]
  docs/specs/m0-foundations.md → packages/core/src/flow.ts
- ``/browser?ticket=<ticket>` (browser ⇄ Gateway)` --references--> `attemptId()`  [INFERRED]
  docs/api.md → apps/gateway/test/log-retention.test.ts

## Import Cycles
- 2-file cycle: `packages/db/src/flow-history.ts -> packages/db/src/flows.ts -> packages/db/src/flow-history.ts`

## Communities (175 total, 18 thin omitted)

### Community 0 - "gateway/test/m3.test.ts"
Cohesion: 0.09
Nodes (29): inspectorOf(), withCalls(), base, attemptTokens(), BYTES_PER_TOKEN, Call, EDITING_TOOLS, EXPLORING_CALLS (+21 more)

### Community 1 - "src/access.ts"
Cohesion: 0.12
Nodes (30): sessionFor(), checkGoogleSignIn(), clauderonAdapter(), orNull(), toUser(), member(), operators, signInWithCookie() (+22 more)

### Community 2 - "RunEngine"
Cohesion: 0.13
Nodes (4): createGateway(), RunEngine, branchName(), SnapshotNode

### Community 3 - "run-engine.ts"
Cohesion: 0.05
Nodes (7): MachineBack, RunContext, RunEngineOptions, Sender, ADR-0006, ADR-0011, ATTACHMENTS_MIN_AGENT

### Community 4 - "src/runs.ts"
Cohesion: 0.06
Nodes (30): Task 6: Scope Batches, Runs, human requests and the audit log by Org, SealedAttachment, countOpenHumanRequests(), deleteMachine(), activeRun(), Attempt, AttemptEnd, attemptsOfRun() (+22 more)

### Community 5 - "gateway.ts"
Cohesion: 0.27
Nodes (4): HEARTBEAT_TIMEOUT_MS, MachineWatch, MachineWatchOptions, runningRuns()

### Community 6 - "Changelog"
Cohesion: 0.05
Nodes (42): [0.10.0] - 2026-11-26, [0.11.0] - 2026-11-26, [0.12.0] - 2026-11-27, [0.1.0] - 2026-11-20, [0.2.0] - 2026-11-20, [0.3.0] - 2026-11-23, [0.4.0] - 2026-11-24, [0.5.0] - 2026-11-24 (+34 more)

### Community 7 - "host-agent/src/main.ts"
Cohesion: 0.08
Nodes (43): MachineFacts, MachineUsageReader, findBash(), localSystem(), checkLogins(), agentBinDir(), ask(), [command = "run", ...args] (+35 more)

### Community 8 - "web/package.json"
Cohesion: 0.10
Nodes (21): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, driver.js@^1.14.0, next@^16.4.6, next-auth@5.0.0-beta.32, react@^19.3.1 (+13 more)

### Community 9 - "flow-canvas.tsx"
Cohesion: 0.12
Nodes (35): boundsOf(), centerOn(), clampZoom(), edgePath(), FAR_ZOOM, fitBounds(), GRID, MAX_ZOOM (+27 more)

### Community 10 - "server/runs.ts"
Cohesion: 0.10
Nodes (20): env, if, runs-on, steps, GH_TOKEN, PR, PR_BODY, REPO (+12 more)

### Community 11 - "(app)/layout.tsx"
Cohesion: 0.05
Nodes (63): AccessDeniedPage(), dynamic, AppLayout(), dynamic, InvitePage(), ADR-0013, acceptAction(), createOrgAction() (+55 more)

### Community 12 - "library-view.ts"
Cohesion: 0.09
Nodes (43): kindIcon(), NODE_DRAG_TYPE, NodeLibrary(), Signature(), SignaturePort, ImportNodes(), LibraryList(), NodeCard() (+35 more)

### Community 13 - "FakeClock"
Cohesion: 0.16
Nodes (6): answerWith(), Clock, Payload, FakeAgent, HelloOverrides, Responder

### Community 14 - "machines/[id]/page.tsx"
Cohesion: 0.15
Nodes (31): AutoRefresh(), CmdBox(), dynamic, FactRow(), loginChip(), MachinePage(), ADR-0007, UpdateAgent() (+23 more)

### Community 15 - "check"
Cohesion: 0.08
Nodes (25): env, runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL (+17 more)

### Community 16 - "createGateway"
Cohesion: 0.12
Nodes (12): Handler, HeartbeatListener, HelloListener, Link, MachineLinks, MachineLinksOptions, ADR-0006, markAllMachinesDisconnected() (+4 more)

### Community 17 - "claude.ts"
Cohesion: 0.08
Nodes (24): byteSize(), CLAUDE_ARGS, CLAUDE_ENV, claudeCommand(), ClaudeEvent, ClaudeOptions, Content, draftClaudeCommand() (+16 more)

### Community 18 - "host-agent/package.json"
Cohesion: 0.08
Nodes (30): dependencies, @clauderon/core@workspace:*, @clauderon/protocol@workspace:*, dockerode@^5.0.1, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, esbuild@0.28.2 (+22 more)

### Community 19 - "server/github-access.ts"
Cohesion: 0.16
Nodes (10): GitHubAccessDeps, GitHubAccessView, SaveTokenResult, ADR-0010, ADR-0013, forgetSyncAttempts(), key(), seal() (+2 more)

### Community 20 - "pairings.ts"
Cohesion: 0.10
Nodes (24): handlePairing(), json(), PairingHttpOptions, readBody(), ADR-0006, ADR-0007, PAIRING_ALPHABET, PAIRING_CODE_LENGTH (+16 more)

### Community 21 - "service.ts"
Cohesion: 0.16
Nodes (25): Exec, installService(), launchdPath(), launchdPlist(), logFile(), SERVICE_LABEL, serviceArgs(), serviceInstalled() (+17 more)

### Community 22 - "fakes.ts"
Cohesion: 0.06
Nodes (16): TOKEN_GUIDANCE, NodeHandles, EXEC_ARGS, ExecOptions, OutputListener, Signal, DIR, ExecCall (+8 more)

### Community 23 - "package.json"
Cohesion: 0.07
Nodes (31): devDependencies, eslint@^10.15.0, tsx@^4.23.15, turbo@^2.11.11, @types/node@^26.6.6, typescript@~6.0.3, typescript-eslint@^8.72.2, vitest@^5.1.0 (+23 more)

### Community 24 - "flow-drafts.ts"
Cohesion: 0.16
Nodes (22): currentPermission(), NotificationsProvider(), NotificationsToggle(), NotifySetting, Setting, storage(), Toast, ADR-0013 (+14 more)

### Community 25 - "pair.ts"
Cohesion: 0.09
Nodes (25): attachmentDownloader(), checkGateway(), GatewayCheck, skew(), ADR-0007, ADR-0011, httpBase(), pair() (+17 more)

### Community 26 - "FakeGitHub"
Cohesion: 0.14
Nodes (8): GitHubReader, Issue, OpenPullRequest, PullRequest, Repository, FakeGitHub, FakePullRequest, RepoData

### Community 27 - "flow-draft.ts"
Cohesion: 0.14
Nodes (18): describeLibrary(), DraftLibraryNode, FLOW_DRAFT_MAX_DESCRIPTION, FLOW_DRAFT_MIN_AGENT, FLOW_DRAFT_TIMEOUT_MS, flowDraftPrompt(), FlowDraftRead, flowDraftRepairPrompt() (+10 more)

### Community 28 - "agent-dist.ts"
Cohesion: 0.13
Nodes (14): latestAgent(), sha256(), ADR-0007, updateAgent(), UpdateOptions, UpdateResult, AgentCheck, AgentManifest (+6 more)

### Community 29 - "build-flow.tsx"
Cohesion: 0.14
Nodes (16): BuildAvailability, Composer(), Draft, DraftPreview(), EXAMPLES, Phase, ADR-0008, DraftEdge (+8 more)

### Community 30 - "db/package.json"
Cohesion: 0.09
Nodes (25): dependencies, @clauderon/core@workspace:*, drizzle-orm@^0.45.4, pg@^8.23.1, devDependencies, drizzle-kit@^0.31.11, @types/pg@^8.23.1, exports (+17 more)

### Community 31 - "flow.ts"
Cohesion: 0.05
Nodes (58): 10. Acceptance tests, 4.1 Start dialog (RUN-1, TIC-9), 4.2 Run engine (RUN-2, RUN-3, RUN-16), 4.3 Agent Nodes (RUN-10, POD-12), 4.4 Command Nodes (RUN-10), 4.5 `Open a pull request` (RUN-11, POD-11, TIC-8), 4.6 Masking and logs (NFR-1, NFR-5), 4. Starting Runs (+50 more)

### Community 32 - "tickets.ts"
Cohesion: 0.10
Nodes (19): Paging, Sort, asPrState(), pickProject(), TICKET_SORTS, TicketFilters, ticketSortKeys, TicketView (+11 more)

### Community 33 - "server/library.ts"
Cohesion: 0.10
Nodes (12): CloneNodeOutcome, Definition, deleteMyNode(), ExportNodesResult, importMyNodes(), ImportNodesResult, LibraryInput, NodeOutcome (+4 more)

### Community 34 - "gateway/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, @types/ws@^8.18.2 (+16 more)

### Community 35 - "tour-provider.tsx"
Cohesion: 0.07
Nodes (36): COPY, detectLang(), fill(), stepText(), Table, buildSteps(), FIX, has() (+28 more)

### Community 36 - "projects/page.tsx"
Cohesion: 0.13
Nodes (30): ENABLE_ERRORS, enableAction(), EnableState, loadBranches(), loadRepositories(), removeProjectAction(), removeTokenAction(), saveTokenAction() (+22 more)

### Community 37 - "services"
Cohesion: 0.09
Nodes (23): envVarGroups, envVars, name, fromDatabase, fromGroup, generateValue, key, sync (+15 more)

### Community 38 - "live-hub.ts"
Cohesion: 0.07
Nodes (33): BrowserHubOptions, ADR-0008, Draft, FlowDraftsOptions, Job, Purpose, sendEvent(), ADR-0008 (+25 more)

### Community 39 - "Clauderon — Requirements v1 (final)"
Cohesion: 0.07
Nodes (30): 10. Glossary, 11. Related documents, 12. Next steps, 1. Overview, 2. Goals and success measures, 3. Scope, 4.1 Members and Projects, 4.2 Pods (+22 more)

### Community 40 - "M1 — Walking skeleton"
Cohesion: 0.12
Nodes (17): 1. Scope, 2.1 Create my Pod (POD-2), 2.2 Start and Stop (POD-6, part), 2.3 Pods page (POD-4), 2.4 Login checks (POD-5), 2.5 Web terminal (POD-9), 2. Pods, 3.1 Enable a Project (PRJ-1, PRJ-2) (+9 more)

### Community 41 - "machines/actions.ts"
Cohesion: 0.12
Nodes (28): AllowlistPage(), approvePairingAction(), checkLoginsAction(), lookUpPairingAction(), MachineFormState, PairFormState, removeMachineAction(), setSettingsAction() (+20 more)

### Community 42 - "Agent"
Cohesion: 0.17
Nodes (5): Agent, controlMessage(), parseEnvelope(), serialize(), isMessageType()

### Community 43 - "flows/page.tsx"
Cohesion: 0.17
Nodes (12): BuildFlow(), FlowsTabs(), ImportFlow(), dynamic, LibraryPage(), NewFlow(), dynamic, FlowsPage() (+4 more)

### Community 44 - "Web app endpoints"
Cohesion: 0.10
Nodes (20): `/agent` (Agent ⇄ Gateway), Agent distribution (public, no secrets), API documentation, Authentication at a glance, `/browser?ticket=<ticket>` (browser ⇄ Gateway), Error handling conventions, Gateway endpoints, `GET /agent/attachments/{id}` (+12 more)

### Community 45 - "flow-editor.tsx"
Cohesion: 0.08
Nodes (42): intersects(), snap(), isTyping(), DEFAULT_NODE, Doc, FlowEditor(), GraphEdge, isMac() (+34 more)

### Community 46 - "run-flow-diagram.tsx"
Cohesion: 0.20
Nodes (13): CanvasEdge, CanvasNode, currentNodeId(), DiagramEdgeState, diagramEdgeStates(), diagramPositions(), DiagramState, diagramState() (+5 more)

### Community 47 - "db/src/schema.ts"
Cohesion: 0.03
Nodes (60): ADR-0007, FlowSnapshot, AskHumanInput, AUDIT_ACTION, HumanRequest, openCondition, RespondResult, DeleteMachineResult (+52 more)

### Community 48 - "devDependencies"
Cohesion: 0.15
Nodes (17): devDependencies, @clauderon/testing@workspace:*, jsdom@^31.0.1, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/react@^19.3.0, @types/react-dom@^19.3.0, @clauderon/testing (+9 more)

### Community 50 - "deps"
Cohesion: 0.08
Nodes (56): needsYouAction(), tourFactsAction(), createFlowAction(), exportFlowAction(), flowActionAction(), FlowFormState, importFlowAction(), loadFlowStartAction() (+48 more)

### Community 51 - "flow-editor.tsx"
Cohesion: 0.14
Nodes (17): CanvasHandle(), HandleType, FIcon, stroke, acceptsWire(), KIND_LABEL, NodeAction, NodeRunState (+9 more)

### Community 52 - "features/package.json"
Cohesion: 0.14
Nodes (14): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, build:file (+6 more)

### Community 53 - "src/flows.ts"
Cohesion: 0.05
Nodes (91): copyName(), cleanGraph(), compareSnapshots(), createMyFlow(), Definition, DeleteFlowOutcome, executionOrder(), FlowHistoryView (+83 more)

### Community 54 - "testing/package.json"
Cohesion: 0.13
Nodes (18): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, drizzle-orm@^0.45.4, exports, @clauderon/core, @clauderon/db (+10 more)

### Community 55 - "build.ts"
Cohesion: 0.08
Nodes (33): buildId, bundle, dist, manifest, ADR-0007, root, versionMatch, config (+25 more)

### Community 56 - "deploy.sh"
Cohesion: 0.29
Nodes (16): compose(), die(), down(), env_get(), env_set(), init_env(), preflight(), say() (+8 more)

### Community 57 - "Architecture overview"
Cohesion: 0.15
Nodes (13): A Run, Agent updates, Architecture overview, Attachments, Components, Folder structure, Important data flows, Integrations (+5 more)

### Community 58 - "compilerOptions"
Cohesion: 0.04
Nodes (40): extends, include, extends, include, compilerOptions, allowJs, incremental, jsx (+32 more)

### Community 59 - "Database schema and migration guide"
Cohesion: 0.15
Nodes (13): Access, Backup and rollback, Database schema and migration guide, Entity relationships, Flows, Machines, Migration workflow, Projects and Tickets (+5 more)

### Community 60 - "steps"
Cohesion: 0.10
Nodes (19): runs-on, steps, strategy, jobs, agent, os, name, on (+11 more)

### Community 61 - "flows-list.tsx"
Cohesion: 0.21
Nodes (16): FlowRowActions(), EMPTY, FlowCard(), FlowsList(), SCOPES, Steps(), deleteRunsNote(), filterFlows() (+8 more)

### Community 62 - "core/src/index.ts"
Cohesion: 0.08
Nodes (19): LOG_RETENTION_DAYS, LogRetention, LogRetentionOptions, databaseUrl, { db }, gateway, port, sessionSecret (+11 more)

### Community 63 - "listProjects"
Cohesion: 0.22
Nodes (21): FlowBuildAvailability, flowBuildAvailability(), canRemoveMachine(), view(), viewMachine(), viewMachines(), viewPullRequests(), viewRuns() (+13 more)

### Community 64 - "Deploying Clauderon"
Cohesion: 0.14
Nodes (14): 1. Prepare the machine (once), 2. Outside accounts (once), 3. Configure, 4. Start the stack, 5. Publish with a Cloudflare Tunnel, 6. Members pair their Machines, 7. Backups, Deploying Clauderon (+6 more)

### Community 65 - "react"
Cohesion: 0.12
Nodes (20): CancelFormState, Summary, jetbrains, metadata, roboto, ConfirmProps, closeOnBackdrop, Icon (+12 more)

### Community 66 - "server/runs.ts"
Cohesion: 0.09
Nodes (26): CancelOutcome, InspectedAttempt, isUuid(), NeedsYouItem, NOTIFY_OF_DECISION, parseRunFilters(), PULL_REQUEST_SORTS, PullRequestQuery (+18 more)

### Community 67 - "mask"
Cohesion: 0.21
Nodes (13): resolveInput(), StartFromInput, startFromInput(), startFromPullRequests(), startingMachine(), isTextInputType(), escapeRegExp(), MASK (+5 more)

### Community 68 - "environment"
Cohesion: 0.18
Nodes (13): APP_VERSION, AUTH_URL, DATABASE_URL, GATEWAY_PORT, GATEWAY_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, OPERATOR_EMAILS (+5 more)

### Community 69 - "postgres"
Cohesion: 0.15
Nodes (12): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, name, environment, image, ports, volumes (+4 more)

### Community 70 - "web/test/m3.test.ts"
Cohesion: 0.10
Nodes (43): setup(), attemptId(), log(), cloneMyFlow(), deleteMyFlow(), EditorData, editorData(), exportMyFlow() (+35 more)

### Community 71 - "protocol/package.json"
Cohesion: 0.17
Nodes (12): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, lint (+4 more)

### Community 72 - "tasks"
Cohesion: 0.15
Nodes (12): dependsOn, outputs, cache, persistent, $schema, tasks, build, dev (+4 more)

### Community 73 - "ref_node_path"
Cohesion: 0.12
Nodes (13): DoctorInput, signalGroup(), ADR-0006, memberShell(), mergePaths(), parsePathOutput(), printPathCommand(), refreshToolPath() (+5 more)

### Community 74 - "build-report.mjs"
Cohesion: 0.09
Nodes (33): allCases, args, assets, base, css, dataUri(), dims(), errors (+25 more)

### Community 75 - "m1.test.ts"
Cohesion: 0.11
Nodes (9): AppDeps, OrgContext, ADR-0013, Viewer, memberRow(), planFlow(), ready(), repo (+1 more)

### Community 76 - "compose.yml"
Cohesion: 0.14
Nodes (13): content, configs, cloudflared, name, name, services, volumes, pgdata (+5 more)

### Community 77 - "runner.ts"
Cohesion: 0.13
Nodes (23): claudeResult(), CONTEXT_WRITING, renderRetryContext(), RetryContext, contextSize(), activeOutputs(), BranchFacts, buildAgentPrompt() (+15 more)

### Community 78 - "core/package.json"
Cohesion: 0.20
Nodes (9): exports, name, private, scripts, lint, test, typecheck, type (+1 more)

### Community 79 - "agent.ts"
Cohesion: 0.11
Nodes (14): AgentOptions, BACKOFF_CAP_MS, BACKOFF_START_MS, Connector, Handler, HEARTBEAT_MS, MachineFactsReader, MachineUsage (+6 more)

### Community 80 - "start.ts"
Cohesion: 0.09
Nodes (12): FlowStartChoice, keysFor(), PullRequestRef, pullRequestStartDialog(), startDialog(), StartFromInputOptions, startingMachineView(), StartInput (+4 more)

### Community 81 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, restart, volumes, postgres

### Community 82 - "members/actions.ts"
Cohesion: 0.19
Nodes (17): copyLinkAction(), inviteAction(), InviteState, revokeAction(), roleAction(), roleOf(), ADR-0013, copy() (+9 more)

### Community 83 - "M4 — Refinement and release"
Cohesion: 0.12
Nodes (17): 1. Scope, 2.1 Diff (TRK-3), 2.2 Usage (TRK-4), 2.3 Artifact (TRK-5), 2.4 Batch page (TRK-6), 2.5 Ticket detail (TIC-4), 2. Tracking, 3. Machines (replaces Pods) (+9 more)

### Community 84 - "Deployment guide"
Cohesion: 0.20
Nodes (10): Database migrations, Deployment guide, Environment configuration, Free plan limits (current production), How the build works, Production prerequisites, Release and deploy steps, Rollback (+2 more)

### Community 85 - "web"
Cohesion: 0.29
Nodes (7): gateway, condition, web, depends_on, image, ports, restart

### Community 86 - "gateway"
Cohesion: 0.29
Nodes (7): migrate, depends_on, image, ports, restart, condition, gateway

### Community 87 - "backup.sh"
Cohesion: 0.67
Nodes (5): backup(), compose(), install_agent(), restore(), backup.sh script

### Community 88 - "migrate"
Cohesion: 0.33
Nodes (6): postgres, command, depends_on, image, condition, migrate

### Community 89 - "healthcheck"
Cohesion: 0.53
Nodes (6): healthcheck, interval, retries, test, timeout, healthcheck

### Community 90 - "build"
Cohesion: 0.60
Nodes (5): context, dockerfile, target, build, build

### Community 91 - "Installation guide"
Cohesion: 0.20
Nodes (10): Build, check and test, Configure, Install, Installation guide, Next steps, Pair your computer as a Machine, Prerequisites, Run the app (+2 more)

### Community 92 - "runner.ts"
Cohesion: 0.10
Nodes (25): approved(), ApproveSubject, buildGrillAnswerPrompt(), canLeaveGrill(), CONTINUE_PROMPT, DEFAULT_GRILL_EXIT, FEEDBACK_HEADING, GRILL_CONFIRM_QUESTION (+17 more)

### Community 93 - "Clauderon"
Cohesion: 0.13
Nodes (15): Architecture, Clauderon, Contributing, Development commands, Documentation, Environment variables, How it works, Key features (+7 more)

### Community 94 - "Troubleshooting guide"
Cohesion: 0.22
Nodes (9): GitHub and Tickets, Local setup, Machines and the Agent, Production, Runs, Sign-in, Still stuck, Troubleshooting guide (+1 more)

### Community 95 - "server.test.ts"
Cohesion: 0.12
Nodes (19): handleAttachments(), json(), ADR-0011, hello, ADR-0007, attachmentForMachine(), AttachmentInfo, attachmentsOfRun() (+11 more)

### Community 96 - "server/runtime.ts"
Cohesion: 0.05
Nodes (61): dynamic, GET(), ADR-0006, dynamic, GET(), ADR-0006, dynamic, GET() (+53 more)

### Community 97 - "server/machines.ts"
Cohesion: 0.13
Nodes (19): approveMyPairing(), ApproveResult, LookUpResult, MACHINE_NAME_MAX, MachineSettingsInput, MachineView, QueueEntry, RemoveResult (+11 more)

### Community 102 - "server/projects.ts"
Cohesion: 0.11
Nodes (6): EnableRepositoryResult, lastAttempt, mapLimit(), pullFromGitHub(), SyncResult, ADR-0013

### Community 103 - "ListSkeleton"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), ListSkeleton()

### Community 104 - "src/library.ts"
Cohesion: 0.13
Nodes (19): 7. Dry-run (removed), NodeInput, NodeKind, NodeOutput, OUTPUT_TYPES, GrillExit, checkNodeDefinition(), CLAUDE_MODELS (+11 more)

### Community 105 - "workspace.ts"
Cohesion: 0.09
Nodes (30): CLOCK_SKEW_MS, firstLine(), fixFor(), Platform, runDoctor(), ADR-0007, detached(), checkClaude() (+22 more)

### Community 106 - "The whole app is self-hosted on the Pod Host and reached over Tailscale"
Cohesion: 0.40
Nodes (4): labels, title, changelog, categories

### Community 107 - "gateway/test/m3.test.ts"
Cohesion: 0.08
Nodes (9): acme(), failThenRetry(), openRequest(), Script, scriptPlanAndDeliver(), Sent, setup(), DEFAULT_MAX_TURNS (+1 more)

### Community 108 - "databases"
Cohesion: 0.25
Nodes (8): databases, databaseName, ipAllowList, name, plan, postgresMajorVersion, region, user

### Community 109 - "M3 — People in the loop"
Cohesion: 0.15
Nodes (13): 10. Slices, 1. Scope, 2.1 Approve (FLW-2, RUN-4, RUN-6), 2.2 Grill (FLW-2, RUN-10), 2. Human Nodes, 3. Needs you (RUN-5, MEM-2), 4. Retry (RUN-7, RUN-9), 5. Cancel (RUN-8) (+5 more)

### Community 111 - "3. Day by day"
Cohesion: 0.14
Nodes (14): 1. At a glance, 2. Before Day 1, 3. Day by day, 4. How the team works with AI agents, 5. Risks and what to cut, 6. Definition of done, Clauderon v1 — seven-day roadmap, Day 1 — Foundations (M0) (+6 more)

### Community 112 - "pull_request_template.md"
Cohesion: 0.40
Nodes (4): Change, Notes, Test plan, Why

### Community 113 - "cloudflared"
Cohesion: 0.17
Nodes (12): command, configs, depends_on, environment, image, restart, source, target (+4 more)

### Community 114 - "Clauderon at a glance"
Cohesion: 0.17
Nodes (12): Architecture in brief, Clauderon at a glance, Decisions we need from leads, How it works, How we will know it works, In one sentence, Learn more, Roadmap (+4 more)

### Community 116 - "core/src/index.ts"
Cohesion: 0.08
Nodes (35): cloneMyDeletedFlow(), restoreMyFlowVersion(), Task 4: Scope Projects, Tickets and the GitHub token by Org, recordAudit(), getGitHubAccess(), GitHubAccess, removeGitHubAccess(), setGitHubAccess() (+27 more)

### Community 117 - "Clauderon"
Cohesion: 0.18
Nodes (9): Agent skills, Architecture, Clauderon, Commands, Contributing, Domain docs, Issue tracker, Next.js (+1 more)

### Community 118 - "state-pill.tsx"
Cohesion: 0.05
Nodes (81): RemoveFromOrg(), dynamic, Invite, MachineCell(), MembersPage(), Person, ROLE_NAME, Row (+73 more)

### Community 119 - "DESIGN.md"
Cohesion: 0.18
Nodes (10): Colors, Components, Do's and Don'ts, Elevation & Depth, Layout, Motion, Overview, Shapes (+2 more)

### Community 120 - "M0 — Foundations"
Cohesion: 0.11
Nodes (19): 11. Slices, 1. Scope, 2. Configuration, 3. Database schema, 4.1 Envelope and resuming, 4.2 Messages, 4. Host Agent protocol, 5.1 Flow validator (FLW-4, FLW-5, A3) (+11 more)

### Community 121 - "report.js"
Cohesion: 0.38
Nodes (3): openLb(), show(), step()

### Community 122 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 123 - "Environment variables"
Cohesion: 0.33
Nodes (6): Adding a variable, Agent (on a Member's Machine), Environment variables, Render (production), Self-hosted stack (`deploy/.env.production`), Web app and Gateway

### Community 124 - "Issue tracker: GitHub"
Cohesion: 0.25
Nodes (7): Conventions, How v1 work is organised, Issue tracker: GitHub, Pull requests as a triage surface, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 125 - "Language"
Cohesion: 0.29
Nodes (7): Clauderon, Execution, Flows, Language, People, Runs, Work

### Community 126 - "disk.ts"
Cohesion: 0.18
Nodes (17): DISK_ADVICE, DiskFree, diskFree(), formatGb(), MachineResources(), OS_LABEL, Resource, resourceLabels() (+9 more)

### Community 128 - "Log a bug"
Cohesion: 0.33
Nodes (5): Body, File it, Log a bug, Rules, Title

### Community 129 - "The Agent ships as one bundle with its own Node, and checks its Machine"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The Agent ships as one bundle with its own Node, and checks its Machine

### Community 130 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 133 - "Pods push and open pull requests with their own git/gh login"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Pods push and open pull requests with their own git/gh login

### Community 134 - "Flows are typed DAGs without cycles, run one Node at a time"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Flows are typed DAGs without cycles, run one Node at a time

### Community 135 - "Pods are per-Member Docker containers on one Pod Host, driven by a Host Agent"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Pods are per-Member Docker containers on one Pod Host, driven by a Host Agent

### Community 136 - "The web app runs on Vercel, with an always-on Gateway for long-lived connections"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Each Member runs on their own Machine, paired to a public app

### Community 137 - "gateway/src/machines.ts"
Cohesion: 0.13
Nodes (14): MachineService, MachineServiceOptions, ADR-0006, ADR-0007, NoticeOptions, NotifyMember, RunNotices, GatewayCommand (+6 more)

### Community 141 - "org-admin.ts"
Cohesion: 0.06
Nodes (52): Task 1: Role rules and slugs in core, Task 3: Memberships and sign-in, ADMIN_ACTIONS, can(), isValidOrgSlug(), MEMBER_ACTIONS, NOBODY, ORG_ACTIONS (+44 more)

### Community 142 - "human-form.tsx"
Cohesion: 0.20
Nodes (12): respondAction(), RespondFormState, Choices(), HumanForm(), OpenRequest, Question, answersFromForm(), OTHER_CHOICE (+4 more)

### Community 143 - "start-flow.tsx"
Cohesion: 0.20
Nodes (15): Choice, INPUT_LABEL, Loaded, StartFlow(), StartFlowDialog(), ADR-0011, hasTextInput(), linkList() (+7 more)

### Community 144 - "flow-file.ts"
Cohesion: 0.18
Nodes (14): buildFlowFile(), ENTRY_KINDS, fail(), FATAL, FLOW_FILE_FORMAT, FLOW_FILE_VERSION, FlowToExport, isObject() (+6 more)

### Community 145 - "host-agent/src/nodes.ts"
Cohesion: 0.09
Nodes (26): ClaudeErrorWatch, draftDir(), DraftRunnerOptions, registerDraftHandlers(), runDraft(), Running, ADR-0008, AgentLink (+18 more)

### Community 146 - "result"
Cohesion: 0.17
Nodes (10): Example, report.json format, 1. Get the build script, 2. Collect the results, 3. Write report.json, 4. Build, 5. Check it in a browser, 6. Publish (+2 more)

### Community 147 - "core/src/flow-history.ts"
Cohesion: 0.18
Nodes (15): Considered Options, Flow history is a full snapshot per change, kept forever, describeChange(), describeChanges(), diffFlow(), FLOW_VERSION_KINDS, FlowChange, NODE_LEVEL (+7 more)

### Community 149 - "messages.ts"
Cohesion: 0.15
Nodes (13): doctorReport, envelopeShape, ParseResult, CONTROL_TYPES, ControlType, messageSchemas, MessageType, ADR-0006 (+5 more)

### Community 150 - "audit/page.tsx"
Cohesion: 0.15
Nodes (15): ACTIONS, AFTER, area(), AuditPage(), clock, dayKey, dayLabel, detailPairs() (+7 more)

### Community 151 - "db/src/index.ts"
Cohesion: 0.07
Nodes (40): operators, ADR-0004, AUDIT_PAGE_SIZE, AuditEntry, listAudit(), handle, connect(), Db (+32 more)

### Community 152 - "server/orgs.ts"
Cohesion: 0.05
Nodes (37): deleteAction(), leaveAction(), renameAction(), SettingsState, ADR-0013, DeleteOrg(), LeaveOrg(), RenameForm() (+29 more)

### Community 153 - "server/github.ts"
Cohesion: 0.17
Nodes (10): ApiIssue, fetchJson(), gitHubApi(), request(), GitHubError, ADR-0010, withCachedPullRequests(), noOrgGitHub (+2 more)

### Community 154 - "run-attachment.ts"
Cohesion: 0.30
Nodes (12): textInput(), agentAtLeast(), agentSupportsAttachments(), ATTACHMENT_LIMITS, attachmentName(), attachmentNames(), checkAttachments(), checkLinks() (+4 more)

### Community 155 - "gateway.ts"
Cohesion: 0.12
Nodes (15): Gateway, GatewayOptions, open(), flusher(), newGateway(), restartGateway(), SESSION_SECRET, startGateway() (+7 more)

### Community 156 - "node-file.ts"
Cohesion: 0.18
Nodes (11): buildNodeFile(), fail(), isObject(), NODE_FILE_FORMAT, NODE_FILE_MAX_BYTES, NODE_FILE_VERSION, NodeFile, ParsedNodes (+3 more)

### Community 157 - "viewRun"
Cohesion: 0.25
Nodes (11): refreshPullRequest(), viewRun(), retryLogLines(), tailLines(), snapshotFlow(), auditOfSubject(), buildRetryContext(), nodeAttemptHistory() (+3 more)

### Community 158 - "runs/page.tsx"
Cohesion: 0.08
Nodes (45): dynamic, FlowHistoryPage(), dynamic, KIND, NeedsYouPage(), urgency(), RetryFormState, CancelRun() (+37 more)

### Community 159 - "markdown-text.tsx"
Cohesion: 0.33
Nodes (12): CODE_LIKE, ExpandedText(), formatForReading(), isLongText(), LONG_TEXT_CHARS, LONG_TEXT_LINES, MarkdownBody(), MarkdownText() (+4 more)

### Community 160 - "doctor-card.tsx"
Cohesion: 0.33
Nodes (6): DoctorCard(), DOT, looksLikeCommand(), ORDER, ADR-0007, MachineDoctor

### Community 161 - "Flow Drafts run Claude Code on the Member's Machine, outside any Run"
Cohesion: 0.50
Nodes (3): Consequences, Considered Options, Flow Drafts run Claude Code on the Member's Machine, outside any Run

### Community 162 - "Member"
Cohesion: 0.25
Nodes (8): Clauderon v1 — milestone specs, Definition of done for every slice, Naming, Repository layout, Requirement coverage, Shared conventions, Slices, The test seam (spec Q1)

### Community 163 - "flows-changed.test.ts"
Cohesion: 0.08
Nodes (19): Decisions (the spec), Global Constraints, Organizations, plan A: tenancy foundation — Implementation Plan, Phase 1 at a glance (four plans, one branch and PR series each), Review Focus, Task 2: Schema and migrations, Task 7: The web app works in the Member's Org with role checks, Task 8: Record the decision (+11 more)

### Community 164 - "Contributing"
Cohesion: 0.20
Nodes (10): Branches, Commits, Configuration and secrets, Contributing, Pull requests, Release notes, Releases, Repo graph for Claude (+2 more)

### Community 165 - "The web app runs on Vercel, with an always-on Gateway for long-lived connections"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The web app runs on Vercel, with an always-on Gateway for long-lived connections

### Community 166 - "The whole app is self-hosted on the Pod Host and reached over Tailscale"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The whole app is self-hosted on the Pod Host and reached over Tailscale

### Community 169 - "Spike M0-02: Claude Code headless in the Pod image"
Cohesion: 0.40
Nodes (4): Findings, Goal, Spike M0-02: Claude Code headless in the Pod image, Steps

### Community 170 - "limits.ts"
Cohesion: 0.38
Nodes (5): checkSlots(), MAX_SLOTS, queuePositions(), SlotsCheck, ADR-0006

### Community 171 - "agent-install.ts"
Cohesion: 0.09
Nodes (24): agent, doctor, env, home, nodeVersion, problems, report, server (+16 more)

### Community 173 - "Organizations are the tenant boundary"
Cohesion: 0.50
Nodes (3): Considered Options, Organizations are the tenant boundary, Rollout

## Knowledge Gaps
- **135 isolated node(s):** `ADR-0011`, `ADR-0006`, `ADR-0008`, `ADR-0011`, `ADR-0013` (+130 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1544 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `db/src/index.ts` to `gateway/test/m3.test.ts`, `src/access.ts`, `host-agent/src/main.ts`, `flow-canvas.tsx`, `(app)/layout.tsx`, `library-view.ts`, `org-admin.ts`, `human-form.tsx`, `start-flow.tsx`, `flow-file.ts`, `claude.ts`, `core/src/flow-history.ts`, `service.ts`, `fakes.ts`, `package.json`, `flow-drafts.ts`, `pair.ts`, `server/github.ts`, `gateway.ts`, `flow-draft.ts`, `build-flow.tsx`, `runs/page.tsx`, `markdown-text.tsx`, `flow.ts`, `node-file.ts`, `run-attachment.ts`, `tour-provider.tsx`, `flows-changed.test.ts`, `tickets.ts`, `live-hub.ts`, `limits.ts`, `agent-install.ts`, `flows/page.tsx`, `flow-editor.tsx`, `run-flow-diagram.tsx`, `src/flows.ts`, `build.ts`, `flows-list.tsx`, `mask`, `web/test/m3.test.ts`, `ref_node_path`, `m1.test.ts`, `runner.ts`, `agent.ts`, `runner.ts`, `server.test.ts`, `src/library.ts`, `gateway/test/m3.test.ts`, `core/src/index.ts`, `state-pill.tsx`, `server/orgs.ts`, `disk.ts`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `deps()` (e.g. with `web/test/access.test.ts` and `web/test/flow-history.test.ts`) actually correct?**
  _`deps()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0011`, `ADR-0006`, `ADR-0008` to the rest of the system?**
  _135 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `gateway/test/m3.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08888888888888889 - nodes in this community are weakly interconnected._
- **Why does `Changelog` connect `Changelog` to `README.md`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `src/access.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12100840336134454 - nodes in this community are weakly interconnected._
- **Why does `Member` connect `FlowDrafts` to `server/runtime.ts`, `src/access.ts`, `Member`, `Contributing`, `live-hub.ts`, `normalizeEmail`, `db/src/index.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._