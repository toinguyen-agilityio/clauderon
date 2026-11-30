# Graph Report - 4b876b8b-3dde-4654-bf5c-d77b42edd741  (2026-11-30)

## Corpus Check
- 487 files · ~431,438 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 5, .css 3, .example 2)

## Summary
- 3734 nodes · 10106 edges · 173 communities (156 shown, 17 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 295 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9e510ca6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- server/runs.ts
- src/access.ts
- RunEngine
- agent-install.ts
- src/runs.ts
- Payload
- Changelog
- host-agent/src/main.ts
- web/package.json
- flow-canvas.tsx
- env
- (app)/layout.tsx
- library-view.ts
- FakeAgent
- machines/page.tsx
- check
- machine-link.ts
- claude.ts
- host-agent/package.json
- build-report.mjs
- server/machines.ts
- service.ts
- fakes.ts
- package.json
- notifications-live.tsx
- pair.ts
- server/github.ts
- flow-file.ts
- flow-node.tsx
- build-flow.tsx
- gateway-commands.ts
- run.ts
- tickets.ts
- recordAudit
- gateway/package.json
- tour-provider.tsx
- projects/page.tsx
- services
- live-hub.ts
- Clauderon — Requirements v1 (final)
- M1 — Walking skeleton
- machines/actions.ts
- Agent
- machines/[id]/page.tsx
- Web app endpoints
- copy.ts
- run-flow-diagram.tsx
- db/src/schema.ts
- devDependencies
- README.md
- server/flows.ts
- flow-editor.tsx
- features/package.json
- src/flows.ts
- testing/package.json
- ref_node_path
- deploy.sh
- Architecture overview
- compilerOptions
- Database schema and migration guide
- steps
- flows/actions.ts
- protocol/src/index.ts
- audit/page.tsx
- Deploying Clauderon
- tour-component.test.tsx
- .advance
- m1.test.ts
- environment
- postgres
- server/github-access.ts
- protocol/package.json
- tasks
- health.test.ts
- web/test/m3.test.ts
- flow-drafts.ts
- compose.yml
- run-engine.ts
- core/package.json
- agent.ts
- org-switcher.tsx
- postgres
- react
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
- can
- deps
- flows/page.tsx
- after-pr-merge.mjs
- pnpm-workspace.yaml
- { GET, POST }
- LinkSocket
- ListSkeleton
- flow.ts
- workspace.ts
- categories
- gateway/test/m3.test.ts
- databases
- M3 — People in the loop
- Remove Dry-run; keep the editor's Test run
- 3. Day by day
- pull_request_template.md
- cloudflared
- Clauderon at a glance
- normalizeEmail
- server/projects.ts
- Clauderon
- Link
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
- org-admin.test.ts
- AGENTS.md
- Clauderon docs
- server/orgs.ts
- human-form.tsx
- db/src/index.ts
- org-admin.ts
- host-agent/src/nodes.ts
- Steps
- core/src/index.ts
- validateFlow
- messages.ts
- pairings.ts
- gateway/src/main.ts
- requireOrg
- org.ts
- settings/page.tsx
- testing/src/index.ts
- The whole app is self-hosted on the Pod Host and reached over Tailscale
- pair-machine.tsx
- run-live.tsx
- log-retention.ts
- Each Member runs on their own Machine, paired to a public app
- MemorySocket
- Shared conventions
- Review Focus
- Contributing
- LogRetention
- Spike M0-02: Claude Code headless in the Pod image
- limits.ts
- agent-smoke.ts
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
8. `RunEngine` - 43 edges
9. `revalidateOrg()` - 43 edges
10. `recordAudit()` - 43 edges

## Surprising Connections (you probably didn't know these)
- ``/browser?ticket=<ticket>` (browser ⇄ Gateway)` --references--> `attemptId()`  [INFERRED]
  docs/api.md → apps/gateway/test/log-retention.test.ts
- `Architecture` --references--> `System`  [INFERRED]
  CLAUDE.md → apps/host-agent/src/system.ts
- ``POST /api/flows/{id}/start`` --references--> `startFromForm()`  [INFERRED]
  docs/api.md → apps/web/src/server/start.ts
- `9. Seeds (FLW-8)` --references--> `validateFlow()`  [INFERRED]
  docs/specs/m0-foundations.md → packages/core/src/flow.ts
- `4.2 Run engine (RUN-2, RUN-3, RUN-16)` --references--> `nextNode()`  [INFERRED]
  docs/specs/m1-walking-skeleton.md → packages/core/src/run.ts

## Import Cycles
- 2-file cycle: `packages/db/src/flow-history.ts -> packages/db/src/flows.ts -> packages/db/src/flow-history.ts`

## Communities (173 total, 17 thin omitted)

### Community 0 - "server/runs.ts"
Cohesion: 0.06
Nodes (57): CancelOutcome, cancelRunAs(), InspectedAttempt, inspectorOf(), isUuid(), NeedsYouItem, NOTIFY_OF_DECISION, notifyStarter() (+49 more)

### Community 1 - "src/access.ts"
Cohesion: 0.11
Nodes (31): checkGoogleSignIn(), clauderonAdapter(), orNull(), toUser(), member(), operators, signInWithCookie(), AuditInput (+23 more)

### Community 2 - "RunEngine"
Cohesion: 0.18
Nodes (7): RunEngine, getMachine(), getRunContext(), moveRun(), runningRuns(), runsOfMachine(), updateRun()

### Community 3 - "agent-install.ts"
Cohesion: 0.16
Nodes (18): server, dynamic, GET(), ADR-0006, dynamic, GET(), ADR-0006, PairSteps() (+10 more)

### Community 4 - "src/runs.ts"
Cohesion: 0.05
Nodes (43): ApproveSubject, GrillAnswers, GrillQuestion, HumanResponse, TurnsSubject, AttachmentInfo, markAttachmentsDelivered(), NewAttachment (+35 more)

### Community 5 - "Payload"
Cohesion: 0.08
Nodes (23): createGateway(), Gateway, GatewayOptions, HEARTBEAT_TIMEOUT_MS, MachineWatch, MachineWatchOptions, MachineService, MachineServiceOptions (+15 more)

### Community 6 - "Changelog"
Cohesion: 0.05
Nodes (42): [0.10.0] - 2026-11-26, [0.11.0] - 2026-11-26, [0.12.0] - 2026-11-27, [0.1.0] - 2026-11-20, [0.2.0] - 2026-11-20, [0.3.0] - 2026-11-23, [0.4.0] - 2026-11-24, [0.5.0] - 2026-11-24 (+34 more)

### Community 7 - "host-agent/src/main.ts"
Cohesion: 0.09
Nodes (42): registerDraftHandlers(), findBash(), localSystem(), checkLogins(), agentBinDir(), ask(), [command = "run", ...args], doctorCommand() (+34 more)

### Community 8 - "web/package.json"
Cohesion: 0.10
Nodes (27): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, driver.js@^1.14.0, next@^16.4.6, next-auth@5.0.0-beta.32, react@^19.3.1 (+19 more)

### Community 9 - "flow-canvas.tsx"
Cohesion: 0.12
Nodes (36): boundsOf(), centerOn(), clampZoom(), edgePath(), FAR_ZOOM, fitBounds(), intersects(), MAX_ZOOM (+28 more)

### Community 10 - "env"
Cohesion: 0.10
Nodes (20): env, if, runs-on, steps, GH_TOKEN, PR, PR_BODY, REPO (+12 more)

### Community 11 - "(app)/layout.tsx"
Cohesion: 0.06
Nodes (41): AccessDeniedPage(), dynamic, needsYouAction(), AppLayout(), jetbrains, metadata, roboto, dynamic (+33 more)

### Community 12 - "library-view.ts"
Cohesion: 0.11
Nodes (40): kindIcon(), NodeLibrary(), Signature(), ImportNodes(), LibraryList(), NodeCard(), NodeDialog(), deleteBlocker() (+32 more)

### Community 13 - "FakeAgent"
Cohesion: 0.16
Nodes (6): Clock, systemClock, TimerHandle, FakeAgent, HelloOverrides, Responder

### Community 14 - "machines/page.tsx"
Cohesion: 0.17
Nodes (26): claudeAccountLabel(), DISK_ADVICE, DiskFree, diskFree(), DiskStatus(), formatGb(), LoginChip(), machineName() (+18 more)

### Community 15 - "check"
Cohesion: 0.08
Nodes (25): env, runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL (+17 more)

### Community 16 - "machine-link.ts"
Cohesion: 0.09
Nodes (17): Handler, HeartbeatListener, HelloListener, Link, MachineLinks, MachineLinksOptions, ADR-0006, markAllMachinesDisconnected() (+9 more)

### Community 17 - "claude.ts"
Cohesion: 0.08
Nodes (26): byteSize(), CLAUDE_ARGS, claudeCommand(), ClaudeEvent, ClaudeOptions, Content, firstLine(), inputTokens() (+18 more)

### Community 18 - "host-agent/package.json"
Cohesion: 0.08
Nodes (30): dependencies, @clauderon/core@workspace:*, @clauderon/protocol@workspace:*, dockerode@^5.0.1, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, esbuild@0.28.2 (+22 more)

### Community 19 - "build-report.mjs"
Cohesion: 0.09
Nodes (33): allCases, args, assets, base, css, dataUri(), dims(), errors (+25 more)

### Community 20 - "server/machines.ts"
Cohesion: 0.06
Nodes (44): FlowBuildAvailability, flowBuildAvailability(), approveMyPairing(), ApproveResult, canRemoveMachine(), LookUpResult, MACHINE_NAME_MAX, MachineSettingsInput (+36 more)

### Community 21 - "service.ts"
Cohesion: 0.16
Nodes (25): Exec, installService(), launchdPath(), launchdPlist(), logFile(), SERVICE_LABEL, serviceArgs(), serviceInstalled() (+17 more)

### Community 22 - "fakes.ts"
Cohesion: 0.07
Nodes (16): signalGroup(), ADR-0006, EXEC_ARGS, ExecOptions, OutputListener, ProcessHandle, Signal, DIR (+8 more)

### Community 23 - "package.json"
Cohesion: 0.07
Nodes (31): devDependencies, eslint@^10.15.0, tsx@^4.23.15, turbo@^2.11.11, @types/node@^26.6.6, typescript@~6.0.3, typescript-eslint@^8.72.2, vitest@^5.1.0 (+23 more)

### Community 24 - "notifications-live.tsx"
Cohesion: 0.16
Nodes (22): currentPermission(), NotificationsProvider(), NotificationsToggle(), NotifySetting, Setting, storage(), Toast, ADR-0013 (+14 more)

### Community 25 - "pair.ts"
Cohesion: 0.13
Nodes (18): attachmentDownloader(), checkGateway(), GatewayCheck, skew(), ADR-0007, ADR-0011, httpBase(), pair() (+10 more)

### Community 26 - "server/github.ts"
Cohesion: 0.10
Nodes (13): ApiIssue, ADR-0010, withCachedPullRequests(), pull(), setup(), GitHubReader, Issue, OpenPullRequest (+5 more)

### Community 27 - "flow-file.ts"
Cohesion: 0.13
Nodes (18): Consequences, Considered Options, Flow Drafts run Claude Code on the Member's Machine, outside any Run, buildFlowFile(), ENTRY_KINDS, fail(), FATAL, FLOW_FILE_FORMAT (+10 more)

### Community 28 - "flow-node.tsx"
Cohesion: 0.12
Nodes (23): DraftPreview(), CanvasHandle(), HandleType, FIcon, stroke, acceptsWire(), KIND_LABEL, NodeAction (+15 more)

### Community 29 - "build-flow.tsx"
Cohesion: 0.14
Nodes (17): BuildAvailability, BuildFlow(), Composer(), Draft, EXAMPLES, Phase, ADR-0008, DraftEdge (+9 more)

### Community 30 - "gateway-commands.ts"
Cohesion: 0.06
Nodes (36): ADR-0004, dependencies, @clauderon/core@workspace:*, drizzle-orm@^0.45.4, pg@^8.23.1, devDependencies, drizzle-kit@^0.31.11, @types/pg@^8.23.1 (+28 more)

### Community 31 - "run.ts"
Cohesion: 0.14
Nodes (21): Flow, FlowNode, LibraryNode, AttemptState, AttemptView, holdsSlot(), MachineForSchedule, MOVES (+13 more)

### Community 32 - "tickets.ts"
Cohesion: 0.13
Nodes (30): tourFactsAction(), pageOf(), Paging, compare(), Sort, sortRows(), viewProjects(), viewPullRequests() (+22 more)

### Community 33 - "recordAudit"
Cohesion: 0.19
Nodes (24): exportNodesAction(), saveNodeAction(), copyName(), createMyFlow(), importMyFlow(), cloneMyNode(), CloneNodeOutcome, createMyNode() (+16 more)

### Community 34 - "gateway/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, @types/ws@^8.18.2 (+16 more)

### Community 35 - "tour-provider.tsx"
Cohesion: 0.16
Nodes (17): detectLang(), fill(), stepText(), browserStorage(), Lang, NEW, readTour(), saved (+9 more)

### Community 36 - "projects/page.tsx"
Cohesion: 0.14
Nodes (28): ENABLE_ERRORS, enableAction(), EnableState, loadBranches(), loadRepositories(), removeProjectAction(), removeTokenAction(), saveTokenAction() (+20 more)

### Community 37 - "services"
Cohesion: 0.09
Nodes (23): envVarGroups, envVars, name, fromDatabase, fromGroup, generateValue, key, sync (+15 more)

### Community 38 - "live-hub.ts"
Cohesion: 0.10
Nodes (21): add(), LiveHub, LogLine, send(), ADR-0013, hub(), memberSeesAttempt(), memberSeesRun() (+13 more)

### Community 39 - "Clauderon — Requirements v1 (final)"
Cohesion: 0.07
Nodes (30): 10. Glossary, 11. Related documents, 12. Next steps, 1. Overview, 2. Goals and success measures, 3. Scope, 4.1 Members and Projects, 4.2 Pods (+22 more)

### Community 40 - "M1 — Walking skeleton"
Cohesion: 0.08
Nodes (24): 1. Scope, 2.1 Create my Pod (POD-2), 2.2 Start and Stop (POD-6, part), 2.3 Pods page (POD-4), 2.4 Login checks (POD-5), 2.5 Web terminal (POD-9), 2. Pods, 3.1 Enable a Project (PRJ-1, PRJ-2) (+16 more)

### Community 41 - "machines/actions.ts"
Cohesion: 0.17
Nodes (17): checkLoginsAction(), MachineFormState, setSettingsAction(), SettingsFormState, updateAgentAction(), UpdateFormState, CheckLogins(), Confirmed() (+9 more)

### Community 43 - "machines/[id]/page.tsx"
Cohesion: 0.15
Nodes (19): AutoRefresh(), CmdBox(), DoctorCard(), DOT, looksLikeCommand(), ORDER, ADR-0007, dynamic (+11 more)

### Community 44 - "Web app endpoints"
Cohesion: 0.10
Nodes (20): `/agent` (Agent ⇄ Gateway), Agent distribution (public, no secrets), API documentation, Authentication at a glance, `/browser?ticket=<ticket>` (browser ⇄ Gateway), Error handling conventions, Gateway endpoints, `GET /agent/attachments/{id}` (+12 more)

### Community 45 - "copy.ts"
Cohesion: 0.17
Nodes (15): COPY, Table, buildSteps(), FIX, has(), PlanFacts, PlannedStep, Area (+7 more)

### Community 46 - "run-flow-diagram.tsx"
Cohesion: 0.20
Nodes (13): CanvasEdge, CanvasNode, currentNodeId(), DiagramEdgeState, diagramEdgeStates(), diagramPositions(), DiagramState, diagramState() (+5 more)

### Community 47 - "db/src/schema.ts"
Cohesion: 0.04
Nodes (52): AUDIT_PAGE_SIZE, AuditEntry, AuditFilters, DbHandle, CloneVersionResult, FlowHistoryEntry, FlowVersionRow, RecordVersion (+44 more)

### Community 48 - "devDependencies"
Cohesion: 0.15
Nodes (13): devDependencies, @clauderon/testing@workspace:*, jsdom@^31.0.1, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/react@^19.3.0, @types/react-dom@^19.3.0, @clauderon/testing (+5 more)

### Community 50 - "server/flows.ts"
Cohesion: 0.07
Nodes (42): cloneVersionAction(), restoreVersionAction(), VersionActions(), dynamic, FIELD, FlowVersionPage(), KIND, LinkRow() (+34 more)

### Community 51 - "flow-editor.tsx"
Cohesion: 0.09
Nodes (37): GRID, isTyping(), DEFAULT_NODE, Doc, FlowEditor(), GraphEdge, isMac(), LibraryAnchor (+29 more)

### Community 52 - "features/package.json"
Cohesion: 0.14
Nodes (14): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, build:file (+6 more)

### Community 53 - "src/flows.ts"
Cohesion: 0.09
Nodes (50): EditorData, editorData(), exportMyFlow(), graphOf(), Task 5: Scope Flows and Nodes by Org; samples are read-only, buildVersionSnapshot(), cloneFlowVersion(), copyOfName() (+42 more)

### Community 54 - "testing/package.json"
Cohesion: 0.13
Nodes (18): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, drizzle-orm@^0.45.4, exports, @clauderon/core, @clauderon/db (+10 more)

### Community 55 - "ref_node_path"
Cohesion: 0.08
Nodes (34): buildId, bundle, dist, manifest, ADR-0007, root, versionMatch, ADR-0006 (+26 more)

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

### Community 62 - "protocol/src/index.ts"
Cohesion: 0.07
Nodes (32): handleAttachments(), json(), ADR-0011, BrowserHubOptions, ADR-0008, handlePairing(), json(), PairingHttpOptions (+24 more)

### Community 63 - "audit/page.tsx"
Cohesion: 0.15
Nodes (14): ACTIONS, AFTER, area(), AuditPage(), clock, dayKey, dayLabel, detailPairs() (+6 more)

### Community 64 - "Deploying Clauderon"
Cohesion: 0.14
Nodes (14): 1. Prepare the machine (once), 2. Outside accounts (once), 3. Configure, 4. Start the stack, 5. Publish with a Cloudflare Tunnel, 6. Members pair their Machines, 7. Backups, Deploying Clauderon (+6 more)

### Community 65 - "tour-component.test.tsx"
Cohesion: 0.16
Nodes (4): TakeTourButton(), useTour(), mount(), nav

### Community 66 - ".advance"
Cohesion: 0.17
Nodes (11): RetryContext, nextNode(), FlowSnapshot, SnapshotNode, attachmentsOfRun(), askHuman(), latestAnsweredRound(), attemptsOfRun() (+3 more)

### Community 67 - "m1.test.ts"
Cohesion: 0.10
Nodes (36): enableableRepositories(), parsePullRequestTab(), FlowStartChoice, flowStartDialog(), keysFor(), PullRequestRef, pullRequestStartDialog(), resolveInput() (+28 more)

### Community 68 - "environment"
Cohesion: 0.18
Nodes (13): APP_VERSION, AUTH_URL, DATABASE_URL, GATEWAY_PORT, GATEWAY_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, OPERATOR_EMAILS (+5 more)

### Community 69 - "postgres"
Cohesion: 0.15
Nodes (12): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, name, environment, image, ports, volumes (+4 more)

### Community 70 - "server/github-access.ts"
Cohesion: 0.16
Nodes (17): AppDeps, OrgContext, ADR-0013, Viewer, GitHubAccessDeps, GitHubAccessView, saveGitHubToken(), SaveTokenResult (+9 more)

### Community 71 - "protocol/package.json"
Cohesion: 0.17
Nodes (12): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, lint (+4 more)

### Community 72 - "tasks"
Cohesion: 0.15
Nodes (12): dependsOn, outputs, cache, persistent, $schema, tasks, build, dev (+4 more)

### Community 73 - "health.test.ts"
Cohesion: 0.13
Nodes (15): DoctorInput, memberShell(), mergePaths(), parsePathOutput(), printPathCommand(), refreshToolPath(), shellPath(), ADR-0007 (+7 more)

### Community 74 - "web/test/m3.test.ts"
Cohesion: 0.13
Nodes (36): SESSION_SECRET, attemptId(), setup(), acme(), setup(), cloneMyFlow(), deleteMyFlow(), respondAs() (+28 more)

### Community 75 - "flow-drafts.ts"
Cohesion: 0.09
Nodes (27): Draft, FlowDrafts, FlowDraftsOptions, Job, Purpose, sendEvent(), ADR-0008, ADR-0013 (+19 more)

### Community 76 - "compose.yml"
Cohesion: 0.14
Nodes (13): content, configs, cloudflared, name, name, services, volumes, pgdata (+5 more)

### Community 77 - "run-engine.ts"
Cohesion: 0.13
Nodes (14): MachineBack, RunContext, RunEngineOptions, Sender, ADR-0006, ADR-0011, log(), CONTINUE_PROMPT (+6 more)

### Community 78 - "core/package.json"
Cohesion: 0.20
Nodes (9): exports, name, private, scripts, lint, test, typecheck, type (+1 more)

### Community 79 - "agent.ts"
Cohesion: 0.11
Nodes (12): AgentOptions, BACKOFF_CAP_MS, BACKOFF_START_MS, Handler, HEARTBEAT_MS, MachineFacts, MachineFactsReader, MachineUsage (+4 more)

### Community 80 - "org-switcher.tsx"
Cohesion: 0.15
Nodes (22): react-dom@^19.3.1, acceptAction(), createOrgAction(), declineAction(), OrgFormState, ADR-0013, Invitation, InvitationCard() (+14 more)

### Community 81 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, restart, volumes, postgres

### Community 82 - "react"
Cohesion: 0.13
Nodes (24): copy(), CopyInviteLink(), InviteDialog(), RemoveFromOrg(), RevokeInvite(), ROLE_TEXT, RoleSelect(), dynamic (+16 more)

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
Cohesion: 0.11
Nodes (32): buildGrillAnswerPrompt(), checkAnswers(), CONTEXT_WRITING, FEEDBACK_HEADING, GrillOption, MAX_GRILL_OPTIONS, parseGrillQuestions(), parseOptions() (+24 more)

### Community 93 - "Clauderon"
Cohesion: 0.13
Nodes (15): Architecture, Clauderon, Contributing, Development commands, Documentation, Environment variables, How it works, Key features (+7 more)

### Community 94 - "Troubleshooting guide"
Cohesion: 0.22
Nodes (9): GitHub and Tickets, Local setup, Machines and the Agent, Production, Runs, Sign-in, Still stuck, Troubleshooting guide (+1 more)

### Community 95 - "can"
Cohesion: 0.22
Nodes (13): can(), acceptInvite(), activeRunsOf(), changeRole(), declineInvite(), deleteOrg(), inviteToOrg(), isUuid() (+5 more)

### Community 96 - "deps"
Cohesion: 0.05
Nodes (77): dynamic, GET(), ADR-0006, dynamic, POST(), ADR-0011, ADR-0013, dynamic (+69 more)

### Community 97 - "flows/page.tsx"
Cohesion: 0.29
Nodes (9): FlowsTabs(), ImportFlow(), LibraryPage(), NewFlow(), dynamic, FlowsPage(), Tab, Tabs() (+1 more)

### Community 103 - "ListSkeleton"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), ListSkeleton()

### Community 104 - "flow.ts"
Cohesion: 0.09
Nodes (33): 7. Dry-run (removed), byCanvas(), compare(), ConnectResult, cycleEdges(), FlowEdge, groupOutgoing(), isEntryKind() (+25 more)

### Community 105 - "workspace.ts"
Cohesion: 0.06
Nodes (38): CLOCK_SKEW_MS, firstLine(), fixFor(), Platform, runDoctor(), ADR-0007, detached(), checkClaude() (+30 more)

### Community 106 - "categories"
Cohesion: 0.40
Nodes (4): labels, title, changelog, categories

### Community 107 - "gateway/test/m3.test.ts"
Cohesion: 0.12
Nodes (24): answerWith(), acme(), failThenRetry(), nodeStates(), openRequest(), Script, scriptPlanAndDeliver(), Sent (+16 more)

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

### Community 115 - "normalizeEmail"
Cohesion: 0.38
Nodes (3): BrowserHub, normalizeEmail(), invitationsFor()

### Community 116 - "server/projects.ts"
Cohesion: 0.10
Nodes (33): EnableRepositoryResult, lastAttempt, mapLimit(), pullFromGitHub(), refreshPullRequest(), SyncResult, ADR-0013, Task 4: Scope Projects, Tickets and the GitHub token by Org (+25 more)

### Community 117 - "Clauderon"
Cohesion: 0.22
Nodes (9): Agent skills, Architecture, Clauderon, Commands, Contributing, Domain docs, Issue tracker, Next.js (+1 more)

### Community 118 - "Link"
Cohesion: 0.06
Nodes (73): loadPullRequestStartDialog(), startPullRequestsAction(), dynamic, PullRequestsPage(), Search, PullRequestListRow, PullRequestTable(), selectable() (+65 more)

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
Cohesion: 0.47
Nodes (4): CRITICAL_DISK_GB, DiskState, diskState(), LOW_DISK_GB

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

### Community 137 - "org-admin.test.ts"
Cohesion: 0.27
Nodes (7): Actor, createOrg(), invitationByToken(), asActor(), orgWithOwner(), person(), ADR-0013

### Community 141 - "server/orgs.ts"
Cohesion: 0.11
Nodes (18): ActionResult, INVITE, INVITE_ERRORS, InviteLinkView, InviteOutcome, MEMBER_SORTS, memberSortKeys, MembersPageView (+10 more)

### Community 142 - "human-form.tsx"
Cohesion: 0.28
Nodes (8): respondAction(), RespondFormState, Choices(), HumanForm(), OpenRequest, Question, answersFromForm(), OTHER_CHOICE

### Community 143 - "db/src/index.ts"
Cohesion: 0.13
Nodes (20): handle, connect(), Db, schema, migrate(), migrateUpTo(), MIGRATIONS, MAX_PENDING_PAIRINGS (+12 more)

### Community 144 - "org-admin.ts"
Cohesion: 0.09
Nodes (25): AnswerResult, CreateOrgResult, DeleteOrgResult, ENDED, hasNoOrg(), Invitation, invitationColumns, INVITE (+17 more)

### Community 145 - "host-agent/src/nodes.ts"
Cohesion: 0.09
Nodes (27): ClaudeErrorWatch, claudeResult(), draftClaudeCommand(), draftDir(), DraftRunnerOptions, runDraft(), Running, ADR-0008 (+19 more)

### Community 146 - "Steps"
Cohesion: 0.17
Nodes (10): Example, report.json format, 1. Get the build script, 2. Collect the results, 3. Write report.json, 4. Build, 5. Check it in a browser, 6. Publish (+2 more)

### Community 147 - "core/src/index.ts"
Cohesion: 0.07
Nodes (36): SnapshotView, snapshotView(), Considered Options, Flow history is a full snapshot per change, kept forever, describeChange(), diffFlow(), FLOW_VERSION_KINDS, FlowChange (+28 more)

### Community 148 - "validateFlow"
Cohesion: 0.18
Nodes (14): 10. Acceptance tests, 10. Slices, 1. Scope, 2. Flows page, 3. Canvas editor (FLW-3 … FLW-6), 4. Node library (FLW-1, FLW-9, FLW-10), 5. Flow edit lock (FLW-7), 6. Slots, limits and the queue (POD-2, POD-3, POD-6) (+6 more)

### Community 149 - "messages.ts"
Cohesion: 0.15
Nodes (13): doctorReport, envelopeShape, ParseResult, CONTROL_TYPES, ControlType, messageSchemas, MessageType, ADR-0006 (+5 more)

### Community 150 - "pairings.ts"
Cohesion: 0.14
Nodes (14): PAIRING_ALPHABET, PAIRING_CODE_LENGTH, PAIRING_TTL_MS, ADR-0006, MACHINE_DEFAULT_SLOTS, ApprovePairingResult, CreatePairingResult, newCode() (+6 more)

### Community 151 - "gateway/src/main.ts"
Cohesion: 0.22
Nodes (7): databaseUrl, { db }, gateway, port, sessionSecret, ADR-0010, listenMemberRevoked()

### Community 152 - "requireOrg"
Cohesion: 0.11
Nodes (35): createFlowAction(), importFlowAction(), saveFlowAction(), cloneNodeAction(), deleteNodeAction(), importNodesAction(), copyLinkAction(), inviteAction() (+27 more)

### Community 153 - "org.ts"
Cohesion: 0.17
Nodes (14): Task 1: Role rules and slugs in core, ADMIN_ACTIONS, isValidOrgSlug(), MEMBER_ACTIONS, NOBODY, ORG_ACTIONS, ORG_ROLES, ORG_SLUG_MAX (+6 more)

### Community 154 - "settings/page.tsx"
Cohesion: 0.33
Nodes (8): DeleteOrg(), LeaveOrg(), RenameForm(), dynamic, SettingsPage(), ADR-0013, viewSettings(), orgSummary()

### Community 155 - "testing/src/index.ts"
Cohesion: 0.14
Nodes (15): open(), operators, sessionFor(), setup(), flusher(), newGateway(), restartGateway(), startGateway() (+7 more)

### Community 156 - "The whole app is self-hosted on the Pod Host and reached over Tailscale"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The whole app is self-hosted on the Pod Host and reached over Tailscale

### Community 157 - "pair-machine.tsx"
Cohesion: 0.47
Nodes (5): lookUpPairingAction(), PairFormState, osLabel(), PairMachine(), ADR-0006

### Community 158 - "run-live.tsx"
Cohesion: 0.07
Nodes (53): dynamic, FlowHistoryPage(), dynamic, KIND, NeedsYouPage(), urgency(), RetryFormState, CancelRun() (+45 more)

### Community 159 - "log-retention.ts"
Cohesion: 0.50
Nodes (3): LOG_RETENTION_DAYS, LogRetentionOptions, clearTurnTargetsBefore()

### Community 160 - "Each Member runs on their own Machine, paired to a public app"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Each Member runs on their own Machine, paired to a public app

### Community 161 - "MemorySocket"
Cohesion: 0.21
Nodes (3): Connector, FakeGateway, MemorySocket

### Community 162 - "Shared conventions"
Cohesion: 0.25
Nodes (8): Clauderon v1 — milestone specs, Definition of done for every slice, Naming, Repository layout, Requirement coverage, Shared conventions, Slices, The test seam (spec Q1)

### Community 163 - "Review Focus"
Cohesion: 0.22
Nodes (10): Decisions (the spec), Global Constraints, Organizations, plan A: tenancy foundation — Implementation Plan, Phase 1 at a glance (four plans, one branch and PR series each), Review Focus, Task 2: Schema and migrations, Task 3: Memberships and sign-in, Task 8: Record the decision (+2 more)

### Community 164 - "Contributing"
Cohesion: 0.20
Nodes (10): Branches, Commits, Configuration and secrets, Contributing, Pull requests, Release notes, Releases, Repo graph for Claude (+2 more)

### Community 169 - "Spike M0-02: Claude Code headless in the Pod image"
Cohesion: 0.40
Nodes (4): Findings, Goal, Spike M0-02: Claude Code headless in the Pod image, Steps

### Community 170 - "limits.ts"
Cohesion: 0.40
Nodes (3): checkSlots(), SlotsCheck, ADR-0006

### Community 171 - "agent-smoke.ts"
Cohesion: 0.10
Nodes (16): agent, doctor, env, home, nodeVersion, problems, report, ADR-0007 (+8 more)

### Community 172 - "ticket-status.test.ts"
Cohesion: 0.50
Nodes (4): RunForStatus, at(), open, real()

### Community 173 - "Organizations are the tenant boundary"
Cohesion: 0.50
Nodes (3): Considered Options, Organizations are the tenant boundary, Rollout

## Knowledge Gaps
- **135 isolated node(s):** `ADR-0011`, `ADR-0008`, `ADR-0008`, `ADR-0013`, `ADR-0013` (+130 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1404 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `db/src/index.ts` to `server/runs.ts`, `src/access.ts`, `agent-install.ts`, `host-agent/src/main.ts`, `flow-canvas.tsx`, `org-admin.test.ts`, `(app)/layout.tsx`, `library-view.ts`, `human-form.tsx`, `machines/page.tsx`, `claude.ts`, `host-agent/src/nodes.ts`, `core/src/index.ts`, `service.ts`, `fakes.ts`, `package.json`, `notifications-live.tsx`, `pair.ts`, `server/github.ts`, `testing/src/index.ts`, `flow-file.ts`, `build-flow.tsx`, `run-live.tsx`, `run.ts`, `org.ts`, `tour-provider.tsx`, `live-hub.ts`, `limits.ts`, `ticket-status.test.ts`, `copy.ts`, `run-flow-diagram.tsx`, `flow-editor.tsx`, `src/flows.ts`, `ref_node_path`, `flows/actions.ts`, `protocol/src/index.ts`, `tour-component.test.tsx`, `m1.test.ts`, `health.test.ts`, `web/test/m3.test.ts`, `flow-drafts.ts`, `react`, `runner.ts`, `flow.ts`, `gateway/test/m3.test.ts`, `server/projects.ts`, `Link`, `disk.ts`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `deps()` (e.g. with `web/test/access.test.ts` and `web/test/flow-history.test.ts`) actually correct?**
  _`deps()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0011`, `ADR-0008`, `ADR-0008` to the rest of the system?**
  _135 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `server/runs.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.057692307692307696 - nodes in this community are weakly interconnected._
- **Why does `esbuild` connect `host-agent/package.json` to `ref_node_path`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `src/access.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `web/package.json`, `flow-canvas.tsx`, `(app)/layout.tsx`, `library-view.ts`, `human-form.tsx`, `machines/page.tsx`, `requireOrg`, `notifications-live.tsx`, `flow-node.tsx`, `build-flow.tsx`, `pair-machine.tsx`, `run-live.tsx`, `tour-provider.tsx`, `projects/page.tsx`, `machines/actions.ts`, `machines/[id]/page.tsx`, `run-flow-diagram.tsx`, `server/flows.ts`, `flow-editor.tsx`, `flows/actions.ts`, `audit/page.tsx`, `org-switcher.tsx`, `deps`, `Link`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._