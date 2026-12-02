import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { snapshotFlow, validateFlow, type FlowSnapshot, type NodeInput, type NodeKind, type NodeOutput, type RunInput, type SnapshotNode } from "@clauderon/core";
import { attemptsOfRun, cancelRun, getRun, openHumanRequests, respondToHuman, retryRun, sql, startBatch, type Db } from "@clauderon/db";
import { createTestDatabase, machineRow, memberRow, orgRow, projectRow, sampleFlowId, ticketRow, type FakeAgent, type TestDatabase } from "@clauderon/testing";
import type { Payload } from "@clauderon/protocol";
import { startGateway } from "./harness";

// Flow validation scenarios (docs/testing/flow-test-plan.md): real-world Flows run end to end
// through the real Run engine and Postgres, with a scripted Agent standing in for the Machine.

const TOKEN = "qa-machine-token";

let test: TestDatabase;
let db: Db;
const acme = () => orgRow(db).then((o) => o.id);

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  await db.execute(sql`truncate member, machine, pairing, project, ticket, batch, run, attempt, output, log_chunk, audit_entry, human_request cascade`);
});

type Spec = {
  key: string;
  kind: NodeKind;
  inputs?: NodeInput[];
  outputs?: NodeOutput[];
  command?: string;
  enabled?: string[];
  sessionFrom?: string;
  x?: number;
  y?: number;
};

const req = (name: string, type: NodeInput["type"] = name as NodeInput["type"]): NodeInput => ({ name, type, required: true });
const opt = (name: string, type: NodeInput["type"] = name as NodeInput["type"]): NodeInput => ({ name, type, required: false });
const out = (name: string, type: NodeOutput["type"] = name as NodeOutput["type"], optional = false): NodeOutput => ({ name, type, optional });

/**
 * A Flow snapshot from short specs. Each Agent Node's instructions are `STEP:<key>` and each
 * Command Node's command is `step <key>`, so the scripted Agent knows which Node it runs.
 */
function flow(name: string, specs: Spec[], edges: [string, string, string, string][]) {
  const ids = new Map(specs.map((s) => [s.key, randomUUID()]));
  const nodes: SnapshotNode[] = specs.map((s, i) => ({
    id: ids.get(s.key)!,
    nodeId: randomUUID(),
    name: s.key,
    kind: s.kind,
    instructions: `STEP:${s.key}`,
    command: s.kind === "command" ? (s.command ?? `step ${s.key}`) : null,
    inputs: s.inputs ?? [],
    outputs: s.outputs ?? [],
    extraInstructions: "",
    enabledOptionalOutputs: s.enabled ?? [],
    sessionFrom: s.sessionFrom ? ids.get(s.sessionFrom)! : null,
    x: s.x ?? i * 200,
    y: s.y ?? 0,
  }));
  const snapshot: FlowSnapshot = {
    name,
    nodes,
    edges: edges.map(([from, fromOutput, to, toInput]) => ({ id: randomUUID(), fromFlowNodeId: ids.get(from)!, fromOutput, toFlowNodeId: ids.get(to)!, toInput })),
  };
  const { flow: graph, library } = snapshotFlow(snapshot);
  return { snapshot, ids, problems: validateFlow(graph, library) };
}

type NodeRun = Payload<"node.run">;
type Reply = { outputs?: Record<string, unknown>; error?: string; exitCode?: number; tail?: string; pullRequest?: { number: number; url: string }; sessionId?: string; hold?: true };

/** Which Node a `node.run` is for, from its prompt or command. */
const stepOf = (run: NodeRun) => (run.kind === "command" ? run.command!.replace(/^step /, "") : /STEP:([\w-]+)/.exec(run.prompt ?? "")?.[1] ?? "?");

/**
 * An Agent that passes the login check, prepares a worktree per Run and answers each Node from
 * `script` (by step key). A reply with `hold` waits until the test calls `release`.
 */
