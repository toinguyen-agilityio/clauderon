# Graph Report - clauderon  (2026-12-04)

## Corpus Check
- 530 files · ~582,694 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 4, .css 3, .example 2)

## Summary
- 4913 nodes · 12736 edges · 204 communities (190 shown, 14 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 486 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0bcee1b4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- inspector.ts
- core/src/index.ts
- RunEngine
- agent.mjs
- deps
- node-file.ts
- Needs-you and run pages
- Agent main and CLI
- Web dependencies
- Flow canvas geometry
- env
- (app)/layout.tsx
- Node library UI
- Agent
- machines/page.tsx
- CI workflow
- MachineLinks
- normalizeParams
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
- org-link.tsx
- tickets.ts
- server/flows.ts
- gateway/package.json
- tour-provider.tsx
- deps
- services
- transcripts.ts
- Clauderon — Requirements v1 (final)
- M1 — Walking skeleton
- agent-dist.ts
- Flow feature: test report
- history/page.tsx
- flow-node.tsx
- flow-editor.tsx
- flow-editor-model.test.ts
- server/machines.ts
- generateCheck
- README.md
- "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/websocket.js"
- runCommand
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
- clone
- Deploying Clauderon
- convertBaseSchema
- server/runs.ts
- run.ts
- environment
- postgres
- build-flow.tsx
- protocol/package.json
- tasks
- health.test.ts
- agent.json/route.ts
- pairings.ts
- compose.yml
- FakeAgent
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
- src/runs.ts
- install.ps1/route.ts
- after-pr-merge.mjs
- pnpm-workspace.yaml
- { GET, POST }
- TurnRecorder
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
- audit/page.tsx
- server/projects.ts
- Clauderon
- Link
- DESIGN.md
- M0 — Foundations
- config
- runNode
- core/tsconfig.json
- Issue tracker: GitHub
- plan.ts
- gateway.ts
- .advance
- Log a bug
- doctor.ts
- Domain Docs
- tour-component.test.tsx
- Pods push and open pull requests with their own git/gh login
- Flows are typed DAGs without cycles, run one Node at a time
- Pods are per-Member Docker containers on one Pod Host, driven by a Host Agent
- flow.ts
- machine-watch.ts
- AGENTS.md
- generateStringFormatCheck
- org-admin.ts
- ticket-status-after-merge.md
- json
- machine-parts.tsx
- Steps
- @testing-library/react
- LinkSocket
- messages.ts
- flow
- core/src/transcript.ts
- server/orgs.ts
- webUrl
- run-attachment.ts
- run-attachment.ts
- result
- isRecursive
- connect
- run-live.tsx
- node-file.ts
- [token]/page.tsx
- report.js
- db/test/flow-history.test.ts
- Contributing
- The web app runs on Vercel, with an always-on Gateway for long-lived connections
- 5. Domain core (`packages/core`)
- value
- bundle.mjs
- compilerOptions
- tour-component.test.tsx
- agent-smoke.ts
- flow.test.ts
- Organizations are the tenant boundary
- _isoDateTime
- _overwrite
- The Agent bundle is signed on CI with a key the web server never has
- "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/buffer-util.js"
- "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/websocket-server.js"
- _stringFormat
- disk.ts
- issue
- gateway/tsconfig.json
- "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/extension.js"
- "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/permessage-deflate.js"
- "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/validation.js"
- host-agent/tsconfig.json
- 4. Functional requirements
- core/tsconfig.json
- db/tsconfig.json
- features/tsconfig.json
- protocol/tsconfig.json
- testing/tsconfig.json
- "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/sender.js"
- scripts
- Language
- 4. Starting Runs
- limits.ts
- agent-config/route.ts
- 2. Pods
- agentManifest
- agent.mjs/route.ts
- `/browser?ticket=<ticket>` (browser ⇄ Gateway)
- Each Member runs on their own Machine, paired to a public app

## God Nodes (most connected - your core abstractions)
1. `deps()` - 120 edges
2. `vitest` - 97 edges
3. `normalizeParams()` - 92 edges
4. `requireOrg` - 91 edges
5. `Db` - 69 edges
6. `Link()` - 68 edges
7. `react` - 65 edges
8. `RunEngine` - 48 edges
9. `Payload` - 48 edges
10. `Icon` - 45 edges

## Surprising Connections (you probably didn't know these)
- `Flows` --references--> `issue()`  [INFERRED]
  CONTEXT.md → apps/host-agent/signed/agent.mjs
- `Architecture` --references--> `System`  [INFERRED]
  CLAUDE.md → apps/host-agent/src/system.ts
- `5. Risks and what to cut` --references--> `result()`  [INFERRED]
  docs/roadmap/v1-seven-day-plan.md → apps/host-agent/test/turns.test.ts
- `9. Seeds (FLW-8)` --references--> `validateFlow()`  [INFERRED]
  docs/specs/m0-foundations.md → packages/core/src/flow.ts
- `Functional` --references--> `validateFlow()`  [INFERRED]
  docs/testing/flow-test-plan.md → packages/core/src/flow.ts

## Import Cycles
- 2-file cycle: `packages/db/src/flow-history.ts -> packages/db/src/flows.ts -> packages/db/src/flow-history.ts`

## Communities (204 total, 14 thin omitted)

### Community 0 - "inspector.ts"
Cohesion: 0.10
Nodes (27): inspectorOf(), withCalls(), base, attemptTokens(), BYTES_PER_TOKEN, Call, contextSize(), EDITING_TOOLS (+19 more)

### Community 1 - "core/src/index.ts"
Cohesion: 0.06
Nodes (47): BrowserHub, operators, sessionFor(), AccessDeps, checkGoogleSignIn(), GoogleSignIn, SESSION_COOKIES, ADR-0013 (+39 more)

### Community 2 - "RunEngine"
Cohesion: 0.14
Nodes (10): createGateway(), RunEngine, Transcripts, getMachine(), interruptRun(), moveRun(), runningRuns(), runsOfMachine() (+2 more)

### Community 3 - "agent.mjs"
Cohesion: 0.01
Nodes (74): acknowledge(), _any(), attachSchema(), base64ToUint8Array(), base64urlToUint8Array(), capSize(), _catch(), _catch2() (+66 more)

### Community 4 - "deps"
Cohesion: 0.05
Nodes (63): AccessDeniedPage(), dynamic, dynamic, POST(), ADR-0011, ADR-0013, dynamic, GET() (+55 more)

### Community 5 - "node-file.ts"
Cohesion: 0.07
Nodes (26): AUDIT_PAGE_SIZE, AuditEntry, AuditFilters, auditOfSubject(), listAudit(), allowlistEntry, artifact, attemptState (+18 more)

### Community 6 - "Needs-you and run pages"
Cohesion: 0.05
Nodes (42): [0.10.0] - 2026-11-26, [0.11.0] - 2026-11-26, [0.12.0] - 2026-11-27, [0.1.0] - 2026-11-20, [0.2.0] - 2026-11-20, [0.3.0] - 2026-11-23, [0.4.0] - 2026-11-24, [0.5.0] - 2026-11-24 (+34 more)

### Community 7 - "Agent main and CLI"
Cohesion: 0.07
Nodes (54): attachmentDownloader(), checkGateway(), GatewayCheck, skew(), ADR-0007, ADR-0011, findBash(), localSystem() (+46 more)

### Community 8 - "Web dependencies"
Cohesion: 0.09
Nodes (28): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, driver.js@^1.14.0, next@^16.4.6, next-auth@5.0.0-beta.32, react@^19.3.1 (+20 more)

### Community 9 - "Flow canvas geometry"
Cohesion: 0.12
Nodes (37): boundsOf(), centerOn(), clampZoom(), edgePath(), FAR_ZOOM, fitBounds(), intersects(), MAX_ZOOM (+29 more)

### Community 10 - "env"
Cohesion: 0.10
Nodes (20): env, if, runs-on, steps, GH_TOKEN, PR, PR_BODY, REPO (+12 more)

### Community 11 - "(app)/layout.tsx"
Cohesion: 0.07
Nodes (35): needsYouAction(), tourFactsAction(), AppLayout(), PairingPhase, Step, jetbrains, metadata, roboto (+27 more)

### Community 12 - "Node library UI"
Cohesion: 0.12
Nodes (38): ImportNodes(), LibraryList(), NodeCard(), NodeDialog(), deleteBlocker(), emptyText(), filterNodes(), GRILL_EXIT_CHOICES (+30 more)

### Community 13 - "Agent"
Cohesion: 0.17
Nodes (3): Agent, Envelope, ResumeBuffer

### Community 14 - "machines/page.tsx"
Cohesion: 0.06
Nodes (76): AllowlistPage(), approvePairingAction(), checkLoginsAction(), lookUpPairingAction(), MachineFormState, PairFormState, removeMachineAction(), setSettingsAction() (+68 more)

### Community 15 - "CI workflow"
Cohesion: 0.08
Nodes (25): env, runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TEST_DATABASE_URL (+17 more)

### Community 16 - "MachineLinks"
Cohesion: 0.09
Nodes (16): Handler, HeartbeatListener, HelloListener, Link, MachineLinks, MachineLinksOptions, ADR-0006, markAllMachinesDisconnected() (+8 more)

### Community 17 - "normalizeParams"
Cohesion: 0.02
Nodes (107): _array(), _base64(), base642(), _base64url(), base64url2(), _bigint(), bigint2(), bigint3() (+99 more)

### Community 18 - "Host-agent dependencies"
Cohesion: 0.08
Nodes (32): dependencies, @clauderon/core@workspace:*, @clauderon/protocol@workspace:*, dockerode@^5.0.1, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, esbuild@0.28.2 (+24 more)

### Community 19 - "server/github-access.ts"
Cohesion: 0.11
Nodes (23): appGitHubToken(), GitHubAccessDeps, GitHubAccessView, saveGitHubToken(), SaveTokenResult, ADR-0010, ADR-0013, viewGitHubAccess() (+15 more)

### Community 20 - "agent-install.ts"
Cohesion: 0.13
Nodes (22): server, AGENT_VERIFY_JS, agentBundleDir(), agentDirs(), checkInstallInput(), checkInstallSigning(), InstallInput, installPs1() (+14 more)

### Community 21 - "Agent service install"
Cohesion: 0.16
Nodes (26): systemdUnit(), Exec, installService(), launchdPath(), launchdPlist(), logFile(), SERVICE_LABEL, serviceArgs() (+18 more)

### Community 22 - "react"
Cohesion: 0.08
Nodes (16): EXEC_ARGS, ExecOptions, OutputListener, ProcessHandle, Signal, DIR, ExecCall, ExecReply (+8 more)

### Community 23 - "Root tooling"
Cohesion: 0.07
Nodes (31): devDependencies, eslint@^10.15.0, tsx@^4.23.15, turbo@^2.11.11, @types/node@^26.6.6, typescript@~6.0.3, typescript-eslint@^8.72.2, vitest@^5.1.0 (+23 more)

### Community 24 - "flow-drafts.ts"
Cohesion: 0.16
Nodes (22): currentPermission(), NotificationsProvider(), NotificationsToggle(), NotifySetting, Setting, storage(), Toast, ADR-0013 (+14 more)

### Community 25 - "pair.ts"
Cohesion: 0.18
Nodes (12): pair(), PAIR_POLL_MS, Paired, PairOptions, resolveGateway(), sha256(), ADR-0006, Call (+4 more)

### Community 26 - "FakeGitHub"
Cohesion: 0.09
Nodes (17): ApiIssue, fetchJson(), request(), GitHubError, ADR-0010, withCachedPullRequests(), noOrgGitHub, pull() (+9 more)

### Community 27 - "core/src/index.ts"
Cohesion: 0.11
Nodes (20): Consequences, Considered Options, Flow Drafts run Claude Code on the Member's Machine, outside any Run, buildFlowFile(), ENTRY_KINDS, fail(), FATAL, FLOW_FILE_FORMAT (+12 more)

### Community 28 - "health.test.ts"
Cohesion: 0.21
Nodes (10): SignResult, latestAgent(), refuseManifest(), sha256(), ADR-0007, ADR-0014, updateAgent(), UpdateOptions (+2 more)

### Community 29 - "build-flow.tsx"
Cohesion: 0.20
Nodes (12): DiagramEdgeState, diagramEdgeStates(), diagramPositions(), DiagramState, diagramState(), nodeSize(), PILL, RunDiagram() (+4 more)

### Community 30 - "db/package.json"
Cohesion: 0.09
Nodes (25): dependencies, @clauderon/core@workspace:*, drizzle-orm@^0.45.4, pg@^8.23.1, devDependencies, drizzle-kit@^0.31.11, @types/pg@^8.23.1, exports (+17 more)

### Community 31 - "org-link.tsx"
Cohesion: 0.09
Nodes (32): acceptAction(), createOrgAction(), declineAction(), OrgFormState, ADR-0013, OrgProvider(), OrgSlug, ShellSlug (+24 more)

### Community 32 - "tickets.ts"
Cohesion: 0.13
Nodes (20): Paging, Sort, viewProjects(), asPrState(), pickProject(), TICKET_SORTS, TicketFilters, ticketSortKeys (+12 more)

### Community 33 - "server/flows.ts"
Cohesion: 0.06
Nodes (73): exportNodesAction(), saveNodeAction(), copyName(), AppDeps, OrgContext, ADR-0013, cleanGraph(), CloneFlowResult (+65 more)

### Community 34 - "gateway/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, ws@^8.23.0, devDependencies, @clauderon/testing@workspace:*, @types/ws@^8.18.2 (+16 more)

### Community 35 - "tour-provider.tsx"
Cohesion: 0.16
Nodes (19): COPY, detectLang(), fill(), stepText(), Table, browserStorage(), Lang, NEW (+11 more)

### Community 36 - "deps"
Cohesion: 0.07
Nodes (60): createFlowAction(), flowActionAction(), importFlowAction(), saveFlowAction(), cloneVersionAction(), restoreVersionAction(), VersionActions(), dynamic (+52 more)

### Community 37 - "services"
Cohesion: 0.07
Nodes (31): databases, databaseName, ipAllowList, name, plan, postgresMajorVersion, region, user (+23 more)

### Community 38 - "transcripts.ts"
Cohesion: 0.08
Nodes (24): add(), LiveHub, LogLine, send(), ADR-0013, Pending, send(), TranscriptsOptions (+16 more)

### Community 39 - "Clauderon — Requirements v1 (final)"
Cohesion: 0.12
Nodes (17): 10. Glossary, 11. Related documents, 12. Next steps, 1. Overview, 2. Goals and success measures, 3. Scope, 5. Constraints and assumptions, 6. Risks (+9 more)

### Community 40 - "M1 — Walking skeleton"
Cohesion: 0.18
Nodes (11): 1. Scope, 3.1 Enable a Project (PRJ-1, PRJ-2), 3.2 Sync (TIC-5, TIC-9), 3.3 Tickets page (TIC-1, TIC-2, TIC-3, TIC-6, TIC-7), 3. Projects and Tickets, 5.1 Run page (TRK-1, TRK-2, NFR-4), 5.2 Runs list (TRK-7), 5. Tracking (+3 more)

### Community 41 - "agent-dist.ts"
Cohesion: 0.07
Nodes (35): if, permissions, runs-on, steps, AGENT_REQUIRE_PUBLIC_KEY, AGENT_SIGNING_KEY, BRANCH, GITHUB_TOKEN (+27 more)

### Community 42 - "Flow feature: test report"
Cohesion: 0.06
Nodes (29): sleep(), Flow feature: improvement roadmap, P0: before unattended production use, P2: capabilities for larger Flows, P3: hygiene, Readiness at a glance, Suggested order, 2. Test levels (+21 more)

### Community 43 - "history/page.tsx"
Cohesion: 0.22
Nodes (12): built(), key, sha(), ADR-0014, AGENT_SIGNING_DOMAIN, agentSignedText(), generateAgentSigningKey(), signAgentManifest() (+4 more)

### Community 44 - "flow-node.tsx"
Cohesion: 0.12
Nodes (16): Agent distribution (public, no secrets), API documentation, Authentication at a glance, Error handling conventions, Gateway endpoints, `GET /agent/attachments/{id}`, `GET /agent/check`, `GET /api/agent-config` (+8 more)

### Community 45 - "flow-editor.tsx"
Cohesion: 0.14
Nodes (19): CanvasHandle(), FIcon, kindIcon(), stroke, acceptsWire(), KIND_LABEL, NodeAction, NodeRunState (+11 more)

### Community 46 - "flow-editor-model.test.ts"
Cohesion: 0.05
Nodes (62): GRID, isTyping(), DEFAULT_NODE, Doc, FlowEditor(), GraphEdge, isMac(), LibraryAnchor (+54 more)

### Community 47 - "server/machines.ts"
Cohesion: 0.07
Nodes (37): FlowBuildAvailability, flowBuildAvailability(), ApproveResult, canRemoveMachine(), LookUpResult, MACHINE_NAME_MAX, MachineSettingsInput, MachineView (+29 more)

### Community 48 - "generateCheck"
Cohesion: 0.06
Nodes (73): addConstant(), addUserConstant(), codePointLength(), codePointLengthVar(), comparisonOperand(), compileChild(), dropsWhenAbsent(), emitOwnKeys() (+65 more)

### Community 49 - "README.md"
Cohesion: 0.17
Nodes (6): Releases and the repo graph, Considered Options, Run attachments reach the Machine through the Gateway, stored encrypted until delivered, Triage Labels, Clauderon docs, Decision records

### Community 50 - ""../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/websocket.js""
Cohesion: 0.12
Nodes (16): "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/websocket.js"(), abortHandshake(), emitErrorAndClose(), initAsClient(), receiverOnConclude(), receiverOnError(), receiverOnFinish(), resume() (+8 more)

### Community 51 - "runCommand"
Cohesion: 0.05
Nodes (60): acquireLock(), add(), agentBinDir(), alive(), ask(), attachmentDownloader(), attachmentName(), checkClaude() (+52 more)

### Community 52 - "tickets.ts"
Cohesion: 0.14
Nodes (14): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, build:file (+6 more)

### Community 53 - "src/flows.ts"
Cohesion: 0.05
Nodes (83): SnapshotView, snapshotView(), Considered Options, Flow history is a full snapshot per change, kept forever, Task 5: Scope Flows and Nodes by Org; samples are read-only, describeChange(), describeChanges(), diffFlow() (+75 more)

### Community 54 - "testing/package.json"
Cohesion: 0.13
Nodes (18): dependencies, @clauderon/core@workspace:*, @clauderon/db@workspace:*, @clauderon/protocol@workspace:*, drizzle-orm@^0.45.4, exports, @clauderon/core, @clauderon/db (+10 more)

### Community 55 - "bundle.mjs"
Cohesion: 0.07
Nodes (38): args, previousPath, { privateKey, publicKey }, privatePath, publicPath, repo, root, rotate (+30 more)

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
Cohesion: 0.09
Nodes (25): databaseUrl, { db }, gateway, port, sessionSecret, ADR-0010, ADR-0004, listenMemberRevoked() (+17 more)

### Community 63 - "clone"
Cohesion: 0.09
Nodes (39): catchall(), _check(), clone(), cloneDef(), deepPartial(), deferProp(), describe(), extend() (+31 more)

### Community 64 - "Deploying Clauderon"
Cohesion: 0.11
Nodes (18): 1. Prepare the machine (once), 2. Outside accounts (once), 3. Configure, 4. Start the stack, 5. Publish with a Cloudflare Tunnel, 6. Members pair their Machines, 7. Backups, Deploying Clauderon (+10 more)

### Community 65 - "convertBaseSchema"
Cohesion: 0.08
Nodes (34): applyMinItems(), assignProp(), assignProps(), canonicalKey(), checkArrayGuards(), checkObjectGuards(), compactTypeUnion(), containsRef() (+26 more)

### Community 66 - "server/runs.ts"
Cohesion: 0.09
Nodes (35): flow(), viewMachine(), viewMachines(), CancelOutcome, editableOf(), InspectedAttempt, isUuid(), NeedsYouItem (+27 more)

### Community 67 - "run.ts"
Cohesion: 0.18
Nodes (14): AttemptState, AttemptView, holdsSlot(), MachineForSchedule, MOVES, RUN_EVENTS, RUN_STATES, RunEvent (+6 more)

### Community 68 - "environment"
Cohesion: 0.18
Nodes (13): APP_VERSION, AUTH_URL, DATABASE_URL, GATEWAY_PORT, GATEWAY_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, OPERATOR_EMAILS (+5 more)

### Community 69 - "postgres"
Cohesion: 0.15
Nodes (12): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, name, environment, image, ports, volumes (+4 more)

### Community 70 - "build-flow.tsx"
Cohesion: 0.08
Nodes (33): BuildAvailability, BuildFlow(), Composer(), Draft, DraftPreview(), EXAMPLES, Phase, ADR-0008 (+25 more)

### Community 71 - "protocol/package.json"
Cohesion: 0.17
Nodes (12): dependencies, zod@^4.6.7, exports, zod, name, private, scripts, lint (+4 more)

### Community 72 - "tasks"
Cohesion: 0.15
Nodes (12): dependsOn, outputs, cache, persistent, $schema, tasks, build, dev (+4 more)

### Community 73 - "health.test.ts"
Cohesion: 0.08
Nodes (25): CLOCK_SKEW_MS, DoctorInput, firstLine(), fixFor(), Platform, runDoctor(), ADR-0007, runScript() (+17 more)

### Community 74 - "agent.json/route.ts"
Cohesion: 0.09
Nodes (33): allCases, args, assets, base, css, dataUri(), dims(), errors (+25 more)

### Community 75 - "pairings.ts"
Cohesion: 0.10
Nodes (25): approveMyPairing(), pendingCode(), normalizePairingCode(), PAIRING_ALPHABET, PAIRING_CODE_LENGTH, PAIRING_TTL_MS, ADR-0006, Machine (+17 more)

### Community 76 - "compose.yml"
Cohesion: 0.14
Nodes (13): content, configs, cloudflared, name, name, services, volumes, pgdata (+5 more)

### Community 77 - "FakeAgent"
Cohesion: 0.16
Nodes (6): Clock, systemClock, TimerHandle, FakeAgent, HelloOverrides, Responder

### Community 78 - "core/package.json"
Cohesion: 0.20
Nodes (9): exports, name, private, scripts, lint, test, typecheck, type (+1 more)

### Community 79 - "app/layout.tsx"
Cohesion: 0.07
Nodes (16): AgentOptions, BACKOFF_CAP_MS, BACKOFF_START_MS, Connector, Handler, HEARTBEAT_MS, MachineFacts, MachineFactsReader (+8 more)

### Community 80 - "start.ts"
Cohesion: 0.14
Nodes (30): FlowStartChoice, flowStartDialog(), PullRequestRef, pullRequestStartDialog(), resolveInput(), startableFlows(), startDialog(), startFromInput() (+22 more)

### Community 81 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, restart, volumes, postgres

### Community 82 - "members/page.tsx"
Cohesion: 0.12
Nodes (15): jobs, signed, name, on, pull_request, permissions, contents, branches (+7 more)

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
Cohesion: 0.08
Nodes (38): applyApproveEdits(), approved(), approvedOutputs(), ApproveEdits, ApproveInput, approveInputs(), ApproveSubject, buildGrillAnswerPrompt() (+30 more)

### Community 93 - "Clauderon"
Cohesion: 0.14
Nodes (14): Architecture, Clauderon, Contributing, Development commands, Documentation, Environment variables, How it works, Overview (+6 more)

### Community 94 - "Contributing"
Cohesion: 0.22
Nodes (9): GitHub and Tickets, Local setup, Machines and the Agent, Production, Runs, Sign-in, Still stuck, Troubleshooting guide (+1 more)

### Community 95 - "server.test.ts"
Cohesion: 0.07
Nodes (36): handleAttachments(), json(), ADR-0011, BrowserHubOptions, ADR-0008, ADR-0016, handlePairing(), json() (+28 more)

### Community 96 - "src/runs.ts"
Cohesion: 0.05
Nodes (40): MachineBack, RunContext, RunEngineOptions, Sender, ADR-0006, ADR-0011, ADR-0015, log() (+32 more)

### Community 97 - "install.ps1/route.ts"
Cohesion: 0.20
Nodes (14): dynamic, GET(), ADR-0006, ADR-0014, dynamic, GET(), ADR-0006, ADR-0014 (+6 more)

### Community 102 - "TurnRecorder"
Cohesion: 0.27
Nodes (6): TurnRecorder, assistant(), line(), record(), usage(), Turn

### Community 103 - "4. Starting Runs"
Cohesion: 0.60
Nodes (3): Loading(), Loading(), ListSkeleton()

### Community 104 - "flow.ts"
Cohesion: 0.08
Nodes (31): Placement, LibrarySettings(), MODEL_LABEL, NodePanel(), NodeSettings, PlacementPatch, STATE_LABEL, ADR-0015 (+23 more)

### Community 105 - "ticket-status.test.ts"
Cohesion: 0.10
Nodes (22): detached(), checkClaude(), CLAUDE_STATUS_SCRIPT, ClaudeLogin, LoginHooks, Logins, parseClaudeStatus(), registerLoginHandlers() (+14 more)

### Community 106 - "categories"
Cohesion: 0.40
Nodes (4): labels, title, changelog, categories

### Community 107 - "m1.test.ts"
Cohesion: 0.06
Nodes (77): open(), answerWith(), setup(), acme(), NodeRun, Reply, scriptAgent(), setup() (+69 more)

### Community 108 - "org-link.tsx"
Cohesion: 0.27
Nodes (12): fingerprint(), keyBody(), ADR-0014, readBundle(), sha256(), signBundleDir(), signedText(), verifyManifest() (+4 more)

### Community 109 - "M3 — People in the loop"
Cohesion: 0.15
Nodes (13): 10. Slices, 1. Scope, 2.1 Approve (FLW-2, RUN-4, RUN-6), 2.2 Grill (FLW-2, RUN-10), 2. Human Nodes, 3. Needs you (RUN-5, MEM-2), 4. Retry (RUN-7, RUN-9), 5. Cancel (RUN-8) (+5 more)

### Community 111 - "host-agent/tsconfig.json"
Cohesion: 0.14
Nodes (14): 1. At a glance, 2. Before Day 1, 3. Day by day, 4. How the team works with AI agents, 5. Risks and what to cut, 6. Definition of done, Clauderon v1 — seven-day roadmap, Day 1 — Foundations (M0) (+6 more)

### Community 112 - "CONTRIBUTING.md"
Cohesion: 0.40
Nodes (4): Change, Notes, Test plan, Why

### Community 113 - "cloudflared"
Cohesion: 0.17
Nodes (12): command, configs, depends_on, environment, image, restart, source, target (+4 more)

### Community 114 - "Clauderon at a glance"
Cohesion: 0.17
Nodes (12): Architecture in brief, Clauderon at a glance, Decisions we need from leads, How it works, How we will know it works, In one sentence, Learn more, Roadmap (+4 more)

### Community 115 - "audit/page.tsx"
Cohesion: 0.15
Nodes (15): ACTIONS, AFTER, area(), AuditPage(), clock, dayKey, dayLabel, detailPairs() (+7 more)

### Community 116 - "server/projects.ts"
Cohesion: 0.09
Nodes (35): Viewer, enableableRepositories(), EnableRepositoryResult, lastAttempt, mapLimit(), pullFromGitHub(), refreshPullRequest(), syncAllProjects() (+27 more)

### Community 117 - "Clauderon"
Cohesion: 0.22
Nodes (9): Agent skills, Architecture, Clauderon, Commands, Contributing, Domain docs, Issue tracker, Next.js (+1 more)

### Community 118 - "Link"
Cohesion: 0.04
Nodes (93): dynamic, FlowHistoryPage(), copyLinkAction(), copy(), CopyInviteLink(), InviteDialog(), RemoveFromOrg(), RevokeInvite() (+85 more)

### Community 119 - "DESIGN.md"
Cohesion: 0.18
Nodes (10): Colors, Components, Do's and Don'ts, Elevation & Depth, Layout, Motion, Overview, Shapes (+2 more)

### Community 120 - "M0 — Foundations"
Cohesion: 0.12
Nodes (16): 11. Slices, 1. Scope, 2. Configuration, 4.1 Envelope and resuming, 4. Host Agent protocol, 5.1 Flow validator (FLW-4, FLW-5, A3), 5.2 Run state machine (RUN-2 … RUN-9, RUN-16), 5.3 Slot scheduler (POD-3) (+8 more)

### Community 121 - "config"
Cohesion: 0.11
Nodes (22): aborted(), config(), en_default(), _ensureDefaultLocale(), _ensureDefaultMemoizer(), finalizeIssue(), getErrorMap(), handleArrayResult() (+14 more)

### Community 122 - "runNode"
Cohesion: 0.07
Nodes (35): answer(), byteSize(), claudeCommand(), claudeResult(), cut(), draftClaudeCommand(), escapeRegExp(), event() (+27 more)

### Community 123 - "core/tsconfig.json"
Cohesion: 0.33
Nodes (6): Adding a variable, Agent (on a Member's Machine), Environment variables, Render (production), Self-hosted stack (`deploy/.env.production`), Web app and Gateway

### Community 124 - "Issue tracker: GitHub"
Cohesion: 0.25
Nodes (7): Conventions, How v1 work is organised, Issue tracker: GitHub, Pull requests as a triage surface, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 125 - "plan.ts"
Cohesion: 0.18
Nodes (13): buildSteps(), FIX, has(), PlanFacts, PlannedStep, Area, AREAS, Need (+5 more)

### Community 126 - "gateway.ts"
Cohesion: 0.12
Nodes (15): Gateway, GatewayOptions, MachineService, MachineServiceOptions, ADR-0006, ADR-0007, NoticeOptions, NotifyMember (+7 more)

### Community 127 - ".advance"
Cohesion: 0.29
Nodes (5): RetryContext, SnapshotNode, finishAttempt(), getRunContext(), setAttemptSessionSource()

### Community 128 - "Log a bug"
Cohesion: 0.33
Nodes (5): Body, File it, Log a bug, Rules, Title

### Community 129 - "doctor.ts"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The Agent ships as one bundle with its own Node, and checks its Machine

### Community 130 - "Domain Docs"
Cohesion: 0.40
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 131 - "tour-component.test.tsx"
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

### Community 136 - "flow.ts"
Cohesion: 0.21
Nodes (14): executionOrder(), byCanvas(), compare(), ConnectResult, cycleEdges(), groupOutgoing(), InputType, sortByCanvas() (+6 more)

### Community 137 - "machine-watch.ts"
Cohesion: 0.29
Nodes (3): HEARTBEAT_TIMEOUT_MS, MachineWatch, MachineWatchOptions

### Community 140 - "generateStringFormatCheck"
Cohesion: 0.14
Nodes (17): canParseURL(), generateStringCheck(), generateStringFormatCheck(), isIso7064Mod97(), isLuhnAlgo(), isValidBase64(), isValidBase64URL(), isValidCIDRv6() (+9 more)

### Community 141 - "org-admin.ts"
Cohesion: 0.05
Nodes (64): Task 1: Role rules and slugs in core, Task 3: Memberships and sign-in, ADMIN_ACTIONS, isValidOrgSlug(), MEMBER_ACTIONS, NOBODY, ORG_ACTIONS, ORG_ROLES (+56 more)

### Community 143 - "ticket-status-after-merge.md"
Cohesion: 0.10
Nodes (32): exportFlowAction(), FlowFormState, loadFlowStartAction(), loadFlowStartChoicesAction(), startFromInputAction(), ImportFlow(), NewFlow(), Choice (+24 more)

### Community 144 - "json"
Cohesion: 0.14
Nodes (15): _boolean(), boolean2(), _coercedNumber(), _coercedString(), json(), _null2(), _null3(), _number() (+7 more)

### Community 145 - "machine-parts.tsx"
Cohesion: 0.06
Nodes (50): byteSize(), CLAUDE_ARGS, CLAUDE_ENV, claudeCommand(), ClaudeErrorWatch, ClaudeEvent, ClaudeOptions, claudeResult() (+42 more)

### Community 146 - "Steps"
Cohesion: 0.22
Nodes (7): 1. Get the build script, 2. Collect the results, 4. Build, 5. Check it in a browser, 6. Publish, QA release report, Steps

### Community 147 - "@testing-library/react"
Cohesion: 0.15
Nodes (13): devDependencies, @clauderon/testing@workspace:*, jsdom@^31.0.1, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/react@^19.3.0, @types/react-dom@^19.3.0, @clauderon/testing (+5 more)

### Community 148 - "LinkSocket"
Cohesion: 0.10
Nodes (25): Draft, FlowDrafts, FlowDraftsOptions, Job, Purpose, sendEvent(), ADR-0008, ADR-0013 (+17 more)

### Community 149 - "messages.ts"
Cohesion: 0.10
Nodes (19): envelopeShape, ParseResult, CONTROL_TYPES, ControlType, messageSchemas, MessageType, ADR-0006, ADR-0007 (+11 more)

### Community 150 - "flow"
Cohesion: 0.21
Nodes (14): output(), stream(), body(), session(), Commits, Access, Flows, Machines (+6 more)

### Community 151 - "core/src/transcript.ts"
Cohesion: 0.09
Nodes (28): answer(), registerTranscriptHandlers(), TranscriptReaderOptions, ADR-0016, Consequences, Considered Options, The Agent reads a Node's Claude session on demand, MAX_CALLS_PER_TURN (+20 more)

### Community 152 - "server/orgs.ts"
Cohesion: 0.07
Nodes (47): InviteState, revokeAction(), roleAction(), roleOf(), ADR-0013, RoleSelect(), deleteAction(), leaveAction() (+39 more)

### Community 153 - "webUrl"
Cohesion: 0.38
Nodes (3): openLb(), show(), step()

### Community 154 - "run-attachment.ts"
Cohesion: 0.06
Nodes (50): context(), An Agent Node can continue an earlier Node's Claude session, Considered Options, Rollout, Ticket text from outside the repository needs a person to let it run, Every boundary, Hostile values to test with, How a value moves (+42 more)

### Community 155 - "run-attachment.ts"
Cohesion: 0.24
Nodes (14): textInput(), agentAtLeast(), agentSupportsAttachments(), ATTACHMENT_LIMITS, attachmentName(), attachmentNames(), ATTACHMENTS_DIR, ATTACHMENTS_MIN_AGENT (+6 more)

### Community 156 - "result"
Cohesion: 0.12
Nodes (18): constructor(), init(), Internals(), initializeContext(), newError(), result(), 3. Write report.json, 6. Agent result contract (RUN-10) (+10 more)

### Community 157 - "isRecursive"
Cohesion: 0.16
Nodes (15): attach(), bucketFor(), cloneIssues(), compile(), compileFn(), compileValidator(), guard(), installCompiledUserMethods() (+7 more)

### Community 158 - "connect"
Cohesion: 0.20
Nodes (15): beat(), connect(), controlMessage(), enqueue(), handle(), isMessageType(), liveAttempts(), parseEnvelope() (+7 more)

### Community 159 - "run-live.tsx"
Cohesion: 0.05
Nodes (79): Kept, KeptWorktrees(), ADR-0016, DISK_ADVICE, respondAction(), RespondFormState, dynamic, KIND (+71 more)

### Community 160 - "node-file.ts"
Cohesion: 0.14
Nodes (15): escapeRegExp(), MASK, mask(), maskValue(), TOKEN_PATTERNS, fail(), isObject(), NODE_FILE_FORMAT (+7 more)

### Community 162 - "report.js"
Cohesion: 0.22
Nodes (9): Clauderon v1 — milestone specs, Definition of done for every slice, Naming, Repository layout, Requirement coverage, Shared conventions, Slices, The test seam (spec Q1) (+1 more)

### Community 163 - "db/test/flow-history.test.ts"
Cohesion: 0.09
Nodes (37): StartFromInput, Decisions (the spec), Global Constraints, Organizations, plan A: tenancy foundation — Implementation Plan, Phase 1 at a glance (four plans, one branch and PR series each), Review Focus, Task 2: Schema and migrations, Task 6: Scope Batches, Runs, human requests and the audit log by Org (+29 more)

### Community 164 - "Contributing"
Cohesion: 0.22
Nodes (9): Branches, Configuration and secrets, Contributing, Pull requests, Release notes, Releases, Repo graph for Claude, Versions (+1 more)

### Community 165 - "The web app runs on Vercel, with an always-on Gateway for long-lived connections"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, The web app runs on Vercel, with an always-on Gateway for long-lived connections

### Community 167 - "value"
Cohesion: 0.17
Nodes (12): _gte(), _lte(), max(), _maxLength(), min(), _minLength(), nonempty(), _nonnegative() (+4 more)

### Community 168 - "bundle.mjs"
Cohesion: 0.17
Nodes (10): buildId, bundle, dist, manifest, ADR-0007, ADR-0014, release, root (+2 more)

### Community 169 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, allowJs, incremental, jsx, lib, plugins, exclude, extends (+2 more)

### Community 170 - "tour-component.test.tsx"
Cohesion: 0.17
Nodes (3): mount(), nav, saved()

### Community 171 - "agent-smoke.ts"
Cohesion: 0.10
Nodes (16): agent, doctor, env, fields, home, installedBefore, nodeVersion, problems (+8 more)

### Community 172 - "flow.test.ts"
Cohesion: 0.36
Nodes (8): Flow, FlowNode, LibraryNode, basicDelivery, edge(), fn(), library, planAndDeliver

### Community 173 - "Organizations are the tenant boundary"
Cohesion: 0.50
Nodes (3): Considered Options, Organizations are the tenant boundary, Rollout

### Community 174 - "_isoDateTime"
Cohesion: 0.29
Nodes (7): datetime(), datetime2(), _isoDateTime(), _isoTime(), time(), time2(), timeSource()

### Community 175 - "_overwrite"
Cohesion: 0.29
Nodes (7): _normalize(), _overwrite(), slugify(), _toLowerCase(), _toUpperCase(), _trim(), form()

### Community 176 - "The Agent bundle is signed on CI with a key the web server never has"
Cohesion: 0.29
Nodes (6): Consequences, Considered Options, First setup (once), Releasing, Rotating the key, The Agent bundle is signed on CI with a key the web server never has

### Community 178 - ""../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/websocket-server.js""
Cohesion: 0.40
Nodes (3): "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/websocket-server.js"(), abortHandshake(), abortHandshakeOrEmitwsClientError()

### Community 179 - "_stringFormat"
Cohesion: 0.40
Nodes (5): currencyCode2(), hash(), hex2(), hostname2(), _stringFormat()

### Community 180 - "disk.ts"
Cohesion: 0.50
Nodes (3): CRITICAL_DISK_GB, DiskState, LOW_DISK_GB

### Community 181 - "issue"
Cohesion: 0.22
Nodes (9): handleRefineResult(), issue(), 4.4 Flows, 9.1 Merging the drafts (2026-11-12), 9.2 Pods on one Pod Host (2026-11-13), 9.3 Spec questions (2026-11-16), 9. Decision log, 9. Acceptance tests (+1 more)

### Community 182 - "gateway/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 183 - ""../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/extension.js""
Cohesion: 0.67
Nodes (3): "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/extension.js"(), parse3(), push()

### Community 186 - "host-agent/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 187 - "4. Functional requirements"
Cohesion: 0.25
Nodes (8): 4.1 Members and Projects, 4.2 Pods, 4.3 Tickets, 4.5 Runs, 4.6 Tracking, 4.7 Non-functional requirements, 4.8 Screens, 4. Functional requirements

### Community 188 - "core/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 189 - "db/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 190 - "features/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 191 - "protocol/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 192 - "testing/tsconfig.json"
Cohesion: 0.50
Nodes (3): extends, include, ../../tsconfig.base.json

### Community 193 - ""../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/sender.js""
Cohesion: 1.00
Nodes (3): "../../node_modules/.pnpm/ws@8.23.0/node_modules/ws/lib/sender.js"(), callCallbacks(), onError()

### Community 194 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 195 - "Language"
Cohesion: 0.29
Nodes (7): Clauderon, Execution, Flows, Language, People, Runs, Work

### Community 196 - "4. Starting Runs"
Cohesion: 0.29
Nodes (7): 4.1 Start dialog (RUN-1, TIC-9), 4.2 Run engine (RUN-2, RUN-3, RUN-16), 4.3 Agent Nodes (RUN-10, POD-12), 4.4 Command Nodes (RUN-10), 4.5 `Open a pull request` (RUN-11, POD-11, TIC-8), 4.6 Masking and logs (NFR-1, NFR-5), 4. Starting Runs

### Community 197 - "limits.ts"
Cohesion: 0.38
Nodes (5): checkSlots(), MAX_SLOTS, queuePositions(), SlotsCheck, ADR-0006

### Community 198 - "agent-config/route.ts"
Cohesion: 0.40
Nodes (5): dynamic, GET(), ADR-0006, gatewayUrl(), AgentConfig

### Community 199 - "2. Pods"
Cohesion: 0.33
Nodes (6): 2.1 Create my Pod (POD-2), 2.2 Start and Stop (POD-6, part), 2.3 Pods page (POD-4), 2.4 Login checks (POD-5), 2.5 Web terminal (POD-9), 2. Pods

### Community 200 - "agentManifest"
Cohesion: 0.50
Nodes (4): dynamic, GET(), ADR-0007, agentManifest()

### Community 201 - "agent.mjs/route.ts"
Cohesion: 0.50
Nodes (4): dynamic, GET(), ADR-0007, agentBundle()

### Community 202 - "`/browser?ticket=<ticket>` (browser ⇄ Gateway)"
Cohesion: 0.50
Nodes (4): description(), `/agent` (Agent ⇄ Gateway), `/browser?ticket=<ticket>` (browser ⇄ Gateway), WebSocket channels (Gateway)

### Community 203 - "Each Member runs on their own Machine, paired to a public app"
Cohesion: 0.67
Nodes (3): Consequences, Considered Options, Each Member runs on their own Machine, paired to a public app

## Knowledge Gaps
- **194 isolated node(s):** `ADR-0011`, `ADR-0008`, `ADR-0016`, `ADR-0008`, `ADR-0013` (+189 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1784 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `m1.test.ts` to `inspector.ts`, `core/src/index.ts`, `Agent main and CLI`, `run-attachment.ts`, `Flow canvas geometry`, `(app)/layout.tsx`, `Node library UI`, `org-admin.ts`, `machines/page.tsx`, `ticket-status-after-merge.md`, `machine-parts.tsx`, `server/github-access.ts`, `agent-install.ts`, `Agent service install`, `react`, `Root tooling`, `flow-drafts.ts`, `pair.ts`, `FakeGitHub`, `LinkSocket`, `core/src/index.ts`, `build-flow.tsx`, `run-attachment.ts`, `run-live.tsx`, `org-link.tsx`, `server/flows.ts`, `node-file.ts`, `tour-provider.tsx`, `tickets.ts`, `db/test/flow-history.test.ts`, `transcripts.ts`, `tour-component.test.tsx`, `history/page.tsx`, `flow.test.ts`, `flow-editor-model.test.ts`, `disk.ts`, `src/flows.ts`, `bundle.mjs`, `flows/page.tsx`, `gateway/src/main.ts`, `run.ts`, `limits.ts`, `build-flow.tsx`, `health.test.ts`, `pairings.ts`, `start.ts`, `runner.ts`, `server.test.ts`, `TurnRecorder`, `flow.ts`, `Link`, `core/src/transcript.ts`, `plan.ts`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `deps()` (e.g. with `web/test/access.test.ts` and `web/test/flow-history.test.ts`) actually correct?**
  _`deps()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0011`, `ADR-0008`, `ADR-0016` to the rest of the system?**
  _194 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `inspector.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09803921568627451 - nodes in this community are weakly interconnected._
- **Why does `Member` connect `LinkSocket` to `core/src/index.ts`, `report.js`, `deps`, `Contributing`, `transcripts.ts`, `m1.test.ts`, `MachineLinks`, `server.test.ts`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `core/src/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06292966684294024 - nodes in this community are weakly interconnected._
- **Why does `Contributing` connect `Contributing` to `README.md`, `LinkSocket`, `flow`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._