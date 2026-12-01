# Graph Report - 558c5721-8561-4ce7-8804-8e22d0815fe6  (2026-12-01)

## Corpus Check
- 509 files · ~464,994 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: (none) 5, .css 3, .example 2)

## Summary
- 3972 nodes · 10623 edges · 171 communities (160 shown, 11 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 307 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3b7e7d5f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- inspector.ts
- protocol/src/index.ts
- RunEngine
- [versionId]/page.tsx
- org-switcher.tsx
- db/src/schema.ts
- Changelog
- host-agent/src/main.ts
- dependencies
- flow-canvas.tsx
- env
- (app)/layout.tsx
- library-view.ts
- FakeAgent
- machines/[id]/page.tsx
- check
- machine-link.ts
- tickets/page.tsx
- host-agent/package.json
- server/github-access.ts
- agent-install.ts
- service.ts
- fakes.ts
- package.json
- notifications-live.tsx
- ref_node_crypto
- server/github.ts
- flow-file.ts
- update.ts
- run-flow-diagram.tsx
- db/package.json
- M2 — Flows and scheduling
- m1.test.ts
- recordAudit
- gateway/package.json
- tour-provider.tsx
- deps
- services
- live-hub.ts
- Clauderon — Requirements v1 (final)
- M1 — Walking skeleton
- with
- Agent
- release-signing.test.ts
- Web app endpoints
- flow-node.tsx
- flow-editor.tsx
- db/src/machines.ts
- web/package.json
- README.md
- build-flow.tsx
- server/access.ts
- features/package.json
- src/flows.ts
- testing/package.json
- ref_node_path
- deploy.sh
- Architecture overview
- compilerOptions
- Database schema and migration guide
- steps
- flows-list.tsx
- gateway/src/main.ts
- server/machines.ts
- Deploying Clauderon
- gateway/test/m3.test.ts
- server/runs.ts
- flow.ts
- environment
- postgres
- server/flows.ts
- protocol/package.json
- tasks
- doctor.ts
- build-report.mjs
- settings/actions.ts
- compose.yml
- org-link.tsx
- core/package.json
- agent.ts
- start.ts
- postgres
- agent-signed-check.yml
- M4 — Refinement and release
- Deployment guide
- web
- gateway
- backup.sh
- migrate
- healthcheck
- build
- Installation guide
- db/src/human.ts
- Clauderon
- Troubleshooting guide
- server.test.ts
- gateway-ticket/route.ts
- org.ts
- after-pr-merge.mjs
- pnpm-workspace.yaml
- { GET, POST }
- claude.ts
- ListSkeleton
- src/library.ts
- workspace.ts
- categories
- web/test/m3.test.ts
- release-signing.mjs
- M3 — People in the loop
- Remove Dry-run; keep the editor's Test run
- 3. Day by day
- pull_request_template.md
- cloudflared
- Clauderon at a glance
- handlers.test.ts
- server/projects.ts
- Clauderon
- Link
- DESIGN.md
- M0 — Foundations
- TurnRecorder
- scripts
- Environment variables
- Issue tracker: GitHub
- Language
- bundle.mjs
- runNode
- Log a bug
- Each Member runs on their own Machine, paired to a public app
- Domain Docs
- log-retention.ts
- Pods push and open pull requests with their own git/gh login
- Flows are typed DAGs without cycles, run one Node at a time
- Pods are per-Member Docker containers on one Pod Host, driven by a Host Agent
- draft-view.ts
- Payload
- AGENTS.md
- databases
- org-admin.ts
- human-form.tsx
- react
- LinkSocket
- host-agent/src/nodes.ts
- Steps
- core/src/index.ts
- flow-drafts.ts
- messages.ts
- audit/page.tsx
- vitest
- server/orgs.ts
- report.js
- run-engine.ts
- run-engine.test.ts
- Spike: forking a Claude session for the next Node (ADR 0015)
- ticket-status.test.ts
- run-live.tsx
- needs-you/page.tsx
- The whole app is self-hosted on the Pod Host and reached over Tailscale
- 0010-the-github-token-is-set-on-the-projects-page.md
- Shared conventions
- OrgRole
- Contributing
- The web app runs on Vercel, with an always-on Gateway for long-lived connections
- ticket-status-after-merge.md
- Spike M0-02: Claude Code headless in the Pod image
- flowChangedSinceRun
- agent-smoke.ts
- Organizations are the tenant boundary

## God Nodes (most connected - your core abstractions)
1. `deps()` - 119 edges
2. `requireOrg` - 91 edges
3. `vitest` - 91 edges
4. `Db` - 66 edges
5. `react` - 64 edges
6. `Link()` - 64 edges
7. `RunEngine` - 47 edges
8. `Icon` - 45 edges
9. `revalidateOrg()` - 43 edges
10. `recordAudit()` - 43 edges

## Surprising Connections (you probably didn't know these)
- ``/browser?ticket=<ticket>` (browser ⇄ Gateway)` --references--> `attemptId()`  [INFERRED]
  docs/api.md → apps/gateway/test/log-retention.test.ts
- `Architecture` --references--> `System`  [INFERRED]
  CLAUDE.md → apps/host-agent/src/system.ts
- ``POST /api/flows/{id}/start`` --references--> `startFromForm()`  [INFERRED]
  docs/api.md → apps/web/src/server/start.ts
- `10. Slices` --references--> `canConnect()`  [INFERRED]
  docs/specs/m2-flows-and-scheduling.md → packages/core/src/flow.ts
- `9. Seeds (FLW-8)` --references--> `validateFlow()`  [INFERRED]
  docs/specs/m0-foundations.md → packages/core/src/flow.ts

## Import Cycles
- 2-file cycle: `packages/db/src/flow-history.ts -> packages/db/src/flows.ts -> packages/db/src/flow-history.ts`

## Communities (171 total, 11 thin omitted)

### Community 0 - "inspector.ts"
Cohesion: 0.09
Nodes (28): inspectorOf(), withCalls(), base, attemptTokens(), BYTES_PER_TOKEN, Call, EDITING_TOOLS, EXPLORING_CALLS (+20 more)

### Community 1 - "protocol/src/index.ts"
Cohesion: 0.09
Nodes (35): BrowserHub, BrowserHubOptions, ADR-0008, operators, sessionFor(), checkGoogleSignIn(), clauderonAdapter(), orNull() (+27 more)

### Community 2 - "RunEngine"
Cohesion: 0.14
Nodes (12): RunEngine, SnapshotNode, attachmentsOfRun(), getMachine(), attemptsOfRun(), finishAttempt(), getRunContext(), moveRun() (+4 more)

### Community 3 - "[versionId]/page.tsx"
Cohesion: 0.13
Nodes (20): cloneVersionAction(), restoreVersionAction(), VersionActions(), dynamic, FIELD, FlowVersionPage(), KIND, LinkRow() (+12 more)

### Community 4 - "org-switcher.tsx"
Cohesion: 0.12
Nodes (25): acceptAction(), createOrgAction(), declineAction(), OrgFormState, ADR-0013, useOrgSwitching(), Invitation, InvitationCard() (+17 more)

### Community 5 - "db/src/schema.ts"
Cohesion: 0.05
Nodes (39): FlowChange, FlowLock, ChangeNodeResult, LibraryRow, ADR-0013, allowlistEntry, artifact, attemptState (+31 more)

### Community 6 - "Changelog"
Cohesion: 0.05
Nodes (42): [0.10.0] - 2026-11-26, [0.11.0] - 2026-11-26, [0.12.0] - 2026-11-27, [0.1.0] - 2026-11-20, [0.2.0] - 2026-11-20, [0.3.0] - 2026-11-23, [0.4.0] - 2026-11-24, [0.5.0] - 2026-11-24 (+34 more)

### Community 7 - "host-agent/src/main.ts"
Cohesion: 0.08
Nodes (47): registerDraftHandlers(), findBash(), localSystem(), signalGroup(), ADR-0006, checkLogins(), agentBinDir(), ask() (+39 more)

### Community 8 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, driver.js@^1.14.0, next@^16.4.6, next-auth@5.0.0-beta.32, react@^19.3.1 (+16 more)

### Community 9 - "flow-canvas.tsx"
Cohesion: 0.14
Nodes (34): boundsOf(), centerOn(), clampZoom(), edgePath(), FAR_ZOOM, fitBounds(), intersects(), MAX_ZOOM (+26 more)

### Community 10 - "env"
Cohesion: 0.10
Nodes (20): env, if, runs-on, steps, GH_TOKEN, PR, PR_BODY, REPO (+12 more)

### Community 11 - "(app)/layout.tsx"
Cohesion: 0.07
Nodes (36): AccessDeniedPage(), dynamic, needsYouAction(), tourFactsAction(), AppLayout(), jetbrains, metadata, roboto (+28 more)

### Community 12 - "library-view.ts"
Cohesion: 0.10
Nodes (43): kindIcon(), NodeLibrary(), Signature(), SignaturePort, ImportNodes(), LibraryList(), NodeCard(), NodeDialog() (+35 more)

### Community 13 - "FakeAgent"
Cohesion: 0.16
Nodes (6): Clock, systemClock, TimerHandle, FakeAgent, HelloOverrides, Responder

### Community 14 - "machines/[id]/page.tsx"
Cohesion: 0.05
Nodes (79): AllowlistPage(), approvePairingAction(), checkLoginsAction(), lookUpPairingAction(), MachineFormState, PairFormState, removeMachineAction(), setSettingsAction() (+71 more)

### Community 15 - "check"
Cohesion: 0.08
Nodes (25): env, runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL (+17 more)

### Community 16 - "machine-link.ts"
Cohesion: 0.10
Nodes (14): Handler, HeartbeatListener, HelloListener, Link, MachineLinks, MachineLinksOptions, ADR-0006, markAllMachinesDisconnected() (+6 more)

### Community 17 - "tickets/page.tsx"
Cohesion: 0.16
Nodes (21): syncTicketsAction(), dynamic, queryOf(), Search, TicketsPage(), FilterLink(), FilterResults(), Filters (+13 more)

### Community 18 - "host-agent/package.json"
Cohesion: 0.08
Nodes (32): dependencies, @clauderon/core@workspace:*, @clauderon/protocol@workspace:*, dockerode@^5.0.1, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, esbuild@0.28.2 (+24 more)

### Community 19 - "server/github-access.ts"
Cohesion: 0.13
Nodes (21): Viewer, appGitHubToken(), canManageGitHubToken(), GitHubAccessDeps, GitHubAccessView, removeGitHubToken(), saveGitHubToken(), SaveTokenResult (+13 more)

### Community 20 - "agent-install.ts"
Cohesion: 0.09
Nodes (37): server, dynamic, GET(), ADR-0006, ADR-0014, dynamic, GET(), ADR-0006 (+29 more)

### Community 21 - "service.ts"
Cohesion: 0.15
Nodes (26): installCommand(), Exec, installService(), launchdPath(), launchdPlist(), logFile(), SERVICE_LABEL, serviceArgs() (+18 more)

### Community 22 - "fakes.ts"
Cohesion: 0.09
Nodes (12): EXEC_ARGS, ExecOptions, OutputListener, ProcessHandle, Signal, DIR, ExecCall, ExecReply (+4 more)

### Community 23 - "package.json"
Cohesion: 0.07
Nodes (31): devDependencies, eslint@^10.15.0, tsx@^4.23.15, turbo@^2.11.11, @types/node@^26.6.6, typescript@~6.0.3, typescript-eslint@^8.72.2, vitest@^5.1.0 (+23 more)

### Community 24 - "notifications-live.tsx"
Cohesion: 0.16
Nodes (22): currentPermission(), NotificationsProvider(), NotificationsToggle(), NotifySetting, Setting, storage(), Toast, ADR-0013 (+14 more)

### Community 25 - "ref_node_crypto"
Cohesion: 0.08
Nodes (29): attachmentDownloader(), checkGateway(), GatewayCheck, skew(), ADR-0007, ADR-0011, httpBase(), pair() (+21 more)

### Community 26 - "server/github.ts"
Cohesion: 0.09
Nodes (16): ApiIssue, fetchJson(), gitHubApi(), request(), ADR-0010, withCachedPullRequests(), pull(), setup() (+8 more)

### Community 27 - "flow-file.ts"
Cohesion: 0.11
Nodes (20): exportMyFlow(), Consequences, Considered Options, Flow Drafts run Claude Code on the Member's Machine, outside any Run, buildFlowFile(), ENTRY_KINDS, fail(), FATAL (+12 more)

### Community 28 - "update.ts"
Cohesion: 0.13
Nodes (16): SignResult, latestAgent(), refuseManifest(), sha256(), ADR-0007, ADR-0014, updateAgent(), UpdateOptions (+8 more)

### Community 29 - "run-flow-diagram.tsx"
Cohesion: 0.19
Nodes (14): CanvasEdge, CanvasNode, currentNodeId(), DiagramEdgeState, diagramEdgeStates(), diagramPositions(), DiagramState, diagramState() (+6 more)

### Community 30 - "db/package.json"
Cohesion: 0.09
Nodes (24): dependencies, @clauderon/core@workspace:*, drizzle-orm@^0.45.4, devDependencies, drizzle-kit@^0.31.11, @types/pg@^8.23.1, exports, ./migrate (+16 more)

### Community 31 - "M2 — Flows and scheduling"
Cohesion: 0.12
Nodes (15): 10. Slices, 1. Scope, 2. Flows page, 4. Node library (FLW-1, FLW-9, FLW-10), 5. Flow edit lock (FLW-7), 6. Slots, limits and the queue (POD-2, POD-3, POD-6), 7. Dry-run (removed), 8. Second Member (A6) (+7 more)

### Community 32 - "m1.test.ts"
Cohesion: 0.12
Nodes (36): pageOf(), Paging, compare(), sortRows(), AppDeps, OrgContext, ADR-0013, canRemoveMachine() (+28 more)

### Community 33 - "recordAudit"
Cohesion: 0.17
Nodes (27): exportNodesAction(), saveNodeAction(), copyName(), createMyFlow(), importMyFlow(), cloneMyNode(), CloneNodeOutcome, createMyNode() (+19 more)

### Community 34 - "gateway/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, @types/ws@^8.18.2 (+16 more)

### Community 35 - "tour-provider.tsx"
Cohesion: 0.07
Nodes (36): COPY, detectLang(), fill(), stepText(), Table, buildSteps(), FIX, has() (+28 more)

### Community 36 - "deps"
Cohesion: 0.07
Nodes (64): dynamic, POST(), ADR-0011, ADR-0013, createFlowAction(), flowActionAction(), saveFlowAction(), FlowPage() (+56 more)

### Community 37 - "services"
Cohesion: 0.09
Nodes (23): envVarGroups, envVars, name, fromDatabase, fromGroup, generateValue, key, sync (+15 more)

### Community 38 - "live-hub.ts"
Cohesion: 0.10
Nodes (22): add(), LiveHub, LogLine, send(), ADR-0013, hub(), memberSeesAttempt(), memberSeesRun() (+14 more)

### Community 39 - "Clauderon — Requirements v1 (final)"
Cohesion: 0.07
Nodes (30): 10. Glossary, 11. Related documents, 12. Next steps, 1. Overview, 2. Goals and success measures, 3. Scope, 4.1 Members and Projects, 4.2 Pods (+22 more)

### Community 40 - "M1 — Walking skeleton"
Cohesion: 0.08
Nodes (24): 1. Scope, 2.1 Create my Pod (POD-2), 2.2 Start and Stop (POD-6, part), 2.3 Pods page (POD-4), 2.4 Login checks (POD-5), 2.5 Web terminal (POD-9), 2. Pods, 3.1 Enable a Project (PRJ-1, PRJ-2) (+16 more)

### Community 41 - "with"
Cohesion: 0.07
Nodes (35): if, permissions, runs-on, steps, AGENT_REQUIRE_PUBLIC_KEY, AGENT_SIGNING_KEY, BRANCH, GITHUB_TOKEN (+27 more)

### Community 42 - "Agent"
Cohesion: 0.16
Nodes (3): Agent, Envelope, ResumeBuffer

### Community 43 - "release-signing.test.ts"
Cohesion: 0.10
Nodes (23): args, previousPath, { privateKey, publicKey }, privatePath, publicPath, repo, root, rotate (+15 more)

### Community 44 - "Web app endpoints"
Cohesion: 0.10
Nodes (20): `/agent` (Agent ⇄ Gateway), Agent distribution (public, no secrets), API documentation, Authentication at a glance, `/browser?ticket=<ticket>` (browser ⇄ Gateway), Error handling conventions, Gateway endpoints, `GET /agent/attachments/{id}` (+12 more)

### Community 45 - "flow-node.tsx"
Cohesion: 0.12
Nodes (20): CanvasHandle(), HandleType, FIcon, stroke, acceptsWire(), KIND_LABEL, NodeAction, NodeRunState (+12 more)

### Community 46 - "flow-editor.tsx"
Cohesion: 0.08
Nodes (41): GRID, CanvasConnection, FlowCanvasHandle, Selection, DEFAULT_NODE, Doc, FlowEditor(), GraphEdge (+33 more)

### Community 47 - "db/src/machines.ts"
Cohesion: 0.07
Nodes (31): PAIRING_ALPHABET, PAIRING_CODE_LENGTH, PAIRING_TTL_MS, ADR-0006, DeleteMachineResult, MACHINE_DEFAULT_SLOTS, MachineFacts, MachineLogins (+23 more)

### Community 48 - "web/package.json"
Cohesion: 0.15
Nodes (17): devDependencies, @clauderon/testing@workspace:*, jsdom@^31.0.1, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/react@^19.3.0, @types/react-dom@^19.3.0, @clauderon/testing (+9 more)

### Community 49 - "README.md"
Cohesion: 0.16
Nodes (6): Releases and the repo graph, Considered Options, Run attachments reach the Machine through the Gateway, stored encrypted until delivered, Triage Labels, Clauderon docs, Decision records

### Community 50 - "build-flow.tsx"
Cohesion: 0.13
Nodes (16): importFlowAction(), BuildAvailability, BuildFlow(), Composer(), Draft, DraftPreview(), EXAMPLES, Phase (+8 more)

### Community 51 - "server/access.ts"
Cohesion: 0.12
Nodes (25): COUNT, dynamic, ADR-0013, WelcomePage(), context(), GoogleSignIn, orgForRequest(), ADR-0013 (+17 more)

### Community 52 - "features/package.json"
Cohesion: 0.14
Nodes (14): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, build:file (+6 more)

### Community 53 - "src/flows.ts"
Cohesion: 0.10
Nodes (47): Task 5: Scope Flows and Nodes by Org; samples are read-only, buildVersionSnapshot(), cloneFlowVersion(), CloneVersionResult, copyOfName(), FlowHistoryEntry, FlowVersionRow, getFlowVersion() (+39 more)

### Community 54 - "testing/package.json"
Cohesion: 0.13
Nodes (18): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, drizzle-orm@^0.45.4, exports, @clauderon/core, @clauderon/db (+10 more)

### Community 55 - "ref_node_path"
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

### Community 61 - "flows-list.tsx"
Cohesion: 0.24
Nodes (16): FlowRowActions(), EMPTY, FlowCard(), FlowsList(), SCOPES, Steps(), deleteRunsNote(), filterFlows() (+8 more)

### Community 62 - "gateway/src/main.ts"
Cohesion: 0.09
Nodes (20): databaseUrl, { db }, gateway, port, sessionSecret, ADR-0010, ADR-0004, pg@^8.23.1 (+12 more)

### Community 63 - "server/machines.ts"
Cohesion: 0.09
Nodes (31): FlowBuildAvailability, flowBuildAvailability(), approveMyPairing(), ApproveResult, lookUpPairing(), LookUpResult, MACHINE_NAME_MAX, MachineSettingsInput (+23 more)

### Community 64 - "Deploying Clauderon"
Cohesion: 0.14
Nodes (14): 1. Prepare the machine (once), 2. Outside accounts (once), 3. Configure, 4. Start the stack, 5. Publish with a Cloudflare Tunnel, 6. Members pair their Machines, 7. Backups, Deploying Clauderon (+6 more)

### Community 65 - "gateway/test/m3.test.ts"
Cohesion: 0.20
Nodes (15): acme(), continuedRun(), failThenRetry(), nodeStates(), openRequest(), Script, scriptPlanAndDeliver(), Sent (+7 more)

### Community 66 - "server/runs.ts"
Cohesion: 0.05
Nodes (62): Sort, CancelOutcome, InspectedAttempt, isUuid(), NeedsYouItem, NOTIFY_OF_DECISION, parseRunFilters(), PULL_REQUEST_SORTS (+54 more)

### Community 67 - "flow.ts"
Cohesion: 0.09
Nodes (39): 10. Acceptance tests, 3. Canvas editor (FLW-3 … FLW-6), ancestorsOf(), byCanvas(), canConnect(), compare(), ConnectResult, continuesSessions() (+31 more)

### Community 68 - "environment"
Cohesion: 0.18
Nodes (13): APP_VERSION, AUTH_URL, DATABASE_URL, GATEWAY_PORT, GATEWAY_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, OPERATOR_EMAILS (+5 more)

### Community 69 - "postgres"
Cohesion: 0.15
Nodes (12): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, name, environment, image, ports, volumes (+4 more)

### Community 70 - "server/flows.ts"
Cohesion: 0.11
Nodes (25): dynamic, Definition, DeleteFlowOutcome, EditorData, editorData(), executionOrder(), FlowHistoryView, FlowVersionView (+17 more)

### Community 71 - "protocol/package.json"
Cohesion: 0.17
Nodes (12): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, lint (+4 more)

### Community 72 - "tasks"
Cohesion: 0.15
Nodes (12): dependsOn, outputs, cache, persistent, $schema, tasks, build, dev (+4 more)

### Community 73 - "doctor.ts"
Cohesion: 0.09
Nodes (22): CLOCK_SKEW_MS, DoctorInput, firstLine(), fixFor(), Platform, runDoctor(), ADR-0007, memberShell() (+14 more)

### Community 74 - "build-report.mjs"
Cohesion: 0.09
Nodes (33): allCases, args, assets, base, css, dataUri(), dims(), errors (+25 more)

### Community 75 - "settings/actions.ts"
Cohesion: 0.17
Nodes (15): deleteAction(), leaveAction(), renameAction(), SettingsState, ADR-0013, DeleteOrg(), LeaveOrg(), RenameForm() (+7 more)

### Community 76 - "compose.yml"
Cohesion: 0.14
Nodes (13): content, configs, cloudflared, name, name, services, volumes, pgdata (+5 more)

### Community 77 - "org-link.tsx"
Cohesion: 0.12
Nodes (21): dynamic, Home(), ADR-0013, OrgProvider(), OrgSlug, ShellSlug, ADR-0013, useOrgSlug() (+13 more)

### Community 78 - "core/package.json"
Cohesion: 0.20
Nodes (9): exports, name, private, scripts, lint, test, typecheck, type (+1 more)

### Community 79 - "agent.ts"
Cohesion: 0.08
Nodes (16): AgentOptions, BACKOFF_CAP_MS, BACKOFF_START_MS, Connector, Handler, HEARTBEAT_MS, MachineFacts, MachineFactsReader (+8 more)

### Community 80 - "start.ts"
Cohesion: 0.09
Nodes (47): FlowStartChoice, flowStartDialog(), keysFor(), PullRequestRef, pullRequestStartDialog(), resolveInput(), startableFlows(), startDialog() (+39 more)

### Community 81 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, restart, volumes, postgres

### Community 82 - "agent-signed-check.yml"
Cohesion: 0.12
Nodes (15): jobs, signed, name, on, pull_request, permissions, contents, branches (+7 more)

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

### Community 92 - "db/src/human.ts"
Cohesion: 0.08
Nodes (35): approved(), ApproveSubject, canLeaveGrill(), checkAnswers(), CONTINUE_PROMPT, FEEDBACK_HEADING, GRILL_CONFIRM_QUESTION, GRILL_CONFIRM_YES (+27 more)

### Community 93 - "Clauderon"
Cohesion: 0.13
Nodes (15): Architecture, Clauderon, Contributing, Development commands, Documentation, Environment variables, How it works, Key features (+7 more)

### Community 94 - "Troubleshooting guide"
Cohesion: 0.22
Nodes (9): GitHub and Tickets, Local setup, Machines and the Agent, Production, Runs, Sign-in, Still stuck, Troubleshooting guide (+1 more)

### Community 95 - "server.test.ts"
Cohesion: 0.07
Nodes (38): handleAttachments(), json(), ADR-0011, handlePairing(), json(), PairingHttpOptions, readBody(), ADR-0006 (+30 more)

### Community 96 - "gateway-ticket/route.ts"
Cohesion: 0.36
Nodes (6): dynamic, GET(), AccessDeps, SESSION_COOKIES, gatewayTicket(), TicketResult

### Community 97 - "org.ts"
Cohesion: 0.18
Nodes (13): ADMIN_ACTIONS, isValidOrgSlug(), MEMBER_ACTIONS, NOBODY, ORG_ACTIONS, ORG_ROLES, ORG_SLUG_MAX, OrgAction (+5 more)

### Community 102 - "claude.ts"
Cohesion: 0.10
Nodes (25): byteSize(), CLAUDE_ARGS, CLAUDE_ENV, claudeCommand(), ClaudeEvent, ClaudeOptions, claudeResult(), Content (+17 more)

### Community 103 - "ListSkeleton"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), ListSkeleton()

### Community 104 - "src/library.ts"
Cohesion: 0.08
Nodes (29): NODE_KINDS, NodeInput, NodeKind, DEFAULT_GRILL_EXIT, GRILL_EXITS, GrillExit, checkNodeDefinition(), CLAUDE_MODELS (+21 more)

### Community 105 - "workspace.ts"
Cohesion: 0.11
Nodes (23): detached(), checkClaude(), CLAUDE_STATUS_SCRIPT, ClaudeLogin, LoginHooks, Logins, parseClaudeStatus(), registerLoginHandlers() (+15 more)

### Community 106 - "categories"
Cohesion: 0.40
Nodes (4): labels, title, changelog, categories

### Community 107 - "web/test/m3.test.ts"
Cohesion: 0.11
Nodes (40): attemptId(), log(), setup(), setup(), cleanGraph(), cloneMyFlow(), deleteMyFlow(), saveMyFlow() (+32 more)

### Community 108 - "release-signing.mjs"
Cohesion: 0.27
Nodes (12): fingerprint(), keyBody(), ADR-0014, readBundle(), sha256(), signBundleDir(), signedText(), verifyManifest() (+4 more)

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

### Community 115 - "handlers.test.ts"
Cohesion: 0.15
Nodes (6): TOKEN_GUIDANCE, NO_FORK, UNKNOWN_SESSION, FakeLink, agentWith(), CLONE

### Community 116 - "server/projects.ts"
Cohesion: 0.09
Nodes (36): EnableRepositoryResult, lastAttempt, mapLimit(), pullFromGitHub(), refreshPullRequest(), syncAllProjects(), SyncResult, ADR-0013 (+28 more)

### Community 117 - "Clauderon"
Cohesion: 0.22
Nodes (9): Agent skills, Architecture, Clauderon, Commands, Contributing, Domain docs, Issue tracker, Next.js (+1 more)

### Community 118 - "Link"
Cohesion: 0.06
Nodes (65): copy(), CopyInviteLink(), InviteDialog(), RemoveFromOrg(), RevokeInvite(), RoleSelect(), dynamic, Invite (+57 more)

### Community 119 - "DESIGN.md"
Cohesion: 0.18
Nodes (10): Colors, Components, Do's and Don'ts, Elevation & Depth, Layout, Motion, Overview, Shapes (+2 more)

### Community 120 - "M0 — Foundations"
Cohesion: 0.12
Nodes (16): 11. Slices, 1. Scope, 2. Configuration, 3. Database schema, 5.1 Flow validator (FLW-4, FLW-5, A3), 5.2 Run state machine (RUN-2 … RUN-9, RUN-16), 5.3 Slot scheduler (POD-3), 5.4 Ticket Status (TIC-6) (+8 more)

### Community 121 - "TurnRecorder"
Cohesion: 0.24
Nodes (6): TurnRecorder, assistant(), line(), record(), usage(), Turn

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

### Community 126 - "bundle.mjs"
Cohesion: 0.17
Nodes (10): buildId, bundle, dist, manifest, ADR-0007, ADR-0014, release, root (+2 more)

### Community 127 - "runNode"
Cohesion: 0.33
Nodes (4): ClaudeErrorWatch, runDraft(), Lines, runNode()

### Community 128 - "Log a bug"
Cohesion: 0.33
Nodes (5): Body, File it, Log a bug, Rules, Title

### Community 129 - "Each Member runs on their own Machine, paired to a public app"
Cohesion: 0.27
Nodes (6): Consequences, Considered Options, Each Member runs on their own Machine, paired to a public app, Consequences, Considered Options, The Agent ships as one bundle with its own Node, and checks its Machine

### Community 130 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 131 - "log-retention.ts"
Cohesion: 0.24
Nodes (5): LOG_RETENTION_DAYS, LogRetention, LogRetentionOptions, clearTurnTargetsBefore(), deleteLogChunksBefore()

### Community 133 - "Pods push and open pull requests with their own git/gh login"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Pods push and open pull requests with their own git/gh login

### Community 134 - "Flows are typed DAGs without cycles, run one Node at a time"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Flows are typed DAGs without cycles, run one Node at a time

### Community 135 - "Pods are per-Member Docker containers on one Pod Host, driven by a Host Agent"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Pods are per-Member Docker containers on one Pod Host, driven by a Host Agent

### Community 136 - "draft-view.ts"
Cohesion: 0.27
Nodes (8): DraftEdge, DraftPlacement, DraftView, layOutDraft(), nodeHeight(), ADR-0008, file, FlowFile

### Community 137 - "Payload"
Cohesion: 0.08
Nodes (20): createGateway(), Gateway, GatewayOptions, HEARTBEAT_TIMEOUT_MS, MachineWatch, MachineWatchOptions, MachineService, MachineServiceOptions (+12 more)

### Community 140 - "databases"
Cohesion: 0.25
Nodes (8): databases, databaseName, ipAllowList, name, plan, postgresMajorVersion, region, user

### Community 141 - "org-admin.ts"
Cohesion: 0.10
Nodes (26): acceptInvite(), activeRunsOf(), Actor, AnswerResult, changeRole(), CreateOrgResult, declineInvite(), DeleteOrgResult (+18 more)

### Community 142 - "human-form.tsx"
Cohesion: 0.21
Nodes (12): respondAction(), RespondFormState, Choices(), HumanForm(), OpenRequest, Question, answersFromForm(), OTHER_CHOICE (+4 more)

### Community 143 - "react"
Cohesion: 0.12
Nodes (30): exportFlowAction(), FlowFormState, loadFlowStartAction(), loadFlowStartChoicesAction(), startFromInputAction(), Choice, INPUT_LABEL, Loaded (+22 more)

### Community 145 - "host-agent/src/nodes.ts"
Cohesion: 0.10
Nodes (22): draftClaudeCommand(), draftDir(), DraftRunnerOptions, Running, ADR-0008, AgentLink, errorText(), Log (+14 more)

### Community 146 - "Steps"
Cohesion: 0.17
Nodes (10): Example, report.json format, 1. Get the build script, 2. Collect the results, 3. Write report.json, 4. Build, 5. Check it in a browser, 6. Publish (+2 more)

### Community 147 - "core/src/index.ts"
Cohesion: 0.12
Nodes (25): SnapshotView, snapshotView(), Considered Options, Flow history is a full snapshot per change, kept forever, describeChange(), describeChanges(), diffFlow(), FLOW_VERSION_KINDS (+17 more)

### Community 148 - "flow-drafts.ts"
Cohesion: 0.10
Nodes (26): Draft, FlowDrafts, FlowDraftsOptions, Job, Purpose, sendEvent(), ADR-0008, ADR-0013 (+18 more)

### Community 149 - "messages.ts"
Cohesion: 0.14
Nodes (15): doctorReport, envelopeShape, ParseResult, CONTROL_TYPES, ControlType, isMessageType(), messageSchemas, MessageType (+7 more)

### Community 150 - "audit/page.tsx"
Cohesion: 0.13
Nodes (17): ACTIONS, AFTER, area(), AuditPage(), clock, dayKey, dayLabel, detailPairs() (+9 more)

### Community 151 - "vitest"
Cohesion: 0.08
Nodes (34): handle, connect(), Db, DbHandle, GitHubAccess, ADR-0010, ADR-0013, schema (+26 more)

### Community 152 - "server/orgs.ts"
Cohesion: 0.08
Nodes (38): copyLinkAction(), inviteAction(), InviteState, removeAction(), revokeAction(), roleAction(), roleOf(), ADR-0013 (+30 more)

### Community 153 - "report.js"
Cohesion: 0.38
Nodes (3): openLb(), show(), step()

### Community 154 - "run-engine.ts"
Cohesion: 0.07
Nodes (52): MachineBack, RunContext, RunEngineOptions, Sender, ADR-0006, ADR-0011, ADR-0015, An Agent Node can continue an earlier Node's Claude session (+44 more)

### Community 155 - "run-engine.test.ts"
Cohesion: 0.13
Nodes (18): open(), answerWith(), setup(), flusher(), newGateway(), restartGateway(), SESSION_SECRET, startGateway() (+10 more)

### Community 156 - "Spike: forking a Claude session for the next Node (ADR 0015)"
Cohesion: 0.29
Nodes (6): Findings, Fork or plain resume, Goal, Spike: forking a Claude session for the next Node (ADR 0015), Steps, Still to check

### Community 157 - "ticket-status.test.ts"
Cohesion: 0.50
Nodes (4): RunForStatus, at(), open, real()

### Community 158 - "run-live.tsx"
Cohesion: 0.10
Nodes (34): FlowsTabs(), dynamic, FlowHistoryPage(), ImportFlow(), NewFlow(), dynamic, FlowsPage(), CancelRun() (+26 more)

### Community 159 - "needs-you/page.tsx"
Cohesion: 0.14
Nodes (24): dynamic, KIND, NeedsYouPage(), urgency(), Input, RetryFromHere(), CODE_LIKE, ExpandedText() (+16 more)

### Community 160 - "The whole app is self-hosted on the Pod Host and reached over Tailscale"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The whole app is self-hosted on the Pod Host and reached over Tailscale

### Community 162 - "Shared conventions"
Cohesion: 0.25
Nodes (8): Clauderon v1 — milestone specs, Definition of done for every slice, Naming, Repository layout, Requirement coverage, Shared conventions, Slices, The test seam (spec Q1)

### Community 163 - "OrgRole"
Cohesion: 0.16
Nodes (14): Decisions (the spec), Global Constraints, Organizations, plan A: tenancy foundation — Implementation Plan, Phase 1 at a glance (four plans, one branch and PR series each), Review Focus, Task 1: Role rules and slugs in core, Task 2: Schema and migrations, Task 3: Memberships and sign-in (+6 more)

### Community 164 - "Contributing"
Cohesion: 0.20
Nodes (10): Branches, Commits, Configuration and secrets, Contributing, Pull requests, Release notes, Releases, Repo graph for Claude (+2 more)

### Community 165 - "The web app runs on Vercel, with an always-on Gateway for long-lived connections"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The web app runs on Vercel, with an always-on Gateway for long-lived connections

### Community 169 - "Spike M0-02: Claude Code headless in the Pod image"
Cohesion: 0.40
Nodes (4): Findings, Goal, Spike M0-02: Claude Code headless in the Pod image, Steps

### Community 170 - "flowChangedSinceRun"
Cohesion: 0.50
Nodes (3): flowChangedSinceRun(), FlowChangeInput, changed()

### Community 171 - "agent-smoke.ts"
Cohesion: 0.07
Nodes (24): agent, doctor, env, fields, home, installedBefore, nodeVersion, problems (+16 more)

### Community 173 - "Organizations are the tenant boundary"
Cohesion: 0.50
Nodes (3): Considered Options, Organizations are the tenant boundary, Rollout

## Knowledge Gaps
- **167 isolated node(s):** `ADR-0011`, `ADR-0008`, `ADR-0008`, `ADR-0013`, `ADR-0013` (+162 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1527 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `inspector.ts`, `protocol/src/index.ts`, `org-switcher.tsx`, `host-agent/src/main.ts`, `draft-view.ts`, `flow-canvas.tsx`, `(app)/layout.tsx`, `library-view.ts`, `human-form.tsx`, `machines/[id]/page.tsx`, `host-agent/src/nodes.ts`, `core/src/index.ts`, `agent-install.ts`, `service.ts`, `fakes.ts`, `package.json`, `notifications-live.tsx`, `ref_node_crypto`, `server/github.ts`, `run-engine.test.ts`, `flow-drafts.ts`, `run-flow-diagram.tsx`, `run-live.tsx`, `needs-you/page.tsx`, `m1.test.ts`, `flow-file.ts`, `run-engine.ts`, `tour-provider.tsx`, `M2 — Flows and scheduling`, `ticket-status.test.ts`, `live-hub.ts`, `flowChangedSinceRun`, `release-signing.test.ts`, `flow-editor.tsx`, `build-flow.tsx`, `src/flows.ts`, `ref_node_path`, `flows-list.tsx`, `server/machines.ts`, `gateway/test/m3.test.ts`, `flow.ts`, `doctor.ts`, `org-link.tsx`, `agent.ts`, `start.ts`, `db/src/human.ts`, `server.test.ts`, `org.ts`, `src/library.ts`, `web/test/m3.test.ts`, `handlers.test.ts`, `server/projects.ts`, `Link`, `TurnRecorder`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `deps()` (e.g. with `web/test/access.test.ts` and `web/test/flow-history.test.ts`) actually correct?**
  _`deps()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0011`, `ADR-0008`, `ADR-0008` to the rest of the system?**
  _167 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `inspector.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09243697478991597 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `[versionId]/page.tsx`, `org-switcher.tsx`, `dependencies`, `flow-canvas.tsx`, `(app)/layout.tsx`, `library-view.ts`, `machines/[id]/page.tsx`, `human-form.tsx`, `tickets/page.tsx`, `audit/page.tsx`, `notifications-live.tsx`, `run-flow-diagram.tsx`, `run-live.tsx`, `needs-you/page.tsx`, `tour-provider.tsx`, `deps`, `flow-node.tsx`, `flow-editor.tsx`, `web/package.json`, `build-flow.tsx`, `flows-list.tsx`, `org-link.tsx`, `Link`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `protocol/src/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08985507246376812 - nodes in this community are weakly interconnected._
- **Why does `Member` connect `flow-drafts.ts` to `protocol/src/index.ts`, `Shared conventions`, `deps`, `Contributing`, `LinkSocket`, `server/access.ts`, `run-engine.test.ts`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._