function scriptAgent(agent: FakeAgent, script: Record<string, (run: NodeRun) => Reply>) {
  const held: { run: NodeRun; send: () => void }[] = [];
  let commit = 0;
  agent.respond("machine.checkLogins", (_, a) =>
    a.send("machine.logins", { claude: true, gh: true, ghAccount: "qa", tokenRepos: ["acme/web"], checkedAt: new Date().toISOString() }),
  );
  agent.respond("workspace.prepare", ({ runId }, a) => a.send("workspace.ready", { runId, worktreePath: `/qa/runs/${runId}` }));
  agent.respond("node.run", (run, a) => {
    const reply = script[stepOf(run)]?.(run) ?? {};
    const send = () => {
      // A real Agent streams every line, so a command's tail is in its log too.
      a.send("node.log", { attemptId: run.attemptId, seq: 0, stream: "stdout", text: run.kind === "command" ? (reply.tail ?? "ok") : `ran ${stepOf(run)}` });
      const headCommit = `c${++commit}`;
      if (run.kind === "agent") {
        a.send("node.usage", { attemptId: run.attemptId, inputTokens: 1000, outputTokens: 100 });
        a.send("node.result", {
          attemptId: run.attemptId,
          exitCode: reply.error ? 1 : 0,
          result: reply.outputs ? { outputs: reply.outputs } : undefined,
          sessionId: reply.sessionId ?? `session-${run.attemptId}`,
          headCommit,
          ...(reply.error ? { error: reply.error } : {}),
        });
      } else {
        const exitCode = reply.exitCode ?? 0;
        a.send("node.result", {
          attemptId: run.attemptId,
          exitCode,
          result: { tail: reply.tail ?? "ok", ...(reply.pullRequest ? { pullRequest: reply.pullRequest } : {}) },
          headCommit,
          ...(exitCode !== 0 ? { error: `Command exited ${exitCode}` } : {}),
        });
      }
    };
    if (reply.hold) held.push({ run, send });
    else send();
  });
  return {
    held,
    release: (attemptId: string) => {
      const at = held.findIndex((h) => h.run.attemptId === attemptId);
      held.splice(at, 1)[0]!.send();
    },
  };
}

async function setup(slots = 2) {
  const member = await memberRow(db, "qa@example.com", "QA");
  const machine = await machineRow(db, member.id, { slots, token: TOKEN });
  const project = await projectRow(db);
  const ctx = await startGateway(db, TOKEN);
  const flowId = await sampleFlowId(db);

  /** Starts Runs of `snapshot`: one per input (no Ticket), or one per Ticket number. */
  const start = async (snapshot: FlowSnapshot, runs: { input?: RunInput; ticket?: number }[], extraInstructions = "") => {
    const ticketIds: string[] = [];
    for (const r of runs) if (r.ticket) ticketIds.push((await ticketRow(db, project.id, r.ticket, { title: `Bug ${r.ticket}`, body: `Totals are wrong (${r.ticket})` })).id);
    const direct = runs.filter((r) => r.input).map((r, i) => ({ projectId: project.id, title: `Run ${i + 1}`, input: r.input! }));
    const started = await startBatch(db, { orgId: project.orgId!, flowId, flowSnapshot: snapshot, starter: member, machineId: machine.id, extraInstructions, ticketIds, direct }, ctx.clock.now());
    if (!started.ok) throw new Error(`start failed: ${started.reason}`);
    await ctx.gateway.engine.schedule(machine.id);
    await ctx.flush();
    return started.runIds;
  };

  /** The latest Attempt of every Node of the current pass, by step key. */
  const states = async (runId: string) => {
    const run = (await getRun(db, runId))!;
    const snapshot = run.flowSnapshot as FlowSnapshot;
    const attempts = (await attemptsOfRun(db, runId)).filter((a) => !a.superseded);
    return Object.fromEntries(snapshot.nodes.map((n) => [n.name, attempts.filter((a) => a.flowNodeId === n.id).at(-1)?.state ?? "not reached"]));
  };

  const outputsOf = async (runId: string, key: string) => {
    const run = (await getRun(db, runId))!;
    const node = (run.flowSnapshot as FlowSnapshot).nodes.find((n) => n.name === key)!;
    const attempt = (await attemptsOfRun(db, runId)).filter((a) => !a.superseded && a.flowNodeId === node.id).at(-1);
    return Object.fromEntries((attempt?.outputs ?? []).map((o) => [o.name, o.value]));
  };

  const runsOf = (agent: FakeAgent, runId: string) => agent.of("node.run").filter((r) => r.runId === runId);

  const respond = async (runId: string, action: Parameters<typeof respondToHuman>[4]) => {
    const open = (await openHumanRequests(db, await acme())).filter((r) => r.runId === runId);
    expect(open).toHaveLength(1);
    const result = await respondToHuman(db, await acme(), open[0]!.request.id, member.email, action, ctx.clock.now());
    await ctx.gateway.engine.resume(runId);
    await ctx.flush();
    return result;
  };

  const retry = async (runId: string, key: string, note = "") => {
    const run = (await getRun(db, runId))!;
    const node = (run.flowSnapshot as FlowSnapshot).nodes.find((n) => n.name === key)!;
    const result = await retryRun(db, await acme(), runId, node.id, note, member.email, ctx.clock.now());
    await ctx.gateway.engine.schedule(machine.id);
    await ctx.flush();
    return result;
  };

  return { member, machine, project, ...ctx, start, states, outputsOf, runsOf, respond, retry };
}

