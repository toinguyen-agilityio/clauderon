# Graph Report - clauderon  (2026-11-30)

## Corpus Check
- 485 files · ~423,847 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .css 3, .example 2)

## Summary
- 3846 nodes · 10193 edges · 176 communities (160 shown, 16 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 284 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `74f8c9bd`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- gateway/test/m3.test.ts
- src/access.ts
- RunEngine
- agent-install.ts
- server/runs.ts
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
- m1.test.ts
- pairings.ts
- service.ts
- fakes.ts
- package.json
- flow-drafts.ts
- pair.ts
- FakeGitHub
- flow-file.ts
- agent-dist.ts
- build-flow.tsx
- db/package.json
- run.ts
- tickets.ts
- server/library.ts
- gateway/package.json
- tour-provider.tsx
- deps
- services
- live-hub.ts
- Clauderon — Requirements v1 (final)
- M1 — Walking skeleton
- revalidateOrg
- Agent
- react
- Web app endpoints
- attachments.ts
- run-flow-diagram.tsx
- db/src/schema.ts
- devDependencies
- README.md
- server/flows.ts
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
- flows/actions.ts
- server.test.ts
- listProjects
- Deploying Clauderon
- Link
- runner.ts
- start.ts
- environment
- postgres
- m1.test.ts
- protocol/package.json
- tasks
- ref_node_path
- vitest
- FlowDrafts
- compose.yml
- run-engine.ts
- core/package.json
- agent.ts
- org-switcher.tsx
- postgres
- requireOrg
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
- run-live.tsx
- server/runtime.ts
- server/machines.ts
- after-pr-merge.mjs
- pnpm-workspace.yaml
- { GET, POST }
- core/src/index.ts
- ListSkeleton
- flow.ts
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
- gateway/src/main.ts
- AGENTS.md
- Clauderon docs
- server/orgs.ts
- human-form.tsx
- org-admin.test.ts
- org-admin.ts
- host-agent/src/nodes.ts
- result
- core/src/flow-history.ts
- validateFlow
- messages.ts
- pairings.test.ts
- db/src/index.ts
- settings/forms.tsx
- can
- flow-drafts.ts
- web/test/access.test.ts
- The whole app is self-hosted on the Pod Host and reached over Tailscale
- ref_node_crypto
- runs/page.tsx
- markdown-text.tsx
- protocol.test.ts
- Envelope
- Member
- Review Focus
- Contributing
- node-inspector.tsx
- LogRetention
- browser-hub.ts
- Web app endpoints
- Spike M0-02: Claude Code headless in the Pod image
- limits.ts
- agent.mjs/route.ts
- ticket-status.test.ts
- Organizations are the tenant boundary
- Run attachments reach the Machine through the Gateway, stored encrypted until delivered
- triage-labels.md

## God Nodes (most connected - your core abstractions)
1. `deps()` - 119 edges
2. `requireOrg` - 91 edges
3. `vitest` - 84 edges
4. `Db` - 65 edges
5. `react` - 64 edges
6. `Link()` - 62 edges
7. `Icon` - 45 edges
8. `revalidateOrg()` - 43 edges
9. `recordAudit()` - 43 edges
10. `RunEngine` - 43 edges

## Surprising Connections (you probably didn't know these)
- `9. Seeds (FLW-8)` --references--> `validateFlow()`  [INFERRED]
  docs/specs/m0-foundations.md → packages/core/src/flow.ts
- `11. Slices` --references--> `endMemberAccess()`  [INFERRED]
  docs/specs/m0-foundations.md → packages/db/src/access.ts
- `Where migrations run` --references--> `migrate()`  [INFERRED]
  docs/database.md → packages/db/src/migrate.ts
- `Architecture` --references--> `System`  [INFERRED]
  CLAUDE.md → apps/host-agent/src/system.ts
- ``/browser?ticket=<ticket>` (browser ⇄ Gateway)` --references--> `attemptId()`  [INFERRED]
  docs/api.md → apps/gateway/test/log-retention.test.ts

## Import Cycles
- 2-file cycle: `packages/db/src/flow-history.ts -> packages/db/src/flows.ts -> packages/db/src/flow-history.ts`

## Communities (176 total, 16 thin omitted)

### Community 0 - "gateway/test/m3.test.ts"
Cohesion: 0.09
Nodes (28): inspectorOf(), withCalls(), base, attemptTokens(), BYTES_PER_TOKEN, Call, EDITING_TOOLS, EXPLORING_CALLS (+20 more)

### Community 1 - "src/access.ts"
Cohesion: 0.14
Nodes (26): clauderonAdapter(), orNull(), toUser(), AuditInput, createSession(), endSession(), findMemberByAccount(), findMemberByEmail() (+18 more)

### Community 2 - "RunEngine"
Cohesion: 0.13
Nodes (13): createGateway(), RunEngine, attachmentsOfRun(), askHuman(), getMachine(), attemptsOfRun(), finishAttempt(), getAttempt() (+5 more)

### Community 3 - "agent-install.ts"
Cohesion: 0.14
Nodes (19): server, dynamic, GET(), ADR-0007, dynamic, GET(), ADR-0006, dynamic (+11 more)

### Community 4 - "server/runs.ts"
Cohesion: 0.04
Nodes (52): executionOrder(), CancelOutcome, InspectedAttempt, NeedsYouItem, NodeState, NOTIFY_OF_DECISION, PULL_REQUEST_SORTS, PullRequestQuery (+44 more)

### Community 5 - "gateway.ts"
Cohesion: 0.10
Nodes (15): HEARTBEAT_TIMEOUT_MS, MachineWatch, MachineWatchOptions, MachineService, MachineServiceOptions, ADR-0006, ADR-0007, NoticeOptions (+7 more)

### Community 6 - "Changelog"
Cohesion: 0.05
Nodes (42): [0.10.0] - 2026-11-26, [0.11.0] - 2026-11-26, [0.12.0] - 2026-11-27, [0.1.0] - 2026-11-20, [0.2.0] - 2026-11-20, [0.3.0] - 2026-11-23, [0.4.0] - 2026-11-24, [0.5.0] - 2026-11-24 (+34 more)

### Community 7 - "host-agent/src/main.ts"
Cohesion: 0.07
Nodes (49): MachineFacts, MachineUsageReader, attachmentDownloader(), checkGateway(), GatewayCheck, skew(), ADR-0007, ADR-0011 (+41 more)

### Community 8 - "web/package.json"
Cohesion: 0.09
Nodes (29): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, driver.js@^1.14.0, next@^16.4.6, next-auth@5.0.0-beta.32, react@^19.3.1 (+21 more)

### Community 9 - "flow-canvas.tsx"
Cohesion: 0.11
Nodes (38): boundsOf(), centerOn(), clampZoom(), edgePath(), FAR_ZOOM, fitBounds(), GRID, intersects() (+30 more)

### Community 10 - "server/runs.ts"
Cohesion: 0.10
Nodes (20): env, if, runs-on, steps, GH_TOKEN, PR, PR_BODY, REPO (+12 more)

### Community 11 - "(app)/layout.tsx"
Cohesion: 0.10
Nodes (28): AccessDeniedPage(), dynamic, needsYouAction(), tourFactsAction(), AppLayout(), dynamic, SignInPage(), STEPS (+20 more)

### Community 12 - "library-view.ts"
Cohesion: 0.10
Nodes (46): acceptsWire(), NodeView(), RenameInput(), Signature(), cloneNodeAction(), deleteNodeAction(), exportNodesAction(), importNodesAction() (+38 more)

### Community 13 - "FakeClock"
Cohesion: 0.12
Nodes (7): Clock, systemClock, TimerHandle, FakeAgent, Responder, FakeClock, Timer

### Community 14 - "machines/[id]/page.tsx"
Cohesion: 0.11
Nodes (45): CmdBox(), DoctorCard(), DOT, looksLikeCommand(), ORDER, ADR-0007, dynamic, FactRow() (+37 more)

### Community 15 - "check"
Cohesion: 0.08
Nodes (25): env, runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL (+17 more)

### Community 16 - "createGateway"
Cohesion: 0.11
Nodes (11): Handler, HeartbeatListener, HelloListener, Link, MachineLinks, MachineLinksOptions, ADR-0006, markAllMachinesDisconnected() (+3 more)

### Community 17 - "claude.ts"
Cohesion: 0.10
Nodes (24): byteSize(), CLAUDE_ARGS, claudeCommand(), ClaudeEvent, ClaudeOptions, claudeResult(), Content, firstLine() (+16 more)

### Community 18 - "host-agent/package.json"
Cohesion: 0.08
Nodes (30): dependencies, @clauderon/core@workspace:*, @clauderon/protocol@workspace:*, dockerode@^5.0.1, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, esbuild@0.28.2 (+22 more)

### Community 19 - "m1.test.ts"
Cohesion: 0.09
Nodes (33): allCases, args, assets, base, css, dataUri(), dims(), errors (+25 more)

### Community 20 - "pairings.ts"
Cohesion: 0.07
Nodes (32): approveMyPairing(), normalizePairingCode(), PAIRING_ALPHABET, PAIRING_CODE_LENGTH, PAIRING_TTL_MS, ADR-0006, deleteMachine(), DeleteMachineResult (+24 more)

### Community 21 - "service.ts"
Cohesion: 0.15
Nodes (26): installCommand(), Exec, installService(), launchdPath(), launchdPlist(), logFile(), SERVICE_LABEL, serviceArgs() (+18 more)

### Community 22 - "fakes.ts"
Cohesion: 0.07
Nodes (18): flush(), TOKEN_GUIDANCE, NodeHandles, EXEC_ARGS, Signal, DIR, ExecCall, ExecReply (+10 more)

### Community 23 - "package.json"
Cohesion: 0.07
Nodes (31): devDependencies, eslint@^10.15.0, tsx@^4.23.15, turbo@^2.11.11, @types/node@^26.6.6, typescript@~6.0.3, typescript-eslint@^8.72.2, vitest@^5.1.0 (+23 more)

### Community 24 - "flow-drafts.ts"
Cohesion: 0.12
Nodes (25): openGatewaySocket(), useGatewaySocket(), currentPermission(), NotificationsProvider(), NotificationsToggle(), NotifySetting, Setting, storage() (+17 more)

### Community 25 - "pair.ts"
Cohesion: 0.12
Nodes (18): pair(), PAIR_POLL_MS, Paired, PairOptions, resolveGateway(), sha256(), ADR-0006, Call (+10 more)

### Community 26 - "FakeGitHub"
Cohesion: 0.10
Nodes (15): ApiIssue, fetchJson(), request(), ADR-0010, withCachedPullRequests(), pull(), setup(), GitHubReader (+7 more)

### Community 27 - "flow-file.ts"
Cohesion: 0.07
Nodes (35): Consequences, Considered Options, Flow Drafts run Claude Code on the Member's Machine, outside any Run, describeLibrary(), DraftLibraryNode, FLOW_DRAFT_MAX_DESCRIPTION, FLOW_DRAFT_MIN_AGENT, FLOW_DRAFT_TIMEOUT_MS (+27 more)

### Community 28 - "agent-dist.ts"
Cohesion: 0.12
Nodes (14): latestAgent(), sha256(), ADR-0007, updateAgent(), UpdateOptions, UpdateResult, AgentCheck, AgentManifest (+6 more)

### Community 29 - "build-flow.tsx"
Cohesion: 0.14
Nodes (18): BuildAvailability, BuildFlow(), Composer(), Draft, DraftPreview(), EXAMPLES, Phase, ADR-0008 (+10 more)

### Community 30 - "db/package.json"
Cohesion: 0.09
Nodes (25): dependencies, @clauderon/core@workspace:*, drizzle-orm@^0.45.4, pg@^8.23.1, devDependencies, drizzle-kit@^0.31.11, @types/pg@^8.23.1, exports (+17 more)

### Community 31 - "run.ts"
Cohesion: 0.18
Nodes (14): AttemptState, AttemptView, holdsSlot(), MachineForSchedule, MOVES, RUN_EVENTS, RUN_STATES, RunEvent (+6 more)

### Community 32 - "tickets.ts"
Cohesion: 0.10
Nodes (24): pageOf(), Paging, compare(), Key, Sort, SortDir, sortRows(), viewPullRequests() (+16 more)

### Community 33 - "server/library.ts"
Cohesion: 0.17
Nodes (24): saveNodeAction(), copyName(), importMyFlow(), cloneMyNode(), CloneNodeOutcome, createMyNode(), Definition, deleteMyNode() (+16 more)

### Community 34 - "gateway/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, @types/ws@^8.18.2 (+16 more)

### Community 35 - "tour-provider.tsx"
Cohesion: 0.07
Nodes (36): COPY, detectLang(), fill(), stepText(), Table, buildSteps(), FIX, has() (+28 more)

### Community 36 - "deps"
Cohesion: 0.07
Nodes (54): createFlowAction(), importFlowAction(), FlowsTabs(), cloneVersionAction(), restoreVersionAction(), dynamic, FlowHistoryPage(), VersionActions() (+46 more)

### Community 37 - "services"
Cohesion: 0.09
Nodes (23): envVarGroups, envVars, name, fromDatabase, fromGroup, generateValue, key, sync (+15 more)

### Community 38 - "live-hub.ts"
Cohesion: 0.13
Nodes (8): add(), LiveHub, LogLine, send(), ADR-0013, hub(), memberSeesAttempt(), memberSeesRun()

### Community 39 - "Clauderon — Requirements v1 (final)"
Cohesion: 0.07
Nodes (30): 10. Glossary, 11. Related documents, 12. Next steps, 1. Overview, 2. Goals and success measures, 3. Scope, 4.1 Members and Projects, 4.2 Pods (+22 more)

### Community 40 - "M1 — Walking skeleton"
Cohesion: 0.08
Nodes (24): 1. Scope, 2.1 Create my Pod (POD-2), 2.2 Start and Stop (POD-6, part), 2.3 Pods page (POD-4), 2.4 Login checks (POD-5), 2.5 Web terminal (POD-9), 2. Pods, 3.1 Enable a Project (PRJ-1, PRJ-2) (+16 more)

### Community 41 - "revalidateOrg"
Cohesion: 0.12
Nodes (27): AllowlistPage(), saveFlowAction(), approvePairingAction(), checkLoginsAction(), lookUpPairingAction(), MachineFormState, PairFormState, removeMachineAction() (+19 more)

### Community 42 - "Agent"
Cohesion: 0.20
Nodes (4): Agent, controlMessage(), serialize(), LinkSocket

### Community 43 - "react"
Cohesion: 0.09
Nodes (23): SettingsFormState, MACHINE_NAME_MAX, PairingPhase, Step, CancelFormState, cancelRunAction(), retryRunAction(), CancelRun() (+15 more)

### Community 44 - "Web app endpoints"
Cohesion: 0.17
Nodes (12): `/agent` (Agent ⇄ Gateway), API documentation, Authentication at a glance, `/browser?ticket=<ticket>` (browser ⇄ Gateway), Error handling conventions, Gateway endpoints, `GET /agent/attachments/{id}`, `GET /agent/check` (+4 more)

### Community 45 - "attachments.ts"
Cohesion: 0.12
Nodes (17): handleAttachments(), json(), ADR-0011, attachmentForMachine(), AttachmentInfo, key(), NewAttachment, openAttachment() (+9 more)

### Community 46 - "run-flow-diagram.tsx"
Cohesion: 0.23
Nodes (11): CanvasEdge, CanvasNode, DiagramEdgeState, diagramEdgeStates(), diagramPositions(), DiagramState, diagramState(), nodeSize() (+3 more)

### Community 47 - "db/src/schema.ts"
Cohesion: 0.05
Nodes (32): AUDIT_PAGE_SIZE, AuditEntry, AuditFilters, auditOfSubject(), Organization, OrgMembership, ADR-0013, allowlistEntry (+24 more)

### Community 48 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, @clauderon/testing@workspace:*, jsdom@^31.0.1, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/react@^19.3.0, @types/react-dom@^19.3.0, @clauderon/testing (+5 more)

### Community 49 - "README.md"
Cohesion: 0.19
Nodes (4): Releases and the repo graph, Consequences, Considered Options, Each Member runs on their own Machine, paired to a public app

### Community 50 - "server/flows.ts"
Cohesion: 0.07
Nodes (40): ChangeStatus, cleanGraph(), CloneFlowResult, cloneMyFlow(), compareSnapshots(), Definition, DeleteFlowOutcome, deleteMyFlow() (+32 more)

### Community 51 - "flow-editor.tsx"
Cohesion: 0.07
Nodes (51): snap(), HandleType, DEFAULT_NODE, Doc, FlowEditor(), GraphEdge, isMac(), LibraryAnchor (+43 more)

### Community 52 - "features/package.json"
Cohesion: 0.14
Nodes (14): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, build:file (+6 more)

### Community 53 - "src/flows.ts"
Cohesion: 0.07
Nodes (59): cloneMyDeletedFlow(), createMyFlow(), Task 5: Scope Flows and Nodes by Org; samples are read-only, maskSnapshot(), buildVersionSnapshot(), cloneFlowVersion(), CloneVersionResult, copyOfName() (+51 more)

### Community 54 - "testing/package.json"
Cohesion: 0.13
Nodes (18): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, drizzle-orm@^0.45.4, exports, @clauderon/core, @clauderon/db (+10 more)

### Community 55 - "build.ts"
Cohesion: 0.11
Nodes (26): config, rootEnv, buildFeatures(), MAP_PATH, OUTPUT_PATH, read(), renderFeatures(), out (+18 more)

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

### Community 61 - "flows/actions.ts"
Cohesion: 0.07
Nodes (52): exportFlowAction(), flowActionAction(), FlowFormState, loadFlowStartAction(), loadFlowStartChoicesAction(), startFromInputAction(), FlowRowActions(), EMPTY (+44 more)

### Community 62 - "server.test.ts"
Cohesion: 0.09
Nodes (14): databaseUrl, { db }, gateway, port, sessionSecret, ADR-0010, createGatewayServer(), GatewayServerOptions (+6 more)

### Community 63 - "listProjects"
Cohesion: 0.22
Nodes (14): Viewer, enableableRepositories(), viewProjects(), viewNeedsYou(), viewRuns(), TourFacts, tourFacts(), ticketKeys() (+6 more)

### Community 64 - "Deploying Clauderon"
Cohesion: 0.14
Nodes (14): 1. Prepare the machine (once), 2. Outside accounts (once), 3. Configure, 4. Start the stack, 5. Publish with a Cloudflare Tunnel, 6. Members pair their Machines, 7. Backups, Deploying Clauderon (+6 more)

### Community 65 - "Link"
Cohesion: 0.12
Nodes (31): dynamic, FlowPage(), syncTicketsAction(), dynamic, queryOf(), Search, TicketsPage(), FilterLink() (+23 more)

### Community 66 - "runner.ts"
Cohesion: 0.09
Nodes (26): ApproveSubject, buildGrillAnswerPrompt(), checkAnswers(), CONTINUE_PROMPT, FEEDBACK_HEADING, GrillAnswers, GrillOption, GrillQuestion (+18 more)

### Community 67 - "start.ts"
Cohesion: 0.11
Nodes (25): FlowBuildAvailability, flowBuildAvailability(), FlowStartChoice, flowStartDialog(), keysFor(), PullRequestRef, resolveInput(), startableFlows() (+17 more)

### Community 68 - "environment"
Cohesion: 0.18
Nodes (13): APP_VERSION, AUTH_URL, DATABASE_URL, GATEWAY_PORT, GATEWAY_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, OPERATOR_EMAILS (+5 more)

### Community 69 - "postgres"
Cohesion: 0.15
Nodes (12): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, name, environment, image, ports, volumes (+4 more)

### Community 70 - "m1.test.ts"
Cohesion: 0.07
Nodes (33): AppDeps, OrgContext, ADR-0013, appGitHubToken(), GitHubAccessDeps, GitHubAccessView, removeGitHubToken(), saveGitHubToken() (+25 more)

### Community 71 - "protocol/package.json"
Cohesion: 0.17
Nodes (12): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, lint (+4 more)

### Community 72 - "tasks"
Cohesion: 0.15
Nodes (12): dependsOn, outputs, cache, persistent, $schema, tasks, build, dev (+4 more)

### Community 73 - "ref_node_path"
Cohesion: 0.09
Nodes (19): ADR-0006, memberShell(), mergePaths(), parsePathOutput(), printPathCommand(), refreshToolPath(), shellPath(), ADR-0007 (+11 more)

### Community 74 - "vitest"
Cohesion: 0.11
Nodes (27): LOG_RETENTION_DAYS, LogRetentionOptions, attemptId(), log(), Db, appendLogChunk(), startBatch(), seedSamples() (+19 more)

### Community 75 - "FlowDrafts"
Cohesion: 0.30
Nodes (3): FlowDrafts, sendEvent(), flowDraftPrompt()

### Community 76 - "compose.yml"
Cohesion: 0.14
Nodes (13): content, configs, cloudflared, name, name, services, volumes, pgdata (+5 more)

### Community 77 - "run-engine.ts"
Cohesion: 0.10
Nodes (19): MachineBack, RunContext, RunEngineOptions, Sender, ADR-0006, ADR-0011, OutputType, RetryContext (+11 more)

### Community 78 - "core/package.json"
Cohesion: 0.20
Nodes (9): exports, name, private, scripts, lint, test, typecheck, type (+1 more)

### Community 79 - "agent.ts"
Cohesion: 0.09
Nodes (15): connect(), AgentOptions, BACKOFF_CAP_MS, BACKOFF_START_MS, Connector, Handler, HEARTBEAT_MS, MachineFactsReader (+7 more)

### Community 80 - "org-switcher.tsx"
Cohesion: 0.11
Nodes (31): acceptAction(), createOrgAction(), declineAction(), OrgFormState, ADR-0013, COUNT, dynamic, ADR-0013 (+23 more)

### Community 81 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, restart, volumes, postgres

### Community 82 - "requireOrg"
Cohesion: 0.14
Nodes (29): copyLinkAction(), inviteAction(), InviteState, removeAction(), revokeAction(), roleAction(), roleOf(), ADR-0013 (+21 more)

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
Cohesion: 0.12
Nodes (26): 7. Dry-run (removed), CONTEXT_WRITING, renderRetryContext(), contextSize(), activeOutputs(), BranchFacts, branchName(), buildAgentPrompt() (+18 more)

### Community 93 - "Clauderon"
Cohesion: 0.13
Nodes (15): Architecture, Clauderon, Contributing, Development commands, Documentation, Environment variables, How it works, Key features (+7 more)

### Community 94 - "Troubleshooting guide"
Cohesion: 0.22
Nodes (9): GitHub and Tickets, Local setup, Machines and the Agent, Production, Runs, Sign-in, Still stuck, Troubleshooting guide (+1 more)

### Community 95 - "run-live.tsx"
Cohesion: 0.21
Nodes (14): RetryFormState, Input, RetryFromHere(), currentNodeId(), classify(), KIND, Line, Round() (+6 more)

### Community 96 - "server/runtime.ts"
Cohesion: 0.05
Nodes (53): dynamic, GET(), ADR-0006, dynamic, POST(), ADR-0011, ADR-0013, dynamic (+45 more)

### Community 97 - "server/machines.ts"
Cohesion: 0.11
Nodes (16): ApproveResult, LookUpResult, MACHINE_NAME_MAX, MachineSettingsInput, MachineView, QueueEntry, RemoveResult, SettingsResult (+8 more)

### Community 102 - "core/src/index.ts"
Cohesion: 0.10
Nodes (22): StartFromInput, startFromPullRequests(), isTextInputType(), MAX_TURNS_LIMIT, escapeRegExp(), MASK, mask(), TOKEN_PATTERNS (+14 more)

### Community 103 - "ListSkeleton"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), ListSkeleton()

### Community 104 - "flow.ts"
Cohesion: 0.09
Nodes (28): Placement, ProblemFix, ProblemView, byCanvas(), compare(), ConnectResult, cycleEdges(), FlowEdge (+20 more)

### Community 105 - "workspace.ts"
Cohesion: 0.08
Nodes (35): CLOCK_SKEW_MS, DoctorInput, firstLine(), fixFor(), Platform, runDoctor(), ADR-0007, detached() (+27 more)

### Community 106 - "The whole app is self-hosted on the Pod Host and reached over Tailscale"
Cohesion: 0.40
Nodes (4): labels, title, changelog, categories

### Community 107 - "gateway/test/m3.test.ts"
Cohesion: 0.07
Nodes (28): Gateway, GatewayOptions, setup(), flusher(), newGateway(), restartGateway(), SESSION_SECRET, startGateway() (+20 more)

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
Cohesion: 0.09
Nodes (33): enableRepository(), EnableRepositoryResult, lastAttempt, mapLimit(), pullFromGitHub(), refreshPullRequest(), syncAllProjects(), SyncResult (+25 more)

### Community 117 - "Clauderon"
Cohesion: 0.22
Nodes (9): Agent skills, Architecture, Clauderon, Commands, Contributing, Domain docs, Issue tracker, Next.js (+1 more)

### Community 118 - "state-pill.tsx"
Cohesion: 0.11
Nodes (31): loadPullRequestStartDialog(), startPullRequestsAction(), dynamic, PullRequestsPage(), Search, PullRequestListRow, PullRequestTable(), selectable() (+23 more)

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
Cohesion: 0.50
Nodes (3): CRITICAL_DISK_GB, DiskState, LOW_DISK_GB

### Community 128 - "Log a bug"
Cohesion: 0.33
Nodes (5): Body, File it, Log a bug, Rules, Title

### Community 129 - "The Agent ships as one bundle with its own Node, and checks its Machine"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The Agent ships as one bundle with its own Node, and checks its Machine

### Community 130 - "Domain Docs"
Cohesion: 0.40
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
Nodes (3): Consequences, Considered Options, The web app runs on Vercel, with an always-on Gateway for long-lived connections

### Community 137 - "gateway/src/main.ts"
Cohesion: 0.20
Nodes (10): ADR-0004, CommandPublish, GATEWAY_COMMAND_CHANNEL, listenGatewayCommands(), MEMBER_NOTIFY_KINDS, MemberNotifyKind, parseGatewayCommand(), ADR-0006 (+2 more)

### Community 141 - "server/orgs.ts"
Cohesion: 0.09
Nodes (29): ActionResult, actorOf(), blocked(), copyInviteLink(), INVITE, INVITE_ERRORS, inviteLink(), InviteLinkView (+21 more)

### Community 142 - "human-form.tsx"
Cohesion: 0.25
Nodes (9): respondAction(), RespondFormState, Choices(), HumanForm(), OpenRequest, Question, answersFromForm(), OTHER_CHOICE (+1 more)

### Community 143 - "org-admin.test.ts"
Cohesion: 0.11
Nodes (20): handle, connect(), DbHandle, migrate(), migrateUpTo(), MIGRATIONS, SampleEdge, SampleFlow (+12 more)

### Community 144 - "org-admin.ts"
Cohesion: 0.10
Nodes (27): acceptInvite(), activeRunsOf(), Actor, AnswerResult, changeRole(), CreateOrgResult, declineInvite(), DeleteOrgResult (+19 more)

### Community 145 - "host-agent/src/nodes.ts"
Cohesion: 0.10
Nodes (26): ClaudeErrorWatch, draftClaudeCommand(), draftDir(), DraftRunnerOptions, registerDraftHandlers(), runDraft(), Running, ADR-0008 (+18 more)

### Community 146 - "result"
Cohesion: 0.17
Nodes (10): Example, report.json format, 1. Get the build script, 2. Collect the results, 3. Write report.json, 4. Build, 5. Check it in a browser, 6. Publish (+2 more)

### Community 147 - "core/src/flow-history.ts"
Cohesion: 0.13
Nodes (21): SnapshotView, Considered Options, Flow history is a full snapshot per change, kept forever, describeChange(), describeChanges(), diffFlow(), FLOW_VERSION_KINDS, FlowChange (+13 more)

### Community 148 - "validateFlow"
Cohesion: 0.13
Nodes (21): 10. Acceptance tests, 10. Slices, 1. Scope, 2. Flows page, 3. Canvas editor (FLW-3 … FLW-6), 4. Node library (FLW-1, FLW-9, FLW-10), 5. Flow edit lock (FLW-7), 6. Slots, limits and the queue (POD-2, POD-3, POD-6) (+13 more)

### Community 149 - "messages.ts"
Cohesion: 0.14
Nodes (16): doctorReport, envelopeShape, parseEnvelope(), ParseResult, CloseCode, CONTROL_TYPES, ControlType, isMessageType() (+8 more)

### Community 150 - "pairings.test.ts"
Cohesion: 0.17
Nodes (14): handlePairing(), json(), PairingHttpOptions, readBody(), ADR-0006, ADR-0007, pendingCode(), createPairing() (+6 more)

### Community 151 - "db/src/index.ts"
Cohesion: 0.10
Nodes (15): setUp(), withRun(), GitHubAccess, ADR-0010, ADR-0013, schema, membershipIn(), githubAccess (+7 more)

### Community 152 - "settings/forms.tsx"
Cohesion: 0.23
Nodes (14): deleteAction(), leaveAction(), renameAction(), SettingsState, ADR-0013, DeleteOrg(), LeaveOrg(), RenameForm() (+6 more)

### Community 153 - "can"
Cohesion: 0.15
Nodes (15): viewSettings(), ADMIN_ACTIONS, can(), isValidOrgSlug(), MEMBER_ACTIONS, ORG_ACTIONS, ORG_ROLES, ORG_SLUG_MAX (+7 more)

### Community 154 - "flow-drafts.ts"
Cohesion: 0.12
Nodes (6): Draft, FlowDraftsOptions, Job, Purpose, ADR-0008, ADR-0013

### Community 155 - "web/test/access.test.ts"
Cohesion: 0.16
Nodes (9): operators, sessionFor(), AccessDeps, member(), operators, signInWithCookie(), Task 3: Memberships and sign-in, endMemberAccess() (+1 more)

### Community 156 - "The whole app is self-hosted on the Pod Host and reached over Tailscale"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The whole app is self-hosted on the Pod Host and reached over Tailscale

### Community 157 - "ref_node_crypto"
Cohesion: 0.15
Nodes (11): buildId, bundle, dist, manifest, ADR-0007, root, versionMatch, createGatewayTicket() (+3 more)

### Community 158 - "runs/page.tsx"
Cohesion: 0.07
Nodes (43): ACTIONS, AFTER, area(), AuditPage(), clock, dayKey, dayLabel, detailPairs() (+35 more)

### Community 159 - "markdown-text.tsx"
Cohesion: 0.33
Nodes (12): CODE_LIKE, ExpandedText(), formatForReading(), isLongText(), LONG_TEXT_CHARS, LONG_TEXT_LINES, MarkdownBody(), MarkdownText() (+4 more)

### Community 160 - "protocol.test.ts"
Cohesion: 0.19
Nodes (10): BrowserEvent, browserRequest, BrowserRequest, NOTIFY_KINDS, notifyEvent, NotifyEvent, parseBrowserMessage(), ADR-0008 (+2 more)

### Community 162 - "Member"
Cohesion: 0.20
Nodes (9): Clauderon v1 — milestone specs, Definition of done for every slice, Naming, Repository layout, Requirement coverage, Shared conventions, Slices, The test seam (spec Q1) (+1 more)

### Community 163 - "Review Focus"
Cohesion: 0.22
Nodes (10): Decisions (the spec), Global Constraints, Organizations, plan A: tenancy foundation — Implementation Plan, Phase 1 at a glance (four plans, one branch and PR series each), Review Focus, Task 1: Role rules and slugs in core, Task 2: Schema and migrations, Task 8: Record the decision (+2 more)

### Community 164 - "Contributing"
Cohesion: 0.20
Nodes (10): Branches, Commits, Configuration and secrets, Contributing, Pull requests, Release notes, Releases, Repo graph for Claude (+2 more)

### Community 165 - "node-inspector.tsx"
Cohesion: 0.31
Nodes (7): Attempt, callLabel(), Inspected, NodeInspector(), SEGMENTS, Stat(), tokens()

### Community 166 - "LogRetention"
Cohesion: 0.29
Nodes (3): LogRetention, clearTurnTargetsBefore(), deleteLogChunksBefore()

### Community 168 - "Web app endpoints"
Cohesion: 0.29
Nodes (7): Agent distribution (public, no secrets), `GET /api/agent-config`, `GET /api/auth/*`, `POST /api/auth/*`, `GET /api/gateway-ticket`, `GET /pair?code=<code>`, `GET /session-ended`, Web app endpoints

### Community 169 - "Spike M0-02: Claude Code headless in the Pod image"
Cohesion: 0.40
Nodes (4): Findings, Goal, Spike M0-02: Claude Code headless in the Pod image, Steps

### Community 170 - "limits.ts"
Cohesion: 0.38
Nodes (5): checkSlots(), MAX_SLOTS, queuePositions(), SlotsCheck, ADR-0006

### Community 171 - "agent.mjs/route.ts"
Cohesion: 0.50
Nodes (4): dynamic, GET(), ADR-0007, agentBundle()

### Community 172 - "ticket-status.test.ts"
Cohesion: 0.50
Nodes (4): RunForStatus, at(), open, real()

### Community 173 - "Organizations are the tenant boundary"
Cohesion: 0.50
Nodes (3): Considered Options, Organizations are the tenant boundary, Rollout

## Knowledge Gaps
- **134 isolated node(s):** `ADR-0008`, `ADR-0008`, `ADR-0013`, `ADR-0013`, `ADR-0006` (+129 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1475 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `gateway/test/m3.test.ts`, `agent-install.ts`, `host-agent/src/main.ts`, `flow-canvas.tsx`, `(app)/layout.tsx`, `library-view.ts`, `FakeClock`, `human-form.tsx`, `machines/[id]/page.tsx`, `org-admin.test.ts`, `claude.ts`, `core/src/flow-history.ts`, `validateFlow`, `service.ts`, `fakes.ts`, `package.json`, `flow-drafts.ts`, `pair.ts`, `FakeGitHub`, `web/test/access.test.ts`, `flow-file.ts`, `build-flow.tsx`, `can`, `markdown-text.tsx`, `tickets.ts`, `run.ts`, `protocol.test.ts`, `tour-provider.tsx`, `live-hub.ts`, `limits.ts`, `react`, `ticket-status.test.ts`, `attachments.ts`, `run-flow-diagram.tsx`, `server/flows.ts`, `flow-editor.tsx`, `src/flows.ts`, `build.ts`, `flows/actions.ts`, `server.test.ts`, `runner.ts`, `m1.test.ts`, `ref_node_path`, `agent.ts`, `runner.ts`, `core/src/index.ts`, `flow.ts`, `gateway/test/m3.test.ts`, `pairings.test.ts`, `state-pill.tsx`, `db/src/index.ts`, `disk.ts`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `deps()` (e.g. with `web/test/access.test.ts` and `web/test/flow-history.test.ts`) actually correct?**
  _`deps()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0008`, `ADR-0008`, `ADR-0013` to the rest of the system?**
  _134 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `gateway/test/m3.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09243697478991597 - nodes in this community are weakly interconnected._
- **Why does `deps()` connect `deps` to `(app)/layout.tsx`, `library-view.ts`, `machines/[id]/page.tsx`, `human-form.tsx`, `org-admin.test.ts`, `FakeGitHub`, `web/test/access.test.ts`, `runs/page.tsx`, `server/library.ts`, `revalidateOrg`, `react`, `server/flows.ts`, `flows/actions.ts`, `Link`, `m1.test.ts`, `org-switcher.tsx`, `requireOrg`, `server/runtime.ts`, `gateway/test/m3.test.ts`, `state-pill.tsx`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `src/access.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1402116402116402 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `web/package.json`, `flow-canvas.tsx`, `(app)/layout.tsx`, `library-view.ts`, `machines/[id]/page.tsx`, `human-form.tsx`, `settings/forms.tsx`, `flow-drafts.ts`, `build-flow.tsx`, `runs/page.tsx`, `markdown-text.tsx`, `tour-provider.tsx`, `deps`, `node-inspector.tsx`, `revalidateOrg`, `run-flow-diagram.tsx`, `flow-editor.tsx`, `flows/actions.ts`, `Link`, `ref_node_path`, `org-switcher.tsx`, `requireOrg`, `run-live.tsx`, `server/runtime.ts`, `state-pill.tsx`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._