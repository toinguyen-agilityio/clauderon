# Organizations, plan A: tenancy foundation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Organization the tenant boundary in the database and the server code, move all existing data into one Organization, and replace Operator checks for Org work with Owner/Admin/Member roles — with no change to the URLs or the sign-in rules yet.

**Architecture:** New tables `organization`, `membership` and `org_invite`; a nullable `org_id` on `project`, `node`, `flow`, `batch`, `run`, `audit_entry`, and `github_access` re-keyed by Org. Two migrations: expand (add) and backfill (copy into the Org named Agility). Pure role rules live in `@clauderon/core`; every web-facing query in `@clauderon/db` takes an `orgId` and never returns or changes another Org's rows. Until plan B adds `/o/[slug]`, the web app works in the signed-in Member's first Org.

**Tech Stack:** TypeScript ESM, Drizzle ORM + Postgres 16, Next.js (App Router), Vitest with a real database per test file.

**Spec:** the decisions below (settled with the stakeholder on 2026-11-27, design canvas https://claude.ai/artifact/3CG7LuP3HPCadHKLh94M93). Plan A writes them into `docs/adr/0013-organizations-are-the-tenant-boundary.md`.

## Phase 1 at a glance (four plans, one branch and PR series each)

| Plan | Delivers | Depends on |
|---|---|---|
| **A. Tenancy foundation (this plan)** | Org tables, `org_id` everywhere, backfill into Agility, role rules, queries scoped by Org | — |
| B. Org routes and switcher | `/o/[slug]/…`, redirects from old paths and `/`, last-used Org, switcher panel, Gateway sockets scoped by Org, `org_id NOT NULL` (contract migration), IBM Plex font and Industrial Blue primary button app-wide | A |
| C. Open sign-in and invitations | Drop the allowlist (existing entries become invitations), default Org on first sign-in, invitations, `/invite/[token]`, Welcome page | A, B |
| D. Managing an Org | Change roles, remove and leave (blocked by active Runs, last Owner), Org settings (name, slug), new Org, delete Org | A, B, C |

## Decisions (the spec)

- An Organization is a real tenant: Projects, Tickets, Flows, Nodes, Batches, Runs (with Attempts, logs, attachments), the GitHub token, invitations and audit entries belong to exactly one Org. Sample Nodes and Flows belong to none (`org_id` null) and are read-only for everyone; using one means cloning it into the Org.
- The same GitHub repository may be a Project in several Orgs; within one Org it is unique.
- A Machine stays its Member's, shared by all their Orgs (no `org_id` on `machine` or `pairing`).
- Roles: `owner`, `admin`, `member`. Owner: everything, and only Owners change roles, rename and delete the Org. Admin: invite and remove Members (not Admins or Owners), manage Projects and the GitHub token. Member: Flows, Nodes, Runs. An Org has at least one Owner.
- Operators (`OPERATOR_EMAILS`) stay an app-level role with no UI; in plan A they keep the allowlist page and removing any Machine.
- Existing data moves into one Org named `Agility`, slug `agility`; Operators become its Owners, everyone else its Members.

## Global Constraints

- Web and Gateway restart separately: migrations in this plan only add columns and tables, and every new `org_id` stays nullable (plan B makes them `NOT NULL`). Code from before this plan must keep working on the migrated schema, except saving the GitHub token while the deploy rolls out.
- Never edit an applied migration; add new ones. Generate schema migrations with `pnpm --filter @clauderon/db generate`; write data steps as a custom migration (`pnpm --filter @clauderon/db exec drizzle-kit generate --custom --name <name>`).
- Domain terms as in `CONTEXT.md`; the new ones are Organization, Membership, Role (Owner, Admin, Member) and Invitation.
- Commits: Conventional Commits, no `Co-Authored-By` trailer, stage files by path.
- Tests need `pnpm db:up` and `TEST_DATABASE_URL` from `.env`.

## Review Focus

1. **Another Org's id in a URL or form** (run, flow, node, project, ticket, human request): the read returns `null` and the write returns `"not-found"`, never the row. Tested in Tasks 4–6.
2. **Editing a sample Flow or Node** from any Org: refused as `"not-found"`; cloning it into the Org still works. Tested in Task 5.
3. **An allowlisted person who never signed in before the migration**: their first sign-in after it makes them a Member of Agility (Operators an Owner). Tested in Task 3.
4. **A fresh database** (tests, a new self-hosted install): migrations create no Org; the first sign-in creates `Agility` and makes that Member its Owner if they are an Operator, else a Member. Tested in Tasks 2 and 3.
5. **The same repository enabled in two Orgs**: both succeed; enabling it twice in one Org is still "already enabled". Tested in Task 4.

---

### Task 1: Role rules and slugs in core

**Files:**
- Create: `packages/core/src/org.ts`
- Modify: `packages/core/src/index.ts` (export it)
- Test: `packages/core/test/org.test.ts`

**Interfaces:**
- Produces:
  - `type OrgRole = "owner" | "admin" | "member"`; `const ORG_ROLES: readonly OrgRole[]` (in that order).
  - `type OrgAction = "change-roles" | "rename-org" | "delete-org" | "invite-member" | "invite-admin" | "invite-owner" | "remove-member" | "remove-admin" | "remove-owner" | "manage-projects" | "manage-github-token" | "edit-flows" | "run"`.
  - `can(role: OrgRole, action: OrgAction): boolean`.
  - `slugifyOrgName(name: string): string`; `isValidOrgSlug(slug: string): boolean`.

- [ ] **Step 1: Write the failing tests**

```ts
it("gives Owners everything", () => { for (const a of ALL_ACTIONS) expect(can("owner", a)).toBe(true); });
it("lets Admins invite and remove Members, manage Projects and the token, but not roles or the Org", () => {
  expect(["invite-member", "remove-member", "manage-projects", "manage-github-token", "edit-flows", "run"].every((a) => can("admin", a as OrgAction))).toBe(true);
  expect(["change-roles", "rename-org", "delete-org", "invite-admin", "invite-owner", "remove-admin", "remove-owner"].some((a) => can("admin", a as OrgAction))).toBe(false);
});
it("lets Members only edit Flows and run", () => {
  expect(ALL_ACTIONS.filter((a) => can("member", a))).toEqual(["edit-flows", "run"]);
});
it("slugifies names", () => {
  expect(slugifyOrgName("Nimbus Team")).toBe("nimbus-team");
  expect(slugifyOrgName("  Huy's  org!! ")).toBe("huy-s-org");
  expect(slugifyOrgName("Đội Ngũ")).toBe("doi-ngu");
  expect(slugifyOrgName("!!!")).toBe("");
});
it("validates slugs", () => {
  expect(isValidOrgSlug("agility")).toBe(true);
  expect(isValidOrgSlug("a")).toBe(false);          // 2–40 characters
  expect(isValidOrgSlug("-agility")).toBe(false);   // no leading or trailing dash
  expect(isValidOrgSlug("Agility")).toBe(false);    // lowercase only
  expect(isValidOrgSlug("new")).toBe(false);        // reserved: new, invite, settings, api, admin
});
```

- [ ] **Step 2: Run them and see them fail** — `pnpm --filter @clauderon/core exec vitest run test/org.test.ts` → FAIL, module not found.
- [ ] **Step 3: Implement `org.ts`.** `can` is a lookup table keyed by role. `slugifyOrgName`: NFD-normalize, strip combining marks, map `đ`→`d`, lowercase, runs of anything outside `[a-z0-9]` → one `-`, trim dashes, cut to 40. `isValidOrgSlug`: `/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])$/` and not in `RESERVED_ORG_SLUGS = ["new", "invite", "settings", "api", "admin"]` (export the list).
- [ ] **Step 4: Run them and see them pass.**
- [ ] **Step 5: Commit** — `feat(core): add organization roles and slugs`.

### Task 2: Schema and migrations

**Files:**
- Modify: `packages/db/src/schema.ts`
- Create: `packages/db/drizzle/0020_organizations_add.sql` (generated), `packages/db/drizzle/0021_organizations_backfill.sql` (custom), their `meta/` entries
- Modify: `packages/db/src/test-database.ts` (add `createTestDatabaseAt`)
- Test: `packages/db/test/org-migration.test.ts`

**Interfaces:**
- Consumes: `OrgRole` from Task 1 (as the enum values).
- Produces (schema):
  - `orgRole = pgEnum("org_role", ["owner", "admin", "member"])`.
  - `organization`: `id`, `createdAt`, `name text not null`, `slug text not null unique`.
  - `membership`: `orgId` → `organization.id` (cascade), `memberId` → `member.id` (cascade), `role orgRole not null`, `createdAt`; primary key `(orgId, memberId)`; index on `memberId`.
  - `orgInvite`: `id`, `createdAt`, `orgId` → `organization.id` (cascade), `email text not null`, `role orgRole not null`, `tokenHash text not null unique`, `invitedByEmail text not null`; unique `(orgId, email)`. (Unused until plan C; added now so all Org tables ship in one expand migration.)
  - nullable `orgId uuid` → `organization.id` on `project`, `node`, `flow`, `batch`, `run`, `auditEntry`; indexes `run_org_idx (org_id, created_at)`, `flow_org_idx`, `node_org_idx`, `project_org_idx`.
  - `githubAccess`: primary key becomes `orgId` → `organization.id` (cascade); `singleton` column and its check are dropped.
  - `project` unique index becomes `project_org_owner_repo_idx (org_id, owner, repo)`.
- Produces (test helper): `createTestDatabaseAt(lastTag: string): Promise<TestDatabase & { migrateRest: () => Promise<void> }>` — migrates only up to and including the journal entry `lastTag`, and `migrateRest()` applies the rest.

- [ ] **Step 1: Write the failing migration test** (`org-migration.test.ts`): create the database at `0019_node_model_turn_limit`; insert members `ann@example.com` (allowlisted), `op@example.com` (an Operator, not allowlisted) and `dee@example.com` (removed: not allowlisted), an allowlist entry for Ann, a project, a ticket, a sample flow and node (`is_sample` true), a non-sample flow and node, a batch and a run, an audit entry and a `github_access` row; call `migrateRest()`; then assert:

```ts
const [org] = await db.select().from(schema.organization);
expect(org).toMatchObject({ name: "Agility", slug: "agility" });
expect(await db.select({ memberId: schema.membership.memberId, role: schema.membership.role }).from(schema.membership)).toEqual([{ memberId: ann.id, role: "member" }]); // Operators join at sign-in (Task 3); Dee was removed
for (const t of [schema.project, schema.batch, schema.run, schema.auditEntry]) expect((await db.select({ o: t.orgId }).from(t)).every((r) => r.o === org.id)).toBe(true);
expect((await db.select().from(schema.flow)).map((f) => [f.isSample, f.orgId])).toEqual(expect.arrayContaining([[true, null], [false, org.id]]));
expect(await db.select({ o: schema.githubAccess.orgId }).from(schema.githubAccess)).toEqual([{ o: org.id }]);
```

  and a second case: a database with no members and no projects gets no Organization after `migrateRest()`.
- [ ] **Step 2: Run it and see it fail** — `pnpm --filter @clauderon/db exec vitest run test/org-migration.test.ts`.
- [ ] **Step 3: Edit `schema.ts`, then `pnpm --filter @clauderon/db generate`** for `0020_organizations_add`. Hand-check the SQL: only `CREATE`/`ADD COLUMN`/`CREATE INDEX`; `github_access` gets `org_id` added as nullable here — its re-keying goes in 0021. Move any key or index change Drizzle put in 0020 for `github_access` and `project` into 0021.
- [ ] **Step 4: Write `0021_organizations_backfill.sql`**, statements separated by `--> statement-breakpoint`, in this order:
  1. Insert `('Agility', 'agility')` into `organization` only `WHERE EXISTS (select 1 from member) OR EXISTS (select 1 from project)`.
  2. Insert a `member` membership into that Org for every member whose email is in `allowlist_entry`. Removed members (no longer allowlisted) get none; Operators are not known to SQL and join at their next sign-in (Task 3).
  3. `UPDATE … SET org_id = (select id from organization where slug = 'agility')` on `project`, `batch`, `run`, `audit_entry`, and on `flow` and `node` where `is_sample = false`.
  4. `github_access`: set `org_id` the same way; delete the row if no Org exists; drop the `github_access_singleton` check, the primary key and the `singleton` column; make `org_id` `NOT NULL` and the primary key.
  5. `project`: create `project_org_owner_repo_idx` unique on `(org_id, owner, repo)`, then drop `project_owner_repo_idx`.
  6. Add `flow_sample_has_no_org` and `node_sample_has_no_org` checks: `is_sample = (org_id is null)` — `NOT VALID` is not needed because step 3 already made every row satisfy it.
- [ ] **Step 5: Implement `createTestDatabaseAt`** by copying `drizzle/` to a temp folder with the journal cut after `lastTag`, migrating with that folder, and `migrateRest()` migrating with the real one.
- [ ] **Step 6: Run the migration test and the whole db suite** — `pnpm --filter @clauderon/db test` → PASS. Existing tests that insert projects or runs now need an Org: update `packages/testing/src/fixtures.ts` — add `orgRow(db, slug = "acme", name = "Acme")`, and make `projectRow(db, orgId, owner?, repo?, baseBranch?)`, `startSampleBatch(db, orgId, …)` take it — then fix call sites in this suite.
- [ ] **Step 7: Commit** — `feat(db): add organizations and move data into Agility`.

### Task 3: Memberships and sign-in

**Files:**
- Create: `packages/db/src/orgs.ts`; export from `packages/db/src/index.ts`
- Modify: `packages/db/src/access.ts` (`signIn`)
- Test: `packages/db/test/orgs.test.ts`, `packages/db/test/access.test.ts`

**Interfaces:**
- Consumes: schema from Task 2, `OrgRole` from Task 1.
- Produces:
  - `type Organization = typeof organization.$inferSelect`; `type OrgMembership = { org: Organization; role: OrgRole }`.
  - `membershipsOf(db: Db, memberId: string): Promise<OrgMembership[]>` — oldest membership first.
  - `membershipIn(db: Db, orgId: string, memberId: string): Promise<OrgRole | null>`.
  - `joinLegacyOrg(db: Db, memberId: string, role: OrgRole): Promise<Organization>` — adds the Member to the oldest Org, creating `Agility`/`agility` when none exists; an existing Member keeps their role unless `role` is `"owner"`, which promotes them. Temporary: plan C replaces it with default Orgs and invitations.
  - `signIn` calls `joinLegacyOrg(db, member.id, isOperator(email, operators) ? "owner" : "member")` after the upsert, in the same transaction.

- [ ] **Step 1: Failing tests** — `membershipsOf` returns `[]` for a Member with none and Orgs oldest first; `joinLegacyOrg` on an empty database creates `agility` and returns it; called twice it adds one row; with `"owner"` it promotes an existing `member` row and with `"member"` it never demotes an `owner`. In `access.test.ts`: an allowlisted email that signs in becomes a `member` of the oldest Org; an Operator becomes its `owner`; a refused sign-in creates no membership.
- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement.** Use `insert … on conflict (org_id, member_id) do update set role = 'owner' where excluded.role = 'owner'`.
- [ ] **Step 4: Run** `pnpm --filter @clauderon/db test` → PASS.
- [ ] **Step 5: Commit** — `feat(db): give signed-in members a membership`.

### Task 4: Scope Projects, Tickets and the GitHub token by Org

**Files:**
- Modify: `packages/db/src/projects.ts`, `packages/db/src/github-access.ts`
- Test: `packages/db/test/projects-org.test.ts` (new)

**Interfaces:**
- Consumes: `orgRow`, `projectRow(db, orgId, …)` fixtures from Task 2.
- Produces — `orgId: string` becomes the second parameter (after `db`) of: `listProjects`, `getProject`, `enableProject`, `removeProject`, `listTicketsWithRuns`, `getTickets`, `runsWithPullRequests`, `getGitHubAccess`, `setGitHubAccess`, `removeGitHubAccess`. Reads filter on it (tickets through their project); `getProject` returns `null` and `removeProject` returns `{ ok: false, reason: "not-found" }` for another Org's project; `enableProject` inserts `orgId` and writes it on its audit entry. Functions only the sync and the Gateway call by id (`upsertTickets`, `openTicketsMissingFrom`, `setTicketIssue`, `recordSync`, `setPullRequestState`) stay unscoped.

- [ ] **Step 1: Failing tests** — two Orgs A and B: `listProjects(db, A)` shows only A's; `getProject(db, A, idOfB)` is `null`; `removeProject(db, A, actor, idOfB)` is not-found and B's project remains; `enableProject` of `acme/web` succeeds in A and in B, and a second time in A returns the existing "already enabled" result; `getTickets(db, A, [ticketOfB])` is `[]`; GitHub token set in A is not visible from B.
- [ ] **Step 2: Run and see them fail.**
- [ ] **Step 3: Implement**; fix every caller (`pnpm typecheck` lists them) by passing the Org through — web callers get it in Task 7; until then pass the id the caller already has or thread a parameter.
- [ ] **Step 4: Run** `pnpm --filter @clauderon/db test` → PASS.
- [ ] **Step 5: Commit** — `feat(db): scope projects and the GitHub token by organization`.

### Task 5: Scope Flows and Nodes by Org; samples are read-only

**Files:**
- Modify: `packages/db/src/flows.ts`, `packages/db/src/nodes.ts`, `packages/db/src/flow-history.ts`
- Test: `packages/db/test/flows-org.test.ts` (new), `packages/db/test/flow-history.test.ts`

**Interfaces:**
- Produces — `orgId: string` as second parameter of `loadLibrary`, `listFlows`, `listFlowRows`, `loadFlowDetail`, `createFlow`, `cloneFlow`, `deleteFlow`, `saveFlow`, `importFlow`, `listLibraryRows`, `createNode`, `updateNode`, `deleteNode`, `listFlowHistory`, `getFlowVersion`, `restoreFlowVersion`, `cloneFlowVersion`. Reads return the Org's rows plus samples (`org_id is null`); every write and `loadFlowDetail` of a sample for editing goes through one guard `ownedFlow(db, orgId, flowId)` / `ownedNode(db, orgId, nodeId)` that matches only `org_id = orgId`, so a sample or another Org's row yields `"not-found"`. `cloneFlow` and the Node clone in `apps/web/src/server/library.ts` accept a sample or an own row as source and always write `orgId` on the copy. `createFlow`/`importFlow` name clashes (`copyName`) are checked within the Org only. Engine-side `loadFlow`, `buildFlowSnapshot`, `buildVersionSnapshot`, `recordFlowVersion`, `flowLocks` stay unscoped.

- [ ] **Step 1: Failing tests** — A sees its Flows and the samples, not B's; `saveFlow(db, A, sampleFlowId, …)` and `saveFlow(db, A, flowOfB, …)` are not-found; `updateNode`/`deleteNode` on a sample Node are not-found; `cloneFlow(db, A, sampleFlowId, …)` creates a Flow with `orgId === A`; `createFlow` named like a Flow in B is not renamed; `listFlowHistory(db, A, flowOfB)` is empty.
- [ ] **Step 2: Run and see them fail.** — [ ] **Step 3: Implement.** — [ ] **Step 4: Run** the db suite → PASS.
- [ ] **Step 5: Commit** — `feat(db): scope flows and nodes by organization`.

### Task 6: Scope Batches, Runs, human requests and the audit log by Org

**Files:**
- Modify: `packages/db/src/runs.ts`, `packages/db/src/human.ts`, `packages/db/src/audit.ts`, `packages/db/src/machines.ts` (`deleteMachine` audit only)
- Test: `packages/db/test/runs-org.test.ts` (new)

**Interfaces:**
- Produces:
  - `StartBatchInput` gains `orgId: string`; `startBatch` writes it on the Batch, each Run and the audit entry, and fails with the existing not-found result when a Ticket, Project or Flow is not the Org's own (a sample Flow is allowed).
  - `orgId: string` as second parameter of `listRuns`, `listPullRequests`, `runStateCounts`, `getRunView`, `cancelRun`, `retryRun`, `respondToHuman`, `humanRequestsOfRun`, `openHumanRequests`, `countOpenHumanRequests`, `listAudit`, `auditOfSubject`, `nodeAttemptHistory`, `attachmentsOfRun`. Another Org's Run: views `null`, actions `"not-found"`.
  - Any function here that writes an `audit_entry` for an Org action writes its `orgId`; Machine and Pairing audit entries keep `org_id` null (Machines are not an Org's).
  - Gateway-only functions (`getRun`, `updateRun`, `moveRun`, `createAttempt`, `finishAttempt`, `runningRuns`, `interruptRun`, `askHuman`, `logChunksOf`, …) stay unscoped. If the Gateway calls one that gained `orgId` (check `apps/gateway/src`), keep an unscoped `…ForGateway` twin for it and list it in the PR description for plan B.

- [ ] **Step 1: Failing tests** — Runs started in A and B: `listRuns(db, A, {})` has only A's; `getRunView(db, A, runOfB)` is `null`; `cancelRun(db, A, runOfB, …)` is not-found and B's Run is still queued; `countOpenHumanRequests(db, A)` counts A's only; `respondToHuman(db, A, requestOfB, …)` is not-found; `startBatch` in A with a Ticket of B fails; `listAudit(db, A, {})` excludes B's entries and app-level ones.
- [ ] **Step 2: Run and see them fail.** — [ ] **Step 3: Implement.** — [ ] **Step 4: Run** `pnpm --filter @clauderon/db test && pnpm --filter @clauderon/gateway test` → PASS.
- [ ] **Step 5: Commit** — `feat(db): scope runs and the audit log by organization`.

### Task 7: The web app works in the Member's Org with role checks

**Files:**
- Modify: `apps/web/src/server/runtime.ts`, `apps/web/src/server/deps.ts`, `apps/web/src/server/{projects,github-access,flows,library,runs,start,tickets,grill-answers,members,machines,tour}.ts`, the pages and actions under `apps/web/src/app/(app)/` and `apps/web/src/app/api/flows/` that call them
- Test: `apps/web/test/m1.test.ts`, `m2.test.ts`, `m3.test.ts`, `github-access.test.ts`, `members.test.ts`, plus new `apps/web/test/org-roles.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 3–6.
- Produces:
  - `type OrgContext = { id: string; slug: string; name: string; role: OrgRole }` in `deps.ts`.
  - `requireOrg(): Promise<{ member: Member; org: OrgContext }>` in `runtime.ts`: the signed-in Member's first membership (`membershipsOf(...)[0]`). With none, it calls `joinLegacyOrg(db, member.id, isOperator ? "owner" : "member")` first, so a session opened before the migration (up to 24 h) keeps working and Operators become Owners without signing in again. Plan B replaces the choice with the URL slug; keep the signature.
  - Server functions that call scoped queries take `org: OrgContext` right after `deps`.
  - `canManageProjects(org)` → `can(org.role, "manage-projects")`; setting/removing the GitHub token → `can(org.role, "manage-github-token")`, else `"not-found"` as today.
  - Unchanged (app-level until plan C/D): the allowlist on the Members page stays Operator-only; removing any Machine stays "its owner or an Operator".

- [ ] **Step 1: Failing test `org-roles.test.ts`** — an Admin of A enables a Project in A; a Member of A gets `"not-found"` for enabling a Project and for setting the GitHub token; an Operator who is only a Member of A is refused too (Org roles, not the Operator flag, decide Org work); a Member of A cannot see B's Runs through `viewRuns`.
- [ ] **Step 2: Run** `pnpm --filter @clauderon/web exec vitest run test/org-roles.test.ts` → FAIL.
- [ ] **Step 3: Implement** `requireOrg` and thread `org` through; switch every `(app)` page and action from `requireMember()` to `requireOrg()` where it reads or writes Org data.
- [ ] **Step 4: Fix the existing web tests** to create an Org and memberships (fixtures from Tasks 2–3), then run `pnpm lint && pnpm typecheck && pnpm test` → all PASS.
- [ ] **Step 5: Smoke test** — `pnpm db:up`, migrate a copy of the dev database (`set -a; . ./.env; set +a; pnpm db:migrate`), `pnpm dev`, sign in: Tickets, Runs, Flows, Projects and Members pages load and show the existing data; start one Run on a paired Machine.
- [ ] **Step 6: Commit** — `feat(web): work inside the member's organization`.

### Task 8: Record the decision

**Files:**
- Create: `docs/adr/0013-organizations-are-the-tenant-boundary.md`
- Modify: `CONTEXT.md` (add Organization, Membership, Role, Invitation; Member: no longer "on the app's allowlist" once plan C lands — note it as planned), `docs/requirements/v1-requirements.md` only if it states one team as a requirement (point to the ADR)

- [ ] **Step 1: Write the ADR** — context (one team, allowlist, Operator holds the token), decision (the Decisions list above, plus the A–D rollout and the expand/backfill/contract migrations), consequences (every query carries `orgId`; samples read-only; Machines shared across Orgs; Operators keep no UI).
- [ ] **Step 2: Update `CONTEXT.md`** with the four terms, in its existing style.
- [ ] **Step 3: Commit** — `docs(adr): organizations are the tenant boundary`.
- [ ] **Step 4: Open a draft PR into `staging`** titled `feat: organizations as the tenant boundary (plan A)`, body What / Why / How tested, listing any `…ForGateway` twins for plan B.