describe("S1 Basic sequential workflow", () => {
  it("runs plan → draft → summarise in order and hands each Output to the next Node", async () => {
    const { snapshot, problems } = flow(
      "Sequential",
      [
        { key: "input", kind: "input", outputs: [out("plan")] },
        { key: "draft", kind: "agent", inputs: [req("plan")], outputs: [out("spec")] },
        { key: "summarise", kind: "agent", inputs: [req("spec")], outputs: [out("summary")] },
      ],
      [
        ["input", "plan", "draft", "plan"],
        ["draft", "spec", "summarise", "spec"],
      ],
    );
    expect(problems).toEqual([]);
    const ctx = await setup();
    scriptAgent(ctx.agent, {
      draft: () => ({ outputs: { spec: "SPEC-FROM-DRAFT" } }),
      summarise: () => ({ outputs: { summary: "SUMMARY" } }),
    });
    const [runId] = await ctx.start(snapshot, [{ input: { type: "plan", value: "PLAN-TEXT" } }], "BATCH-NOTE");

    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded" });
    expect(await ctx.states(runId!)).toEqual({ input: "succeeded", draft: "succeeded", summarise: "succeeded" });
    const [draft, summarise] = ctx.runsOf(ctx.agent, runId!);
    expect(stepOf(draft!)).toBe("draft");
    expect(draft!.prompt).toContain("## plan\n\nPLAN-TEXT");
    expect(draft!.prompt).toContain("BATCH-NOTE");
    expect(summarise!.prompt).toContain("## spec\n\nSPEC-FROM-DRAFT");
    // Context does not leak: the second Node only gets what is wired to it.
    expect(summarise!.prompt).not.toContain("PLAN-TEXT");
    expect(await ctx.outputsOf(runId!, "summarise")).toEqual({ summary: "SUMMARY" });
    // Both Agent Nodes ran in the same worktree of this Run.
    expect(new Set(ctx.runsOf(ctx.agent, runId!).map((r) => r.worktreePath))).toEqual(new Set([`/qa/runs/${runId}`]));
  });
});

