import { sql } from "drizzle-orm";
import type { FlowChange, FlowVersionKind, RunInput, Turn, VersionSnapshot } from "@clauderon/core";
import {
  bigint,
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

// Spec M0 §3. No secret is stored in the clear (NFR-1): session tokens are
// hashed, OAuth tokens are never kept, and the app's GitHub token is kept
// only encrypted with a key from the environment (ADR 0010).

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const ts = (name: string) => timestamp(name, { withTimezone: true });
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

export const nodeKind = pgEnum("node_kind", ["ticket", "input", "agent", "command", "approve", "grill"]);
export const runState = pgEnum("run_state", [
  "queued",
  "running",
  "waiting_for_human",
  "succeeded",
  "failed",
  "interrupted",
  "cancelled",
]);
export const attemptState = pgEnum("attempt_state", ["running", "waiting_for_human", "succeeded", "failed", "interrupted", "cancelled"]);
/** `turns`: an Agent or Grill session reached its turn limit and waits for Continue or Stop (#218). */
export const humanRequestKind = pgEnum("human_request_kind", ["approve", "grill", "turns"]);
export const logStream = pgEnum("log_stream", ["stdout", "stderr", "system"]);

export const member = pgTable("member", {
  id: id(),
  createdAt: createdAt(),
  email: text("email").notNull().unique(),
  name: text("name"),
  pictureUrl: text("picture_url"),
  lastSignInAt: ts("last_sign_in_at"),
  /** The Organization `/` opens: the one the Member worked in last (ADR 0013). */
  lastOrgId: uuid("last_org_id").references((): AnyPgColumn => organization.id, { onDelete: "set null" }),
});

export const orgRole = pgEnum("org_role", ["owner", "admin", "member"]);

/**
 * The tenant (ADR 0013): every Project, Ticket, Flow, Node, Batch, Run, the
 * GitHub token and audit entry belongs to one. Sample Flows and Nodes belong
 * to none; Machines stay their Member's, shared by all their Organizations.
 */
export const organization = pgTable("organization", {
  id: id(),
  createdAt: createdAt(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
});

/** A Member's place in an Organization, with their Role. */
export const membership = pgTable(
  "membership",
  {
    orgId: uuid("org_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    role: orgRole("role").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.orgId, t.memberId] }),
    index("membership_member_idx").on(t.memberId),
    // Exactly one Owner per Organization: ownership moves only by the Owner handing it over.
    uniqueIndex("membership_one_owner_idx")
      .on(t.orgId)
      .where(sql`${t.role} = 'owner'`),
  ],
);

/** An invitation to join an Organization by email; only the token's SHA-256 is kept. */
export const orgInvite = pgTable(
  "org_invite",
  {
    id: id(),
    createdAt: createdAt(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: orgRole("role").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    invitedByEmail: text("invited_by_email").notNull(),
  },
  (t) => [uniqueIndex("org_invite_org_email_idx").on(t.orgId, t.email)],
);

/** `org_id` where a row may belong to no Organization: samples, app-level audit entries. */
const orgId = () => uuid("org_id").references(() => organization.id);
/** `org_id` of rows that always belong to one Organization. */
const ownOrgId = () => uuid("org_id").notNull().references(() => organization.id);

/** Links a Google account to a Member for Auth.js; holds no tokens. */
export const memberAccount = pgTable(
  "member_account",
  {
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const allowlistEntry = pgTable("allowlist_entry", {
  email: text("email").primaryKey(),
  addedByEmail: text("added_by_email").notNull(),
  addedAt: ts("added_at").notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: id(),
    createdAt: createdAt(),
    /** SHA-256 of the cookie value; the value itself is never stored. */
    tokenHash: text("token_hash").notNull().unique(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => member.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    endedAt: ts("ended_at"),
  },
  (t) => [index("session_member_idx").on(t.memberId)],
);

export const auditEntry = pgTable(
  "audit_entry",
  {
    id: id(),
    createdAt: createdAt(),
    /** Null for app-level entries (Machines, Pairing, the allowlist). */
    orgId: orgId(),
    actorEmail: text("actor_email").notNull(),
    action: text("action").notNull(),
    subjectType: text("subject_type").notNull(),
    subjectId: text("subject_id").notNull(),
    detail: jsonb("detail").notNull().default({}),
    at: ts("at").notNull().defaultNow(),
  },
  (t) => [index("audit_entry_at_idx").on(t.at)],
);

/** What the Agent's doctor found (ADR 0007), as `machine.doctor` carries it. */
export type MachineDoctor = {
  checkedAt: string;
  checks: { id: string; title: string; status: "ok" | "warn" | "fail"; detail?: string; fix?: string }[];
};

/** What the Machine was using at its latest heartbeat, as `machine.usage` carries it. */
export type MachineUsage = { memoryUsedMb: number; diskFreeGb?: number; cpuPercent: number };

/**
 * One Member's Machine (ADR 0006): their own computer, paired with a token
 * whose SHA-256 hash is kept here. Pairing a new computer replaces the hash,
 * so the row, its Runs and its Slots stay. A null hash means not paired.
 */
export const machine = pgTable("machine", {
  id: id(),
  createdAt: createdAt(),
  memberId: uuid("member_id")
    .notNull()
    .unique()
    .references(() => member.id),
  /** Shown instead of "<owner>'s Machine" when set. */
  name: text("name"),
  tokenHash: text("token_hash").unique(),
  pairedAt: ts("paired_at"),
  // Facts from the Agent's latest hello.
  hostname: text("hostname"),
  os: text("os"),
  arch: text("arch"),
  agentVersion: text("agent_version"),
  processId: text("process_id"),
  cpus: integer("cpus"),
  memoryMb: integer("memory_mb"),
  diskGb: integer("disk_gb"),
  connected: boolean("connected").notNull().default(false),
  connectedAt: ts("connected_at"),
  lastHeartbeatAt: ts("last_heartbeat_at"),
  /** From the latest heartbeat; null until an Agent that reports it beats. */
  usage: jsonb("usage").$type<MachineUsage>(),
  lastReceivedId: bigint("last_received_id", { mode: "number" }).notNull().default(0),
  lastSentId: bigint("last_sent_id", { mode: "number" }).notNull().default(0),
  slots: integer("slots").notNull().default(2),
  claudeLoggedIn: boolean("claude_logged_in").notNull().default(false),
  ghLoggedIn: boolean("gh_logged_in").notNull().default(false),
  ghAccount: text("gh_account"),
  /** The Claude account's email and plan (e.g. `pro`) as Claude Code reports them; never a token. */
  claudeAccount: text("claude_account"),
  claudePlan: text("claude_plan"),
  /** `{ tokenRepos }`: the Projects' repositories the gh login reaches (POD-4). */
  ghTokenScope: jsonb("gh_token_scope").$type<{ tokenRepos: string[] }>(),
  loginsCheckedAt: ts("logins_checked_at"),
  /** The Agent's latest doctor report (ADR 0007); null from Agents that have none. */
  doctor: jsonb("doctor").$type<MachineDoctor>(),
});

/** A pairing code an Agent is showing (ADR 0006); approving it pairs the approver's Machine. */
export const pairing = pgTable("pairing", {
  id: id(),
  createdAt: createdAt(),
  code: text("code").notNull().unique(),
  tokenHash: text("token_hash").notNull().unique(),
  hostname: text("hostname").notNull(),
  os: text("os").notNull(),
  arch: text("arch").notNull(),
  expiresAt: ts("expires_at").notNull(),
  approvedAt: ts("approved_at"),
  approvedByMemberId: uuid("approved_by_member_id").references(() => member.id),
});

/**
 * An Organization's read-only GitHub token (PRJ-2, ADR 0010, ADR 0013), set by
 * an Owner or Admin on the Projects page. One row per Organization at most; the
 * token is AES-256-GCM encrypted with a key derived from `SESSION_SECRET`, and
 * only its last four characters are shown.
 */
export const githubAccess = pgTable("github_access", {
  orgId: uuid("org_id")
    .primaryKey()
    .references(() => organization.id, { onDelete: "cascade" }),
  tokenSealed: text("token_sealed").notNull(),
  tokenLast4: text("token_last4").notNull(),
  login: text("login").notNull(),
  setByEmail: text("set_by_email").notNull(),
  setAt: ts("set_at").notNull().defaultNow(),
});

export const project = pgTable(
  "project",
  {
    id: id(),
    createdAt: createdAt(),
    orgId: ownOrgId(),
    owner: text("owner").notNull(),
    repo: text("repo").notNull(),
    baseBranch: text("base_branch").notNull(),
    enabledByEmail: text("enabled_by_email").notNull(),
    // Last Sync (TIC-5): when, what it changed, and GitHub's error if it failed.
    lastSyncedAt: ts("last_synced_at"),
    syncSummary: jsonb("sync_summary").$type<{ added: number; updated: number; closed: number }>(),
    syncError: text("sync_error"),
  },
  // The same repository may be a Project in several Organizations (ADR 0013).
  (t) => [uniqueIndex("project_org_owner_repo_idx").on(t.orgId, t.owner, t.repo), index("project_org_idx").on(t.orgId)],
);

export const ticket = pgTable(
  "ticket",
  {
    id: id(),
    createdAt: createdAt(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => project.id),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    labels: jsonb("labels").notNull().default([]),
    authorLogin: text("author_login"),
    authorAssociation: text("author_association"),
    issueState: text("issue_state").notNull(),
    url: text("url").notNull(),
    syncedAt: ts("synced_at").notNull(),
  },
  (t) => [uniqueIndex("ticket_project_number_idx").on(t.projectId, t.number)],
);

/** `run.pending_retry`: set by Retry, cleared when the chosen Node's Attempt starts. */
export type PendingRetry = { flowNodeId: string; context: unknown; loginsChecked: boolean };

export type NodeInputJson = { name: string; type: string; required: boolean };
export type NodeOutputJson = { name: string; type: string; optional: boolean };

export const node = pgTable("node", {
  id: id(),
  createdAt: createdAt(),
  /** Stable key of a seeded sample Node, so seeding again updates it. */
  slug: text("slug").unique(),
  name: text("name").notNull(),
  kind: nodeKind("kind").notNull(),
  instructions: text("instructions").notNull().default(""),
  command: text("command"),
  inputs: jsonb("inputs").$type<NodeInputJson[]>().notNull().default([]),
  outputs: jsonb("outputs").$type<NodeOutputJson[]>().notNull().default([]),
  /** Agent and Grill (#218): the Claude model, null for the Member's default, and the turn limit, null for the default. */
  model: text("model"),
  maxTurns: integer("max_turns"),
  /** Grill (#274): when the Node may finish, null for the default (`all-answered`). */
  grillExit: text("grill_exit"),
  isSample: boolean("is_sample").notNull().default(false),
  /** Null exactly for a sample Node, which every Organization can use but none can change. */
  orgId: orgId(),
  updatedByEmail: text("updated_by_email").notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [index("node_org_idx").on(t.orgId), check("node_sample_has_no_org", sql`${t.isSample} = (${t.orgId} is null)`)]);

export const flow = pgTable("flow", {
  id: id(),
  createdAt: createdAt(),
  slug: text("slug").unique(),
  name: text("name").notNull(),
  isSample: boolean("is_sample").notNull().default(false),
  /** Null exactly for a sample Flow, which every Organization can use but none can change. */
  orgId: orgId(),
  clonedFromId: uuid("cloned_from_id"),
  updatedByEmail: text("updated_by_email").notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [index("flow_org_idx").on(t.orgId), check("flow_sample_has_no_org", sql`${t.isSample} = (${t.orgId} is null)`)]);

export const flowNode = pgTable("flow_node", {
  id: id(),
  createdAt: createdAt(),
  flowId: uuid("flow_id")
    .notNull()
    .references(() => flow.id, { onDelete: "cascade" }),
  nodeId: uuid("node_id")
    .notNull()
    .references(() => node.id),
  label: text("label"),
  extraInstructions: text("extra_instructions").notNull().default(""),
  enabledOptionalOutputs: jsonb("enabled_optional_outputs").$type<string[]>().notNull().default([]),
  /**
   * The placement of this Flow whose Claude session this one continues (ADR 0015); null starts fresh.
   * No foreign key: a save replaces every placement at once, and validation reports a missing source.
   */
  sessionFromFlowNodeId: uuid("session_from_flow_node_id"),
  x: real("x").notNull().default(0),
  y: real("y").notNull().default(0),
});

export const flowEdge = pgTable("flow_edge", {
  id: id(),
  createdAt: createdAt(),
  flowId: uuid("flow_id")
    .notNull()
    .references(() => flow.id, { onDelete: "cascade" }),
  fromFlowNodeId: uuid("from_flow_node_id")
    .notNull()
    .references(() => flowNode.id, { onDelete: "cascade" }),
  fromOutput: text("from_output").notNull(),
  toFlowNodeId: uuid("to_flow_node_id")
    .notNull()
    .references(() => flowNode.id, { onDelete: "cascade" }),
  toInput: text("to_input").notNull(),
});

/**
 * One version of a Flow (issue #181): a full, masked snapshot with a precomputed summary. No foreign
 * key to `flow`, so the history outlives a deleted Flow. Only the app reads it, never the Gateway.
 */
export const flowVersion = pgTable(
  "flow_version",
  {
    id: id(),
    flowId: uuid("flow_id").notNull(),
    /** The Flow's Organization, kept here because the history outlives the Flow; null for a sample's history. */
    orgId: orgId(),
    seq: integer("seq").notNull(),
    kind: text("kind").$type<FlowVersionKind>().notNull(),
    actorEmail: text("actor_email").notNull(),
    at: ts("at").notNull().defaultNow(),
    flowName: text("flow_name").notNull(),
    snapshot: jsonb("snapshot").$type<VersionSnapshot>().notNull(),
    summary: jsonb("summary").$type<FlowChange[]>().notNull().default([]),
    detail: jsonb("detail").$type<FlowVersionDetail>().notNull().default({}),
  },
  (t) => [
    uniqueIndex("flow_version_flow_seq_idx").on(t.flowId, t.seq),
    index("flow_version_kind_at_idx").on(t.kind, t.at),
    index("flow_version_org_idx").on(t.orgId),
  ],
);

export type FlowVersionDetail = { clonedFrom?: string; restoredFromVersionId?: string; nodeId?: string; nodeName?: string };

export const batch = pgTable("batch", {
  id: id(),
  createdAt: createdAt(),
  orgId: ownOrgId(),
  /** Null once its Flow was deleted; its Runs keep their Flow snapshot. */
  flowId: uuid("flow_id").references(() => flow.id, { onDelete: "set null" }),
  starterMemberId: uuid("starter_member_id")
    .notNull()
    .references(() => member.id),
  extraInstructions: text("extra_instructions").notNull().default(""),
});

export const run = pgTable(
  "run",
  {
    id: id(),
    createdAt: createdAt(),
    orgId: ownOrgId(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => batch.id),
    /** Null for a Run started from a Flow's non-issue Input. */
    ticketId: uuid("ticket_id").references(() => ticket.id),
    /** Set only on a Run without a Ticket; otherwise the Ticket says which Project. */
    projectId: uuid("project_id").references(() => project.id),
    title: text("title"),
    inputValue: jsonb("input_value").$type<RunInput>(),
    /** Null once its Flow was deleted; the Run keeps `flowSnapshot`, which has the Flow's name. */
    flowId: uuid("flow_id").references(() => flow.id, { onDelete: "set null" }),
    flowSnapshot: jsonb("flow_snapshot").notNull(),
    /** Null once its Machine was removed; only ended Runs can lose their Machine. */
    machineId: uuid("machine_id").references(() => machine.id, { onDelete: "set null" }),
    starterMemberId: uuid("starter_member_id")
      .notNull()
      .references(() => member.id),
      state: runState("state").notNull().default("queued"),
    queuedAt: ts("queued_at").notNull().defaultNow(),
    startedAt: ts("started_at"),
    endedAt: ts("ended_at"),
    branch: text("branch"),
    worktreePath: text("worktree_path"),
    pullRequestNumber: integer("pull_request_number"),
    pullRequestUrl: text("pull_request_url"),
    pullRequestState: text("pull_request_state"),
    /** Pull request state is refreshed at most once a minute (TIC-6). */
    pullRequestCheckedAt: ts("pull_request_checked_at"),
    failureReason: text("failure_reason"),
    /** A Retry waiting for its Node to start (RUN-7): the chosen Node and its retry context. */
    pendingRetry: jsonb("pending_retry").$type<PendingRetry>(),
  },
  (t) => [
    index("run_machine_queue_idx").on(t.machineId, t.state, t.queuedAt),
    index("run_org_idx").on(t.orgId, t.createdAt),
    // One Active Run per Ticket (TIC-7).
    uniqueIndex("run_one_active_per_ticket_idx")
      .on(t.ticketId)
      .where(sql`${t.state} not in ('succeeded', 'cancelled')`),
    check("run_ticket_or_project", sql`${t.ticketId} is not null or ${t.projectId} is not null`),
  ],
);

export const attempt = pgTable("attempt", {
  id: id(),
  createdAt: createdAt(),
  runId: uuid("run_id")
    .notNull()
    .references(() => run.id, { onDelete: "cascade" }),
  flowNodeId: uuid("flow_node_id").notNull(),
  number: integer("number").notNull(),
  state: attemptState("state").notNull().default("running"),
  startedAt: ts("started_at").notNull().defaultNow(),
  endedAt: ts("ended_at"),
  exitCode: integer("exit_code"),
  error: text("error"),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  /** The split of `inputTokens` (#105); null when the Agent did not send it. */
  cacheCreationTokens: integer("cache_creation_tokens"),
  cacheReadTokens: integer("cache_read_tokens"),
  /** One summary per turn of the Claude session (#105): sizes and names, never contents. Null when the Agent did not send it. */
  turns: jsonb("turns").$type<Turn[]>(),
  claudeSessionId: text("claude_session_id"),
  retryContext: jsonb("retry_context"),
  /** The Attempt whose Claude session this one forked (ADR 0015); null when it started a fresh session. */
  sessionSourceAttemptId: uuid("session_source_attempt_id"),
  /** Left out of the current pass by a later Retry (RUN-7); still shown on the Run page. */
  superseded: boolean("superseded").notNull().default(false),
});

export const output = pgTable("output", {
  id: id(),
  createdAt: createdAt(),
  attemptId: uuid("attempt_id")
    .notNull()
    .references(() => attempt.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type").notNull(),
  value: jsonb("value").notNull(),
});

export const humanRequest = pgTable("human_request", {
  id: id(),
  createdAt: createdAt(),
  attemptId: uuid("attempt_id")
    .notNull()
    .references(() => attempt.id, { onDelete: "cascade" }),
  kind: humanRequestKind("kind").notNull(),
  round: integer("round").notNull().default(1),
  questions: jsonb("questions"),
  response: jsonb("response"),
  respondedByEmail: text("responded_by_email"),
  respondedAt: ts("responded_at"),
});

export const logChunk = pgTable(
  "log_chunk",
  {
    id: id(),
    createdAt: createdAt(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempt.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    stream: logStream("stream").notNull(),
    text: text("text").notNull(),
    at: ts("at").notNull().defaultNow(),
  },
  (t) => [index("log_chunk_attempt_seq_idx").on(t.attemptId, t.seq)],
);

export const artifact = pgTable("artifact", {
  runId: uuid("run_id")
    .primaryKey()
    .references(() => run.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
  content: jsonb("content").notNull(),
});

/**
 * A file a Member attached when starting a plan or summary Run (ADR 0011). Its contents
 * are sealed with a key from `SESSION_SECRET` and cleared once the Agent has them;
 * the name and SHA-256 stay so the Agent can check the worktree still has the file.
 */
export const runAttachment = pgTable(
  "run_attachment",
  {
    id: id(),
    createdAt: createdAt(),
    runId: uuid("run_id")
      .notNull()
      .references(() => run.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    size: integer("size").notNull(),
    sha256: text("sha256").notNull(),
    /** Null once delivered. */
    sealed: bytea("sealed"),
    deliveredAt: ts("delivered_at"),
  },
  (t) => [uniqueIndex("run_attachment_run_name_idx").on(t.runId, t.name)],
);
