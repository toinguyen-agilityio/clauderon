# Graph Report - clauderon  (2026-12-01)

## Corpus Check
- 495 files · ~443,187 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .css 3, .example 2)

## Summary
- 3788 nodes · 10290 edges · 178 communities (167 shown, 11 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 336 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e608f018`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- inspector.ts
- core/src/index.ts
- run-engine.ts
- server/flows.ts
- org-switcher.tsx
- node-file.ts
- Needs-you and run pages
- Agent main and CLI
- Web dependencies
- Flow canvas geometry
- env
- (app)/layout.tsx
- Node library UI
- agent-smoke.ts
- machines/page.tsx
- CI workflow
- MachineLinks
- tickets/page.tsx
- Host-agent dependencies
- server/github-access.ts
- agent-install.ts
- Agent service install
- react
- Root tooling
- flow-drafts.ts
- pair.ts
- FakeGitHub
- core/src/index.ts
- health.test.ts
- build-flow.tsx
- db/package.json
- validateFlow
- markdown-text.tsx
- recordAudit
- gateway/package.json
- tour-provider.tsx
- deps
- services
- src/projects.ts
- Clauderon — Requirements v1 (final)
- M1 — Walking skeleton
- agent-dist.ts
- envelope.ts
- history/page.tsx
- flow-node.tsx
- flow-editor.tsx
- flow-editor-model.test.ts
- GitHubReader
- Payload
- README.md
- deps
- server/access.ts
- tickets.ts
- src/flows.ts
- testing/package.json
- bundle.mjs
- deploy.sh
- db/src/schema.ts
- compilerOptions
- server.test.ts
- steps
- flows/page.tsx
- gateway/src/main.ts
- machines/[id]/page.tsx
- Deploying Clauderon
- human-form.tsx
- server/runs.ts
- run.ts
- environment
- postgres
- web/test/m3.test.ts
- protocol/package.json
- tasks
- Agent
- agent.json/route.ts
- settings/forms.tsx
- compose.yml
- app/page.tsx
- core/package.json
- app/layout.tsx
- start.ts
- postgres
- members/page.tsx
- M4 — Refinement and release
- claude.ts
- web
- gateway
- backup.sh
- migrate
- healthcheck
- build
- flow.ts
- runner.ts
- Clauderon
- Contributing
- server.test.ts
- server/runtime.ts
- org.ts
- after-pr-merge.mjs
- pnpm-workspace.yaml
- { GET, POST }
- flow
- 4. Starting Runs
- flow.ts
- ticket-status.test.ts
- categories
- m1.test.ts
- org-link.tsx
- M3 — People in the loop
- gateway/tsconfig.json
- host-agent/tsconfig.json
- CONTRIBUTING.md
- cloudflared
- Clauderon at a glance
- normalizeEmail
- server/projects.ts
- Clauderon
- Link
- DESIGN.md
- M0 — Foundations
- plan.ts
- Contributing guide and team conventions (design)
- core/tsconfig.json
- Issue tracker: GitHub
- Language
- disk.ts
- storage.ts
- Log a bug
- doctor.ts
- Domain Docs
- tour-component.test.tsx
- Pods push and open pull requests with their own git/gh login
- Flows are typed DAGs without cycles, run one Node at a time
- Pods are per-Member Docker containers on one Pod Host, driven by a Host Agent
- The web app runs on Vercel, with an always-on Gateway for long-lived connections
- Each Member runs on their own Machine, paired to a public app
- AGENTS.md
- Clauderon docs
- org-admin.ts
- mask
- ticket-status-after-merge.md
- compilerOptions
- machine-parts.tsx
- Steps
- mask
- LinkSocket
- messages.ts
- runs/page.tsx
- vitest
- server/orgs.ts
- webUrl
- run-attachment.ts
- protocol/src/index.ts
- node-file.ts
- simulate.ts
- run-live.tsx
- markdown-text.tsx
- machines/[id]/page.tsx
- [token]/page.tsx
- report.js
- OrgRole
- Contributing
- The web app runs on Vercel, with an always-on Gateway for long-lived connections
- 5. Domain core (`packages/core`)
- gateway/tsconfig.json
- host-agent/tsconfig.json
- Findings
- core/src/index.ts
- agent-smoke.ts
- core/tsconfig.json
- Organizations are the tenant boundary
- db/tsconfig.json
- features/tsconfig.json
- protocol/tsconfig.json
- testing/tsconfig.json

## God Nodes (most connected - your core abstractions)
1. `deps()` - 119 edges
2. `requireOrg` - 91 edges
3. `vitest` - 88 edges
4. `Db` - 66 edges
5. `react` - 64 edges
6. `Link()` - 64 edges
7. `RunEngine` - 45 edges
8. `Icon` - 45 edges
9. `revalidateOrg()` - 43 edges
10. `recordAudit()` - 43 edges

## Surprising Connections (you probably didn't know these)
- ``POST /api/flows/{id}/start`` --references--> `startFromForm()`  [INFERRED]
  docs/api.md → apps/web/src/server/start.ts
- `9. Seeds (FLW-8)` --references--> `validateFlow()`  [INFERRED]
  docs/specs/m0-foundations.md → packages/core/src/flow.ts
- `7. Dry-run (removed)` --references--> `simulatedOutputs()`  [INFERRED]
  docs/specs/m2-flows-and-scheduling.md → packages/core/src/simulate.ts
- `11. Slices` --references--> `endMemberAccess()`  [INFERRED]
  docs/specs/m0-foundations.md → packages/db/src/access.ts
- `Where migrations run` --references--> `migrate()`  [INFERRED]
  docs/database.md → packages/db/src/migrate.ts

## Import Cycles
- 2-file cycle: `packages/db/src/flow-history.ts -> packages/db/src/flows.ts -> packages/db/src/flow-history.ts`

## Communities (178 total, 11 thin omitted)

### Community 0 - "inspector.ts"
Cohesion: 0.07
Nodes (29): TurnRecorder, assistant(), line(), record(), usage(), base, BYTES_PER_TOKEN, Call (+21 more)

### Community 1 - "core/src/index.ts"
Cohesion: 0.09
Nodes (34): sessionFor(), AccessDeps, checkGoogleSignIn(), clauderonAdapter(), orNull(), toUser(), member(), operators (+26 more)

### Community 2 - "run-engine.ts"
Cohesion: 0.08
Nodes (30): createGateway(), MachineBack, RunContext, RunEngine, RunEngineOptions, Sender, ADR-0006, ADR-0011 (+22 more)

### Community 3 - "server/flows.ts"
Cohesion: 0.08
Nodes (36): dynamic, FIELD, FlowVersionPage(), KIND, LinkRow(), NodeRow(), NodeText(), STATUS (+28 more)

### Community 4 - "org-switcher.tsx"
Cohesion: 0.11
Nodes (27): acceptAction(), createOrgAction(), declineAction(), OrgFormState, ADR-0013, useOrgSwitching(), Invitation, InvitationCard() (+19 more)

### Community 5 - "node-file.ts"
Cohesion: 0.29
Nodes (3): HEARTBEAT_TIMEOUT_MS, MachineWatch, MachineWatchOptions

### Community 6 - "Needs-you and run pages"
Cohesion: 0.05
Nodes (42): [0.10.0] - 2026-11-26, [0.11.0] - 2026-11-26, [0.12.0] - 2026-11-27, [0.1.0] - 2026-11-20, [0.2.0] - 2026-11-20, [0.3.0] - 2026-11-23, [0.4.0] - 2026-11-24, [0.5.0] - 2026-11-24 (+34 more)

### Community 7 - "Agent main and CLI"
Cohesion: 0.09
Nodes (42): MachineFacts, MachineUsageReader, findBash(), localSystem(), agentBinDir(), ask(), [command = "run", ...args], doctorCommand() (+34 more)

### Community 8 - "Web dependencies"
Cohesion: 0.09
Nodes (28): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, driver.js@^1.14.0, next@^16.4.6, next-auth@5.0.0-beta.32, react@^19.3.1 (+20 more)

### Community 9 - "Flow canvas geometry"
Cohesion: 0.12
Nodes (36): boundsOf(), centerOn(), clampZoom(), edgePath(), FAR_ZOOM, fitBounds(), intersects(), MAX_ZOOM (+28 more)

### Community 10 - "env"
Cohesion: 0.10
Nodes (20): env, if, runs-on, steps, GH_TOKEN, PR, PR_BODY, REPO (+12 more)

### Community 11 - "(app)/layout.tsx"
Cohesion: 0.08
Nodes (35): AccessDeniedPage(), dynamic, AppLayout(), dynamic, SignInPage(), STEPS, COUNT, dynamic (+27 more)

### Community 12 - "Node library UI"
Cohesion: 0.11
Nodes (42): kindIcon(), exportNodesAction(), ImportNodes(), LibraryList(), NodeCard(), NodeDialog(), deleteBlocker(), emptyText() (+34 more)

### Community 13 - "agent-smoke.ts"
Cohesion: 0.13
Nodes (9): Clock, systemClock, TimerHandle, controlMessage(), serialize(), Payload, FakeAgent, HelloOverrides (+1 more)

### Community 14 - "machines/page.tsx"
Cohesion: 0.16
Nodes (28): claudeAccountLabel(), defaultMachineName(), DISK_ADVICE, DiskFree, diskFree(), DiskStatus(), formatGb(), LoginChip() (+20 more)

### Community 15 - "CI workflow"
Cohesion: 0.08
Nodes (25): env, runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL (+17 more)

### Community 16 - "MachineLinks"
Cohesion: 0.12
Nodes (12): Handler, HeartbeatListener, HelloListener, Link, MachineLinks, MachineLinksOptions, ADR-0006, markAllMachinesDisconnected() (+4 more)

### Community 17 - "tickets/page.tsx"
Cohesion: 0.18
Nodes (20): dynamic, queryOf(), Search, TicketsPage(), FilterLink(), FilterResults(), Filters, FiltersContext (+12 more)

### Community 18 - "Host-agent dependencies"
Cohesion: 0.08
Nodes (30): dependencies, @clauderon/core@workspace:*, @clauderon/protocol@workspace:*, dockerode@^5.0.1, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, esbuild@0.28.2 (+22 more)

### Community 19 - "server/github-access.ts"
Cohesion: 0.12
Nodes (21): appGitHubToken(), GitHubAccessDeps, saveGitHubToken(), SaveTokenResult, ADR-0010, ADR-0013, viewGitHubAccess(), GitHubError (+13 more)

### Community 20 - "agent-install.ts"
Cohesion: 0.16
Nodes (18): server, dynamic, GET(), ADR-0006, dynamic, GET(), ADR-0006, PairSteps() (+10 more)

### Community 21 - "Agent service install"
Cohesion: 0.16
Nodes (25): Exec, installService(), launchdPath(), launchdPlist(), logFile(), SERVICE_LABEL, serviceArgs(), serviceInstalled() (+17 more)

### Community 22 - "react"
Cohesion: 0.07
Nodes (16): TOKEN_GUIDANCE, NodeHandles, EXEC_ARGS, ExecOptions, OutputListener, Signal, DIR, ExecCall (+8 more)

### Community 23 - "Root tooling"
Cohesion: 0.07
Nodes (31): devDependencies, eslint@^10.15.0, tsx@^4.23.15, turbo@^2.11.11, @types/node@^26.6.6, typescript@~6.0.3, typescript-eslint@^8.72.2, vitest@^5.1.0 (+23 more)

### Community 24 - "flow-drafts.ts"
Cohesion: 0.16
Nodes (22): currentPermission(), NotificationsProvider(), NotificationsToggle(), NotifySetting, Setting, storage(), Toast, ADR-0013 (+14 more)

### Community 25 - "pair.ts"
Cohesion: 0.13
Nodes (18): attachmentDownloader(), checkGateway(), GatewayCheck, skew(), ADR-0007, ADR-0011, httpBase(), pair() (+10 more)

### Community 26 - "FakeGitHub"
Cohesion: 0.09
Nodes (16): ApiIssue, fetchJson(), gitHubApi(), request(), ADR-0010, withCachedPullRequests(), pull(), setup() (+8 more)

### Community 27 - "core/src/index.ts"
Cohesion: 0.08
Nodes (34): Consequences, Considered Options, Flow Drafts run Claude Code on the Member's Machine, outside any Run, describeLibrary(), DraftLibraryNode, FLOW_DRAFT_MAX_DESCRIPTION, FLOW_DRAFT_MIN_AGENT, FLOW_DRAFT_TIMEOUT_MS (+26 more)

### Community 28 - "health.test.ts"
Cohesion: 0.12
Nodes (14): latestAgent(), sha256(), ADR-0007, updateAgent(), UpdateOptions, UpdateResult, AgentCheck, AgentManifest (+6 more)

### Community 29 - "build-flow.tsx"
Cohesion: 0.07
Nodes (38): importFlowAction(), BuildAvailability, BuildFlow(), Composer(), Draft, DraftPreview(), EXAMPLES, Phase (+30 more)

### Community 30 - "db/package.json"
Cohesion: 0.09
Nodes (24): dependencies, @clauderon/core@workspace:*, drizzle-orm@^0.45.4, devDependencies, drizzle-kit@^0.31.11, @types/pg@^8.23.1, exports, ./migrate (+16 more)

### Community 31 - "validateFlow"
Cohesion: 0.13
Nodes (22): 10. Acceptance tests, 10. Slices, 1. Scope, 2. Flows page, 3. Canvas editor (FLW-3 … FLW-6), 4. Node library (FLW-1, FLW-9, FLW-10), 5. Flow edit lock (FLW-7), 6. Slots, limits and the queue (POD-2, POD-3, POD-6) (+14 more)

### Community 32 - "markdown-text.tsx"
Cohesion: 0.14
Nodes (19): Paging, Sort, asPrState(), pickProject(), TICKET_SORTS, TicketFilters, ticketSortKeys, TicketView (+11 more)

### Community 33 - "recordAudit"
Cohesion: 0.19
Nodes (25): saveNodeAction(), copyName(), importMyFlow(), cloneMyNode(), CloneNodeOutcome, createMyNode(), Definition, deleteMyNode() (+17 more)

### Community 34 - "gateway/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, @types/ws@^8.18.2 (+16 more)

### Community 35 - "tour-provider.tsx"
Cohesion: 0.17
Nodes (17): COPY, detectLang(), fill(), stepText(), Table, PlannedStep, Area, StepId (+9 more)

### Community 36 - "deps"
Cohesion: 0.14
Nodes (28): ENABLE_ERRORS, enableAction(), EnableState, loadBranches(), loadRepositories(), removeProjectAction(), removeTokenAction(), saveTokenAction() (+20 more)

### Community 37 - "services"
Cohesion: 0.07
Nodes (31): databases, databaseName, ipAllowList, name, plan, postgresMajorVersion, region, user (+23 more)

### Community 38 - "src/projects.ts"
Cohesion: 0.08
Nodes (26): Draft, FlowDraftsOptions, Job, Purpose, ADR-0008, ADR-0013, add(), LiveHub (+18 more)

### Community 39 - "Clauderon — Requirements v1 (final)"
Cohesion: 0.07
Nodes (30): 10. Glossary, 11. Related documents, 12. Next steps, 1. Overview, 2. Goals and success measures, 3. Scope, 4.1 Members and Projects, 4.2 Pods (+22 more)

### Community 40 - "M1 — Walking skeleton"
Cohesion: 0.09
Nodes (23): 1. Scope, 2.1 Create my Pod (POD-2), 2.2 Start and Stop (POD-6, part), 2.3 Pods page (POD-4), 2.4 Login checks (POD-5), 2.5 Web terminal (POD-9), 2. Pods, 3.1 Enable a Project (PRJ-1, PRJ-2) (+15 more)

### Community 41 - "agent-dist.ts"
Cohesion: 0.18
Nodes (19): AllowlistPage(), approvePairingAction(), checkLoginsAction(), lookUpPairingAction(), PairFormState, removeMachineAction(), setSettingsAction(), SettingsFormState (+11 more)

### Community 42 - "envelope.ts"
Cohesion: 0.20
Nodes (3): Agent, Envelope, ResumeBuffer

### Community 43 - "history/page.tsx"
Cohesion: 0.20
Nodes (12): FlowsTabs(), dynamic, FlowHistoryPage(), dynamic, LibraryPage(), Tab, Tabs(), executionOrder() (+4 more)

### Community 44 - "flow-node.tsx"
Cohesion: 0.11
Nodes (19): `/agent` (Agent ⇄ Gateway), Agent distribution (public, no secrets), API documentation, Authentication at a glance, Error handling conventions, Gateway endpoints, `GET /agent/attachments/{id}`, `GET /agent/check` (+11 more)

### Community 45 - "flow-editor.tsx"
Cohesion: 0.08
Nodes (41): GRID, CanvasHandle(), HandleType, isTyping(), DEFAULT_NODE, Doc, FlowEditor(), GraphEdge (+33 more)

### Community 46 - "flow-editor-model.test.ts"
Cohesion: 0.13
Nodes (15): layeredLayout(), layerOf(), LAYOUT_GAP_X, LAYOUT_GAP_Y, LayoutEdge, LayoutNode, wiresMostlyBackward(), LeaveDialog() (+7 more)

### Community 47 - "GitHubReader"
Cohesion: 0.03
Nodes (79): PAIRING_ALPHABET, PAIRING_CODE_LENGTH, PAIRING_TTL_MS, ADR-0006, FlowSnapshot, AskHumanInput, AUDIT_ACTION, grillRoundsOf() (+71 more)

### Community 48 - "Payload"
Cohesion: 0.15
Nodes (13): devDependencies, @clauderon/testing@workspace:*, jsdom@^31.0.1, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/react@^19.3.0, @types/react-dom@^19.3.0, @clauderon/testing (+5 more)

### Community 50 - "deps"
Cohesion: 0.15
Nodes (28): needsYouAction(), tourFactsAction(), createFlowAction(), exportFlowAction(), flowActionAction(), saveFlowAction(), cloneVersionAction(), restoreVersionAction() (+20 more)

### Community 51 - "server/access.ts"
Cohesion: 0.15
Nodes (18): context(), GoogleSignIn, orgForRequest(), ADR-0013, Publish, defaultOrgName(), ensureLandingOrg(), hasNoOrg() (+10 more)

### Community 52 - "tickets.ts"
Cohesion: 0.14
Nodes (14): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, build:file (+6 more)

### Community 53 - "src/flows.ts"
Cohesion: 0.10
Nodes (43): Task 5: Scope Flows and Nodes by Org; samples are read-only, buildVersionSnapshot(), cloneFlowVersion(), CloneVersionResult, copyOfName(), FlowHistoryEntry, FlowVersionRow, getFlowVersion() (+35 more)

### Community 54 - "testing/package.json"
Cohesion: 0.13
Nodes (18): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, drizzle-orm@^0.45.4, exports, @clauderon/core, @clauderon/db (+10 more)

### Community 55 - "bundle.mjs"
Cohesion: 0.08
Nodes (33): buildId, bundle, dist, manifest, ADR-0007, root, versionMatch, config (+25 more)

### Community 56 - "deploy.sh"
Cohesion: 0.29
Nodes (16): compose(), die(), down(), env_get(), env_set(), init_env(), preflight(), say() (+8 more)

### Community 57 - "db/src/schema.ts"
Cohesion: 0.15
Nodes (13): A Run, Agent updates, Architecture overview, Attachments, Components, Folder structure, Important data flows, Integrations (+5 more)

### Community 58 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, esModuleInterop, exactOptionalPropertyTypes, isolatedModules, lib, module, moduleResolution (+9 more)

### Community 59 - "server.test.ts"
Cohesion: 0.29
Nodes (7): Backup and rollback, Database schema and migration guide, Entity relationships, Migration workflow, Retention, Seeding, Where migrations run

### Community 60 - "steps"
Cohesion: 0.10
Nodes (19): runs-on, steps, strategy, jobs, agent, os, name, on (+11 more)

### Community 61 - "flows/page.tsx"
Cohesion: 0.26
Nodes (16): FlowRowActions(), EMPTY, FlowCard(), FlowsList(), SCOPES, Steps(), deleteRunsNote(), filterFlows() (+8 more)

### Community 62 - "gateway/src/main.ts"
Cohesion: 0.08
Nodes (21): databaseUrl, { db }, gateway, port, sessionSecret, ADR-0010, hub(), ADR-0004 (+13 more)

### Community 63 - "machines/[id]/page.tsx"
Cohesion: 0.12
Nodes (34): Viewer, FlowBuildAvailability, ApproveResult, canRemoveMachine(), LookUpResult, MACHINE_NAME_MAX, MachineSettingsInput, MachineView (+26 more)

### Community 64 - "Deploying Clauderon"
Cohesion: 0.11
Nodes (18): 1. Prepare the machine (once), 2. Outside accounts (once), 3. Configure, 4. Start the stack, 5. Publish with a Cloudflare Tunnel, 6. Members pair their Machines, 7. Backups, Deploying Clauderon (+10 more)

### Community 65 - "human-form.tsx"
Cohesion: 0.12
Nodes (18): leavesPage(), PendingLeave, useLeaveGuard(), jetbrains, metadata, roboto, ConfirmProps, closeOnBackdrop (+10 more)

### Community 66 - "server/runs.ts"
Cohesion: 0.06
Nodes (51): CancelOutcome, InspectedAttempt, inspectorOf(), isUuid(), needsYouCount(), NeedsYouItem, NOTIFY_OF_DECISION, notifyStarter() (+43 more)

### Community 67 - "run.ts"
Cohesion: 0.16
Nodes (16): 4.2 Run engine (RUN-2, RUN-3, RUN-16), AttemptState, AttemptView, holdsSlot(), MachineForSchedule, MOVES, nextNode(), RUN_EVENTS (+8 more)

### Community 68 - "environment"
Cohesion: 0.18
Nodes (13): APP_VERSION, AUTH_URL, DATABASE_URL, GATEWAY_PORT, GATEWAY_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, OPERATOR_EMAILS (+5 more)

### Community 69 - "postgres"
Cohesion: 0.15
Nodes (12): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, name, environment, image, ports, volumes (+4 more)

### Community 70 - "web/test/m3.test.ts"
Cohesion: 0.11
Nodes (33): AppDeps, OrgContext, ADR-0013, cloneMyFlow(), createMyFlow(), deleteMyFlow(), EditorData, editorData() (+25 more)

### Community 71 - "protocol/package.json"
Cohesion: 0.17
Nodes (12): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, lint (+4 more)

### Community 72 - "tasks"
Cohesion: 0.15
Nodes (12): dependsOn, outputs, cache, persistent, $schema, tasks, build, dev (+4 more)

### Community 73 - "Agent"
Cohesion: 0.14
Nodes (11): DoctorInput, signalGroup(), ADR-0006, memberShell(), mergePaths(), parsePathOutput(), printPathCommand(), refreshToolPath() (+3 more)

### Community 74 - "agent.json/route.ts"
Cohesion: 0.09
Nodes (33): allCases, args, assets, base, css, dataUri(), dims(), errors (+25 more)

### Community 75 - "settings/forms.tsx"
Cohesion: 0.22
Nodes (15): deleteAction(), leaveAction(), renameAction(), SettingsState, ADR-0013, DeleteOrg(), LeaveOrg(), RenameForm() (+7 more)

### Community 76 - "compose.yml"
Cohesion: 0.14
Nodes (13): content, configs, cloudflared, name, name, services, volumes, pgdata (+5 more)

### Community 77 - "app/page.tsx"
Cohesion: 0.18
Nodes (13): dynamic, Home(), ADR-0013, isOrgPage(), ORG_HEADER, ORG_PAGES, PAGE, splitOrgPath() (+5 more)

### Community 78 - "core/package.json"
Cohesion: 0.20
Nodes (9): exports, name, private, scripts, lint, test, typecheck, type (+1 more)

### Community 79 - "app/layout.tsx"
Cohesion: 0.08
Nodes (15): AgentOptions, BACKOFF_CAP_MS, BACKOFF_START_MS, Connector, Handler, HEARTBEAT_MS, MachineFactsReader, MachineUsage (+7 more)

### Community 80 - "start.ts"
Cohesion: 0.12
Nodes (34): FlowStartChoice, keysFor(), PullRequestRef, pullRequestStartDialog(), resolveInput(), startableFlows(), startDialog(), StartFromInput (+26 more)

### Community 81 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, restart, volumes, postgres

### Community 82 - "members/page.tsx"
Cohesion: 0.11
Nodes (30): copyLinkAction(), InviteState, copy(), CopyInviteLink(), InviteDialog(), RemoveFromOrg(), RevokeInvite(), ROLE_TEXT (+22 more)

### Community 83 - "M4 — Refinement and release"
Cohesion: 0.12
Nodes (17): 1. Scope, 2.1 Diff (TRK-3), 2.2 Usage (TRK-4), 2.3 Artifact (TRK-5), 2.4 Batch page (TRK-6), 2.5 Ticket detail (TIC-4), 2. Tracking, 3. Machines (replaces Pods) (+9 more)

### Community 84 - "claude.ts"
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

### Community 91 - "flow.ts"
Cohesion: 0.20
Nodes (10): Build, check and test, Configure, Install, Installation guide, Next steps, Pair your computer as a Machine, Prerequisites, Run the app (+2 more)

### Community 92 - "runner.ts"
Cohesion: 0.06
Nodes (50): claudeResult(), `/browser?ticket=<ticket>` (browser ⇄ Gateway), approved(), ApproveSubject, buildGrillAnswerPrompt(), canLeaveGrill(), CONTEXT_WRITING, CONTINUE_PROMPT (+42 more)

### Community 93 - "Clauderon"
Cohesion: 0.13
Nodes (15): Architecture, Clauderon, Contributing, Development commands, Documentation, Environment variables, How it works, Key features (+7 more)

### Community 94 - "Contributing"
Cohesion: 0.22
Nodes (9): GitHub and Tickets, Local setup, Machines and the Agent, Production, Runs, Sign-in, Still stuck, Troubleshooting guide (+1 more)

### Community 95 - "server.test.ts"
Cohesion: 0.06
Nodes (46): handleAttachments(), json(), ADR-0011, handlePairing(), json(), PairingHttpOptions, readBody(), ADR-0006 (+38 more)

### Community 96 - "server/runtime.ts"
Cohesion: 0.15
Nodes (18): dynamic, GET(), dynamic, GET(), ADR-0006, memberFromCookies(), SESSION_COOKIES, gatewayTicket() (+10 more)

### Community 97 - "org.ts"
Cohesion: 0.17
Nodes (14): Task 1: Role rules and slugs in core, ADMIN_ACTIONS, isValidOrgSlug(), MEMBER_ACTIONS, NOBODY, ORG_ACTIONS, ORG_ROLES, ORG_SLUG_MAX (+6 more)

### Community 102 - "flow"
Cohesion: 0.16
Nodes (15): stream(), flow(), Commits, Access, Flows, Machines, Projects and Tickets, Runs (+7 more)

### Community 103 - "4. Starting Runs"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), ListSkeleton()

### Community 104 - "flow.ts"
Cohesion: 0.11
Nodes (26): byCanvas(), compare(), ConnectResult, cycleEdges(), FlowNode, groupOutgoing(), INPUT_TYPES, NODE_KINDS (+18 more)

### Community 105 - "ticket-status.test.ts"
Cohesion: 0.08
Nodes (32): CLOCK_SKEW_MS, firstLine(), fixFor(), Platform, runDoctor(), ADR-0007, detached(), checkClaude() (+24 more)

### Community 106 - "categories"
Cohesion: 0.40
Nodes (4): labels, title, changelog, categories

### Community 107 - "m1.test.ts"
Cohesion: 0.11
Nodes (38): answerWith(), SESSION_SECRET, attemptId(), acme(), failThenRetry(), nodeStates(), openRequest(), Script (+30 more)

### Community 108 - "org-link.tsx"
Cohesion: 0.19
Nodes (12): useNeedsYou(), OrgSlug, ShellSlug, ADR-0013, useOrgHref(), useOrgSlug(), Group, Item (+4 more)

### Community 109 - "M3 — People in the loop"
Cohesion: 0.15
Nodes (13): 10. Slices, 1. Scope, 2.1 Approve (FLW-2, RUN-4, RUN-6), 2.2 Grill (FLW-2, RUN-10), 2. Human Nodes, 3. Needs you (RUN-5, MEM-2), 4. Retry (RUN-7, RUN-9), 5. Cancel (RUN-8) (+5 more)

### Community 111 - "host-agent/tsconfig.json"
Cohesion: 0.15
Nodes (13): 1. At a glance, 2. Before Day 1, 3. Day by day, 4. How the team works with AI agents, 6. Definition of done, Clauderon v1 — seven-day roadmap, Day 1 — Foundations (M0), Day 2 — Pods and Tickets (M1) (+5 more)

### Community 112 - "CONTRIBUTING.md"
Cohesion: 0.12
Nodes (10): Releases and the repo graph, Considered Options, The GitHub token is set on the Projects page, stored encrypted, Updating tickets after a PR merge, What runs by itself, Triage Labels, Change, Notes (+2 more)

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
Nodes (33): EnableRepositoryResult, lastAttempt, mapLimit(), pullFromGitHub(), refreshPullRequest(), syncAllProjects(), SyncResult, ADR-0013 (+25 more)

### Community 117 - "Clauderon"
Cohesion: 0.18
Nodes (9): Agent skills, Architecture, Clauderon, Commands, Contributing, Domain docs, Issue tracker, Next.js (+1 more)

### Community 118 - "Link"
Cohesion: 0.14
Nodes (26): dynamic, PullRequestsPage(), Search, PullRequestListRow, PullRequestTable(), selectable(), StartDialog(), LatestRun() (+18 more)

### Community 119 - "DESIGN.md"
Cohesion: 0.18
Nodes (10): Colors, Components, Do's and Don'ts, Elevation & Depth, Layout, Motion, Overview, Shapes (+2 more)

### Community 120 - "M0 — Foundations"
Cohesion: 0.25
Nodes (8): 11. Slices, 1. Scope, 2. Configuration, 7.1 Ending connections at once, 7. Sign-in and the allowlist (MEM-1, MEM-3, MEM-4, A7 first part), 8. Host Agent, install script and Pod image, 9. Seeds (FLW-8), M0 — Foundations

### Community 121 - "plan.ts"
Cohesion: 0.24
Nodes (10): buildSteps(), FIX, has(), PlanFacts, AREAS, Need, Step, STEPS (+2 more)

### Community 122 - "Contributing guide and team conventions (design)"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 123 - "core/tsconfig.json"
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

### Community 127 - "storage.ts"
Cohesion: 0.24
Nodes (8): browserStorage(), Lang, NEW, readTour(), saved, TOUR_KEY, TourState, writeTour()

### Community 128 - "Log a bug"
Cohesion: 0.33
Nodes (5): Body, File it, Log a bug, Rules, Title

### Community 129 - "doctor.ts"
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
Nodes (3): Consequences, Considered Options, Each Member runs on their own Machine, paired to a public app

### Community 137 - "Each Member runs on their own Machine, paired to a public app"
Cohesion: 0.09
Nodes (20): Gateway, GatewayOptions, LOG_RETENTION_DAYS, LogRetention, LogRetentionOptions, MachineService, MachineServiceOptions, ADR-0006 (+12 more)

### Community 141 - "org-admin.ts"
Cohesion: 0.08
Nodes (33): viewMembersPage(), activeRunsOf(), Actor, AnswerResult, changeRole(), createOrg(), CreateOrgResult, deleteOrg() (+25 more)

### Community 142 - "mask"
Cohesion: 0.21
Nodes (12): respondAction(), RespondFormState, Choices(), OpenRequest, Question, answersFromForm(), OTHER_CHOICE, pendingFromForm() (+4 more)

### Community 143 - "ticket-status-after-merge.md"
Cohesion: 0.15
Nodes (22): FlowFormState, loadFlowStartAction(), loadFlowStartChoicesAction(), startFromInputAction(), Choice, INPUT_LABEL, Loaded, StartFlow() (+14 more)

### Community 144 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, allowJs, incremental, jsx, lib, plugins, exclude, extends (+2 more)

### Community 145 - "machine-parts.tsx"
Cohesion: 0.07
Nodes (46): byteSize(), CLAUDE_ARGS, CLAUDE_ENV, claudeCommand(), ClaudeErrorWatch, ClaudeEvent, ClaudeOptions, Content (+38 more)

### Community 146 - "Steps"
Cohesion: 0.14
Nodes (13): result(), Example, report.json format, 1. Get the build script, 2. Collect the results, 3. Write report.json, 4. Build, 5. Check it in a browser (+5 more)

### Community 147 - "mask"
Cohesion: 0.12
Nodes (22): Considered Options, Flow history is a full snapshot per change, kept forever, describeChange(), describeChanges(), diffFlow(), FLOW_VERSION_KINDS, FlowChange, FlowVersionKind (+14 more)

### Community 148 - "LinkSocket"
Cohesion: 0.23
Nodes (4): FlowDrafts, sendEvent(), Member, LinkSocket

### Community 149 - "messages.ts"
Cohesion: 0.15
Nodes (13): doctorReport, envelopeShape, ParseResult, CONTROL_TYPES, ControlType, messageSchemas, MessageType, ADR-0006 (+5 more)

### Community 150 - "runs/page.tsx"
Cohesion: 0.10
Nodes (23): ACTIONS, AFTER, area(), AuditPage(), clock, dayKey, dayLabel, detailPairs() (+15 more)

### Community 151 - "vitest"
Cohesion: 0.08
Nodes (35): handle, connect(), Db, DbHandle, schema, migrate(), migrateUpTo(), MIGRATIONS (+27 more)

### Community 152 - "server/orgs.ts"
Cohesion: 0.11
Nodes (29): inviteAction(), roleAction(), roleOf(), ADR-0013, ConfirmState, ActionResult, actorOf(), blocked() (+21 more)

### Community 153 - "webUrl"
Cohesion: 0.27
Nodes (8): dynamic, GET(), ADR-0006, GET(), gatewayUrl(), pageWebUrl(), webUrl(), AgentConfig

### Community 154 - "run-attachment.ts"
Cohesion: 0.18
Nodes (17): dynamic, POST(), ADR-0011, ADR-0013, startFromForm(), textInput(), agentAtLeast(), agentSupportsAttachments() (+9 more)

### Community 155 - "protocol/src/index.ts"
Cohesion: 0.13
Nodes (17): BrowserHubOptions, ADR-0008, open(), operators, setup(), flusher(), newGateway(), restartGateway() (+9 more)

### Community 156 - "node-file.ts"
Cohesion: 0.16
Nodes (11): NodeDefinition, fail(), isObject(), NODE_FILE_FORMAT, NODE_FILE_MAX_BYTES, NODE_FILE_VERSION, NodeFile, ParsedNodes (+3 more)

### Community 157 - "simulate.ts"
Cohesion: 0.32
Nodes (6): OUTPUT_TYPES, OutputValue, fake(), simulatedDelayMs(), simulatedOutputs(), outputs

### Community 158 - "run-live.tsx"
Cohesion: 0.10
Nodes (40): dynamic, KIND, NeedsYouPage(), urgency(), CancelRun(), Attempt, callLabel(), Inspected (+32 more)

### Community 159 - "markdown-text.tsx"
Cohesion: 0.33
Nodes (12): CODE_LIKE, ExpandedText(), formatForReading(), isLongText(), LONG_TEXT_CHARS, LONG_TEXT_LINES, MarkdownBody(), MarkdownText() (+4 more)

### Community 160 - "machines/[id]/page.tsx"
Cohesion: 0.13
Nodes (24): MachineFormState, UpdateFormState, AutoRefresh(), CmdBox(), DoctorCard(), DOT, looksLikeCommand(), ORDER (+16 more)

### Community 161 - "[token]/page.tsx"
Cohesion: 0.40
Nodes (5): dynamic, InvitePage(), ADR-0013, viewInviteLink(), invitationByToken()

### Community 162 - "report.js"
Cohesion: 0.15
Nodes (11): openLb(), show(), step(), Clauderon v1 — milestone specs, Definition of done for every slice, Naming, Repository layout, Requirement coverage (+3 more)

### Community 163 - "OrgRole"
Cohesion: 0.18
Nodes (13): Decisions (the spec), Global Constraints, Organizations, plan A: tenancy foundation — Implementation Plan, Phase 1 at a glance (four plans, one branch and PR series each), Review Focus, Task 2: Schema and migrations, Task 3: Memberships and sign-in, Task 7: The web app works in the Member's Org with role checks (+5 more)

### Community 164 - "Contributing"
Cohesion: 0.22
Nodes (9): Branches, Configuration and secrets, Contributing, Pull requests, Release notes, Releases, Repo graph for Claude, Versions (+1 more)

### Community 165 - "The web app runs on Vercel, with an always-on Gateway for long-lived connections"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The web app runs on Vercel, with an always-on Gateway for long-lived connections

### Community 166 - "5. Domain core (`packages/core`)"
Cohesion: 0.33
Nodes (6): 5.1 Flow validator (FLW-4, FLW-5, A3), 5.2 Run state machine (RUN-2 … RUN-9, RUN-16), 5.3 Slot scheduler (POD-3), 5.4 Ticket Status (TIC-6), 5.5 Masking (NFR-1), 5. Domain core (`packages/core`)

### Community 167 - "gateway/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 168 - "host-agent/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 169 - "Findings"
Cohesion: 0.40
Nodes (4): Findings, Goal, Spike M0-02: Claude Code headless in the Pod image, Steps

### Community 170 - "core/src/index.ts"
Cohesion: 0.21
Nodes (7): flowChangedSinceRun(), FlowChangeInput, checkSlots(), MAX_SLOTS, SlotsCheck, ADR-0006, changed()

### Community 171 - "agent-smoke.ts"
Cohesion: 0.10
Nodes (16): agent, doctor, env, home, nodeVersion, problems, report, ADR-0007 (+8 more)

### Community 172 - "core/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 173 - "Organizations are the tenant boundary"
Cohesion: 0.50
Nodes (3): Considered Options, Organizations are the tenant boundary, Rollout

### Community 174 - "db/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 175 - "features/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 176 - "protocol/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 177 - "testing/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

## Knowledge Gaps
- **143 isolated node(s):** `ADR-0011`, `ADR-0008`, `ADR-0008`, `ADR-0013`, `ADR-0013` (+138 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1411 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `inspector.ts`, `core/src/index.ts`, `tour-component.test.tsx`, `org-switcher.tsx`, `Agent main and CLI`, `Flow canvas geometry`, `(app)/layout.tsx`, `Node library UI`, `org-admin.ts`, `mask`, `machines/page.tsx`, `mask`, `agent-install.ts`, `Agent service install`, `react`, `Root tooling`, `flow-drafts.ts`, `pair.ts`, `FakeGitHub`, `protocol/src/index.ts`, `core/src/index.ts`, `build-flow.tsx`, `run-live.tsx`, `markdown-text.tsx`, `validateFlow`, `node-file.ts`, `run-attachment.ts`, `simulate.ts`, `markdown-text.tsx`, `src/projects.ts`, `core/src/index.ts`, `flow-editor-model.test.ts`, `bundle.mjs`, `flows/page.tsx`, `gateway/src/main.ts`, `run.ts`, `web/test/m3.test.ts`, `Agent`, `app/layout.tsx`, `start.ts`, `members/page.tsx`, `runner.ts`, `server.test.ts`, `org.ts`, `flow.ts`, `ticket-status.test.ts`, `m1.test.ts`, `org-link.tsx`, `server/projects.ts`, `Link`, `plan.ts`, `disk.ts`, `storage.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `deps()` (e.g. with `web/test/access.test.ts` and `web/test/flow-history.test.ts`) actually correct?**
  _`deps()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0011`, `ADR-0008`, `ADR-0008` to the rest of the system?**
  _143 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `inspector.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0743321718931475 - nodes in this community are weakly interconnected._
- **Why does `Member` connect `LinkSocket` to `server/runtime.ts`, `core/src/index.ts`, `report.js`, `Contributing`, `src/projects.ts`, `server/access.ts`, `protocol/src/index.ts`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `core/src/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09487179487179487 - nodes in this community are weakly interconnected._
- **Why does `Contributing` connect `Contributing` to `CONTRIBUTING.md`, `LinkSocket`, `flow`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._