describe("S2 Bug-fixing workflow", () => {
  const bugFix = () =>
    flow(
      "Bug fix",
      [
        { key: "ticket", kind: "input", outputs: [out("issue")] },
        { key: "fix", kind: "agent", inputs: [req("issue")], outputs: [out("branch"), out("summary", "summary", true)], enabled: ["summary"] },
        { key: "tests", kind: "command", inputs: [req("branch")], outputs: [out("test-result")] },
        { key: "pr", kind: "command", command: "clauderon-open-pr", inputs: [req("branch"), opt("test-result"), opt("summary")], outputs: [out("pull-request", "pull-request", true)], enabled: ["pull-request"] },
      ],
      [
        ["ticket", "issue", "fix", "issue"],
        ["fix", "branch", "tests", "branch"],
        ["fix", "branch", "pr", "branch"],
        ["fix", "summary", "pr", "summary"],
        ["tests", "test-result", "pr", "test-result"],
      ],
    );

  it("fixes the issue, runs the tests and opens a pull request with the summary and test result", async () => {
    const { snapshot, problems } = bugFix();
    expect(problems).toEqual([]);
    const ctx = await setup();
    scriptAgent(ctx.agent, {
      fix: () => ({ outputs: { summary: "Rounded totals to cents" } }),
      tests: () => ({ tail: "12 passing" }),
      "clauderon-open-pr": () => ({ pullRequest: { number: 9, url: "https://github.com/acme/web/pull/9" } }),
    });
    const [runId] = await ctx.start(snapshot, [{ ticket: 501 }]);

    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded", pullRequestNumber: 9 });
    const [fix, , pr] = ctx.runsOf(ctx.agent, runId!);
    expect(fix!.prompt).toContain("Totals are wrong (501)");
    expect(fix!.env).toEqual({ CLAUDERON_EXPECT_COMMIT: "1" });
    expect(pr!.env).toMatchObject({ CLAUDERON_ISSUE_NUMBER: "501", CLAUDERON_SUMMARY: "Rounded totals to cents", CLAUDERON_TEST_RESULT: "Exit code 0\n\n12 passing" });
  });

  it("stops at failing tests, then a Retry from the fix gets the failure context and succeeds", async () => {
    const { snapshot } = bugFix();
    const ctx = await setup();
    let testRuns = 0;
    scriptAgent(ctx.agent, {
      fix: () => ({ outputs: { summary: "Rounded totals" } }),
      tests: () => (++testRuns === 1 ? { exitCode: 1, tail: "FAIL totals.test.ts: expected 10.00" } : { tail: "12 passing" }),
      "clauderon-open-pr": () => ({ pullRequest: { number: 10, url: "https://github.com/acme/web/pull/10" } }),
    });
    const [runId] = await ctx.start(snapshot, [{ ticket: 502 }]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "failed", failureReason: "Command exited 1" });
    expect(await ctx.states(runId!)).toEqual({ ticket: "succeeded", fix: "succeeded", tests: "failed", pr: "not reached" });

    expect(await ctx.retry(runId!, "fix", "Totals must round half up")).toMatchObject({ ok: true });
    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded", pullRequestNumber: 10 });
    const fixes = ctx.runsOf(ctx.agent, runId!).filter((r) => stepOf(r) === "fix");
    expect(fixes).toHaveLength(2);
    expect(fixes[1]!.prompt).toContain("FAIL totals.test.ts: expected 10.00");
    expect(fixes[1]!.prompt).toContain("Totals must round half up");
    // Every Attempt is kept; the superseded ones are marked, and the fix Node shows Attempt 2.
    const attempts = await attemptsOfRun(db, runId!);
    expect(attempts.filter((a) => a.superseded).length).toBe(2);
    const snap = (await getRun(db, runId!))!.flowSnapshot as FlowSnapshot;
    const numbers = Object.fromEntries(attempts.filter((a) => !a.superseded).map((a) => [snap.nodes.find((n) => n.id === a.flowNodeId)!.name, a.number]));
    expect(numbers).toEqual({ ticket: 1, fix: 2, tests: 2, pr: 1 });
  });
});

describe("S3 Code review workflow", () => {
  it("reviews a pull request Input, a person approves the review, and the review is the Run's Output", async () => {
    const { snapshot, problems } = flow(
      "Review a PR",
      [
        { key: "input", kind: "input", outputs: [out("pull-request")] },
        { key: "review", kind: "agent", inputs: [req("pull-request")], outputs: [out("review")] },
        { key: "approve", kind: "approve", inputs: [req("review")], outputs: [out("review")] },
      ],
      [
        ["input", "pull-request", "review", "pull-request"],
        ["review", "review", "approve", "review"],
      ],
    );
    expect(problems).toEqual([]);
    const ctx = await setup();
    scriptAgent(ctx.agent, { review: () => ({ outputs: { review: "LGTM with one nit" } }) });
    const [runId] = await ctx.start(snapshot, [{ input: { type: "pull-request", value: { number: 42, url: "https://github.com/acme/web/pull/42" } } }]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "waiting_for_human" });
    expect(ctx.runsOf(ctx.agent, runId!)[0]!.prompt).toContain('"number": 42');

    expect(await ctx.respond(runId!, { decision: "approve" })).toMatchObject({ ok: true });
    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded" });
    expect(await ctx.outputsOf(runId!, "approve")).toEqual({ review: "LGTM with one nit" });
  });
});

describe("S4 Conditional workflow (presence of an optional Output)", () => {
  const conditional = () =>
    flow(
      "Triage",
      [
        { key: "input", kind: "input", outputs: [out("text")] },
        { key: "triage", kind: "agent", inputs: [req("text")], outputs: [out("decision"), out("plan", "plan", true)], enabled: ["plan"] },
        { key: "implement", kind: "agent", inputs: [req("plan")], outputs: [out("summary")], y: 0 },
        { key: "report", kind: "agent", inputs: [req("decision")], outputs: [out("summary")], y: 100 },
      ],
      [
        ["input", "text", "triage", "text"],
        ["triage", "plan", "implement", "plan"],
        ["triage", "decision", "report", "decision"],
      ],
    );

  it("runs the branch whose input was produced and skips the other as not reached; the Run succeeds", async () => {
    const { snapshot, problems } = conditional();
    expect(problems).toEqual([]);
    const ctx = await setup();
    scriptAgent(ctx.agent, {
      triage: (run) => (run.prompt!.includes("needs work") ? { outputs: { decision: "implement", plan: "1. Do it" } } : { outputs: { decision: "won't fix" } }),
      implement: () => ({ outputs: { summary: "done" } }),
      report: () => ({ outputs: { summary: "reported" } }),
    });
    const [work, skip] = await ctx.start(snapshot, [{ input: { type: "text", value: "needs work" } }, { input: { type: "text", value: "a duplicate" } }]);

    expect(await getRun(db, work!)).toMatchObject({ state: "succeeded" });
    expect(await ctx.states(work!)).toEqual({ input: "succeeded", triage: "succeeded", implement: "succeeded", report: "succeeded" });
    expect(await getRun(db, skip!)).toMatchObject({ state: "succeeded" });
    expect(await ctx.states(skip!)).toEqual({ input: "succeeded", triage: "succeeded", implement: "not reached", report: "succeeded" });
  });
});

describe("S5 Workflow requiring human approval", () => {
  const approval = () =>
    flow(
      "Plan, approve, code",
      [
        { key: "input", kind: "input", outputs: [out("issue")] },
        { key: "plan", kind: "agent", inputs: [req("issue")], outputs: [out("plan")] },
        { key: "approve", kind: "approve", inputs: [req("plan")], outputs: [out("plan")] },
        { key: "code", kind: "agent", inputs: [req("plan")], outputs: [out("summary")] },
      ],
      [
        ["input", "issue", "plan", "issue"],
        ["plan", "plan", "approve", "plan"],
        ["approve", "plan", "code", "plan"],
      ],
    );

  it("waits for a person; a Reject fails the Run, and a Retry carries the feedback to the plan Node", async () => {
    const { snapshot, problems } = approval();
    expect(problems).toEqual([]);
    const ctx = await setup();
    let plans = 0;
    scriptAgent(ctx.agent, {
      plan: () => ({ outputs: { plan: `PLAN v${++plans}` } }),
      code: () => ({ outputs: { summary: "coded" } }),
    });
    const [runId] = await ctx.start(snapshot, [{ ticket: 601 }]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "waiting_for_human" });

    await ctx.respond(runId!, { decision: "reject", feedback: "Add a migration step" });
    expect(await getRun(db, runId!)).toMatchObject({ state: "failed", failureReason: "Rejected at “approve”: Add a migration step" });

    await ctx.retry(runId!, "plan");
    const planRuns = ctx.runsOf(ctx.agent, runId!).filter((r) => stepOf(r) === "plan");
    expect(planRuns[1]!.prompt).toContain("Add a migration step");
    expect(await getRun(db, runId!)).toMatchObject({ state: "waiting_for_human" });

    await ctx.respond(runId!, { decision: "approve" });
    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded" });
    expect(ctx.runsOf(ctx.agent, runId!).find((r) => stepOf(r) === "code")!.prompt).toContain("PLAN v2");
  });

  it("can be cancelled while it waits; the open request is closed", async () => {
    const { snapshot } = approval();
    const ctx = await setup();
    scriptAgent(ctx.agent, { plan: () => ({ outputs: { plan: "P" } }) });
    const [runId] = await ctx.start(snapshot, [{ ticket: 602 }]);
    const cancelled = await cancelRun(db, await acme(), runId!, ctx.member.email, ctx.clock.now());
    expect(cancelled).toMatchObject({ ok: true, from: "waiting_for_human" });
    expect(await openHumanRequests(db, await acme())).toEqual([]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "cancelled" });
  });
});

describe("S6 Workflow with a deliberately failing node", () => {
  it("fails at the Agent that left out a required Output, with an actionable reason; Retry from it succeeds", async () => {
    const { snapshot } = flow(
      "Spec then plan",
      [
        { key: "input", kind: "input", outputs: [out("text")] },
        { key: "spec", kind: "agent", inputs: [req("text")], outputs: [out("spec")] },
        { key: "plan", kind: "agent", inputs: [req("spec")], outputs: [out("plan")] },
      ],
      [
        ["input", "text", "spec", "text"],
        ["spec", "spec", "plan", "spec"],
      ],
    );
    const ctx = await setup();
    let specs = 0;
    scriptAgent(ctx.agent, {
      spec: () => (++specs === 1 ? { outputs: { wrong: "x" } } : { outputs: { spec: "S" } }),
      plan: () => ({ outputs: { plan: "P" } }),
    });
    const [runId] = await ctx.start(snapshot, [{ input: { type: "text", value: "T" } }]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "failed", failureReason: "Unknown Output wrong" });
    expect(await ctx.retry(runId!, "plan")).toMatchObject({ ok: false, reason: "after-failure" });
    expect(await ctx.retry(runId!, "spec")).toMatchObject({ ok: true });
    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded" });
  });

  it("interrupts a Run whose Machine goes silent and lets a person retry it", async () => {
    const { snapshot } = flow(
      "One step",
      [
        { key: "input", kind: "input", outputs: [out("text")] },
        { key: "work", kind: "agent", inputs: [req("text")], outputs: [out("summary")] },
      ],
      [["input", "text", "work", "text"]],
    );
    const ctx = await setup();
    let works = 0;
    scriptAgent(ctx.agent, { work: () => (++works === 1 ? { hold: true } : { outputs: { summary: "ok" } }) });
    const [runId] = await ctx.start(snapshot, [{ input: { type: "text", value: "T" } }]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "running" });

    ctx.agent.stopBeating();
    await ctx.clock.advance(31_000);
    await ctx.flush();
    expect(await getRun(db, runId!)).toMatchObject({ state: "interrupted" });

    // The silent socket was dropped; the Agent says hello again, without the lost Attempt.
    ctx.reconnect({ liveAttempts: [] });
    ctx.agent.beatEvery(ctx.clock);
    await ctx.flush();
    await ctx.retry(runId!, "work");
    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded" });
  });
});

describe("S7 Workflow with multiple dependent nodes", () => {
  it("joins two branches: the last Node runs once, after both, with both Outputs", async () => {
    const { snapshot, problems } = flow(
      "Diamond",
      [
        { key: "input", kind: "input", outputs: [out("issue")] },
        { key: "spec", kind: "agent", inputs: [req("issue")], outputs: [out("spec")], y: 0 },
        { key: "context", kind: "agent", inputs: [req("issue")], outputs: [out("context")], y: 100 },
        { key: "plan", kind: "agent", inputs: [req("spec"), req("context")], outputs: [out("plan")] },
      ],
      [
        ["input", "issue", "spec", "issue"],
        ["input", "issue", "context", "issue"],
        ["spec", "spec", "plan", "spec"],
        ["context", "context", "plan", "context"],
      ],
    );
    expect(problems).toEqual([]);
    const ctx = await setup();
    scriptAgent(ctx.agent, {
      spec: () => ({ outputs: { spec: "SPEC-A" } }),
      context: () => ({ outputs: { context: "CTX-B" } }),
      plan: () => ({ outputs: { plan: "P" } }),
    });
    const [runId] = await ctx.start(snapshot, [{ ticket: 701 }]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded" });
    const steps = ctx.runsOf(ctx.agent, runId!);
    expect(steps.map(stepOf)).toEqual(["spec", "context", "plan"]);
    expect(steps[2]!.prompt).toContain("## spec\n\nSPEC-A");
    expect(steps[2]!.prompt).toContain("## context\n\nCTX-B");
  });

  it("continues an earlier Node's Claude session when set to (fork), and starts fresh otherwise", async () => {
    const { snapshot } = flow(
      "Continued",
      [
        { key: "input", kind: "input", outputs: [out("issue")] },
        { key: "explore", kind: "agent", inputs: [req("issue")], outputs: [out("context")] },
        { key: "code", kind: "agent", inputs: [req("context")], outputs: [out("summary")], sessionFrom: "explore" },
      ],
      [
        ["input", "issue", "explore", "issue"],
        ["explore", "context", "code", "context"],
      ],
    );
    const ctx = await setup();
    await db.execute(sql`update machine set agent_version = '9.9.9'`);
    scriptAgent(ctx.agent, {
      explore: () => ({ outputs: { context: "Files: a.ts" }, sessionId: "explore-session" }),
      code: () => ({ outputs: { summary: "ok" }, sessionId: "code-session" }),
    });
    const [runId] = await ctx.start(snapshot, [{ ticket: 702 }]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded" });
    const [explore, code] = ctx.runsOf(ctx.agent, runId!);
    expect(explore!.resumeSessionId).toBeUndefined();
    expect(code).toMatchObject({ resumeSessionId: "explore-session", forkSession: true });
  });

  it("regression FLOW-B2: a Command Node gets its summary and test-result inputs whatever they are named", async () => {
    // A custom "Post a comment" Command Node whose summary input is called `notes`.
    const { snapshot, problems } = flow(
      "Notes to a command",
      [
        { key: "input", kind: "input", outputs: [out("text")] },
        { key: "write", kind: "agent", inputs: [req("text")], outputs: [out("summary"), out("test-result")] },
        { key: "post", kind: "command", inputs: [req("notes", "summary"), req("checks", "test-result")], outputs: [] },
      ],
      [
        ["input", "text", "write", "text"],
        ["write", "summary", "post", "notes"],
        ["write", "test-result", "post", "checks"],
      ],
    );
    expect(problems).toEqual([]);
    const ctx = await setup();
    scriptAgent(ctx.agent, { write: () => ({ outputs: { summary: "NOTES", "test-result": { exitCode: 0, tail: "3 passing" } } }) });
    const [runId] = await ctx.start(snapshot, [{ input: { type: "text", value: "T" } }]);
    expect(await getRun(db, runId!)).toMatchObject({ state: "succeeded" });
    const post = ctx.runsOf(ctx.agent, runId!).find((r) => stepOf(r) === "post")!;
    expect(post.env).toMatchObject({ CLAUDERON_SUMMARY: "NOTES", CLAUDERON_TEST_RESULT: "Exit code 0\n\n3 passing" });
  });

  it("regression FLOW-B1: an Approve Node with two inputs passes both through, so the Node after it runs", async () => {
    const { snapshot, problems } = flow(
      "Approve two things",
      [
        { key: "input", kind: "input", outputs: [out("issue")] },
        { key: "plan", kind: "agent", inputs: [req("issue")], outputs: [out("plan"), out("spec")] },
        { key: "approve", kind: "approve", inputs: [req("plan"), req("spec")], outputs: [out("plan"), out("spec")] },
        { key: "code", kind: "agent", inputs: [req("plan"), req("spec")], outputs: [out("summary")] },
      ],
      [
        ["input", "issue", "plan", "issue"],
        ["plan", "plan", "approve", "plan"],
        ["plan", "spec", "approve", "spec"],
        ["approve", "plan", "code", "plan"],
        ["approve", "spec", "code", "spec"],
      ],
    );
    expect(problems).toEqual([]);
    const ctx = await setup();
    scriptAgent(ctx.agent, { plan: () => ({ outputs: { plan: "P", spec: "S" } }), code: () => ({ outputs: { summary: "ok" } }) });
    const [runId] = await ctx.start(snapshot, [{ ticket: 703 }]);
    await ctx.respond(runId!, { decision: "approve" });
    // Before the fix only `plan` passed through, `code` was not reached and the Run still "succeeded".
    expect(await ctx.outputsOf(runId!, "approve")).toEqual({ plan: "P", spec: "S" });
    expect(await ctx.states(runId!)).toMatchObject({ code: "succeeded" });
  });
});

describe("S8 Workflow with concurrent execution", () => {
  it("runs Runs side by side up to the Slots, keeps each Run's context, worktree and session apart, and queues the rest", async () => {
    const { snapshot } = flow(
      "Echo",
      [
        { key: "input", kind: "input", outputs: [out("text")] },
        { key: "echo", kind: "agent", inputs: [req("text")], outputs: [out("summary")] },
      ],
      [["input", "text", "echo", "text"]],
    );
    const ctx = await setup(2);
    const { held, release } = scriptAgent(ctx.agent, { echo: (run) => ({ hold: true, outputs: { summary: `echo ${/VALUE-\d/.exec(run.prompt!)![0]}` } }) });
    const runIds = await ctx.start(snapshot, [1, 2, 3].map((n) => ({ input: { type: "text" as const, value: `VALUE-${n}` } })));

    expect(await Promise.all(runIds.map(async (id) => (await getRun(db, id))!.state))).toEqual(["running", "running", "queued"]);
    expect(held).toHaveLength(2);
    // Finish the second first: order of completion does not mix the Runs up.
    release(held.find((h) => h.run.runId === runIds[1])!.run.attemptId);
    await ctx.flush();
    expect((await getRun(db, runIds[2]!))!.state).toBe("running");
    for (const h of [...held]) release(h.run.attemptId);
    await ctx.flush();

    for (const [i, id] of runIds.entries()) {
      expect(await getRun(db, id)).toMatchObject({ state: "succeeded" });
      expect(await ctx.outputsOf(id, "echo")).toEqual({ summary: `echo VALUE-${i + 1}` });
      const [echo] = ctx.runsOf(ctx.agent, id);
      expect(echo!.worktreePath).toBe(`/qa/runs/${id}`);
      for (const other of [1, 2, 3].filter((n) => n !== i + 1)) expect(echo!.prompt).not.toContain(`VALUE-${other}`);
    }
    const branches = await Promise.all(runIds.map(async (id) => (await getRun(db, id))!.branch));
    expect(new Set(branches).size).toBe(3);
  });

  it("cancels one running Run without disturbing the other", async () => {
    const { snapshot } = flow(
      "Echo",
      [
        { key: "input", kind: "input", outputs: [out("text")] },
        { key: "echo", kind: "agent", inputs: [req("text")], outputs: [out("summary")] },
      ],
      [["input", "text", "echo", "text"]],
    );
    const ctx = await setup(2);
    const { held, release } = scriptAgent(ctx.agent, { echo: () => ({ hold: true, outputs: { summary: "ok" } }) });
    const [a, b] = await ctx.start(snapshot, [{ input: { type: "text", value: "A" } }, { input: { type: "text", value: "B" } }]);
    const cancelled = await cancelRun(db, await acme(), a!, ctx.member.email, ctx.clock.now());
    if (!cancelled.ok) throw new Error("cancel failed");
    await ctx.gateway.engine.cancelled({ machineId: ctx.machine.id, runId: a!, attemptIds: cancelled.cancelledAttemptIds });
    await ctx.flush();
    expect(ctx.agent.of("node.kill").map((k) => k.attemptId)).toEqual(cancelled.cancelledAttemptIds);
    // The killed Node's late result changes nothing.
    for (const h of [...held]) release(h.run.attemptId);
    await ctx.flush();
    expect(await getRun(db, a!)).toMatchObject({ state: "cancelled" });
    expect(await getRun(db, b!)).toMatchObject({ state: "succeeded" });
  });
});
