import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TRANSCRIPT_TIMEOUT_MS } from "@clauderon/core";
import { schema, seedSamples, sql, type Db, type Member } from "@clauderon/db";
import type { BrowserEvent, LinkSocket, Payload } from "@clauderon/protocol";
import { createTestDatabase, machineRow, memberRow, memorySocketPair, projectRow, startSampleBatch, ticketRow, type TestDatabase } from "@clauderon/testing";
import { startGateway } from "./harness";

const TOKEN = "ann-machine-token";

let test: TestDatabase;
let db: Db;

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  await db.execute(sql`truncate member, machine, node, flow, flow_version, project cascade`);
  await seedSamples(db);
});

const message = { role: "assistant" as const, at: "2026-12-01T10:00:00.000Z", text: "Reading app-secret-value now", calls: [{ tool: "Read", target: "src/a.ts" }] };

async function setup(agentVersion = "0.8.0+abc") {
  const ann = await memberRow(db, "ann@example.com", "Ann");
  const bob = await memberRow(db, "bob@example.com", "Bob");
  const machine = await machineRow(db, ann.id, { token: TOKEN });
  const project = await projectRow(db);
  const ticket = await ticketRow(db, project.id, 7);
  const started = await startGateway(db, TOKEN);
  started.reconnect({ agentVersion });
  await started.flush();
  const start = await startSampleBatch(db, ann, machine.id, [ticket.id], started.clock.now());
  if (!start.ok) throw new Error("start failed");
  const runId = start.runIds[0]!;
  const [run] = await db.select({ snapshot: schema.run.flowSnapshot }).from(schema.run).where(sql`${schema.run.id} = ${runId}`);
  const nodes = (run!.snapshot as { nodes: { id: string; name: string; kind: string }[] }).nodes.filter((n) => n.kind === "agent");
  const attempt = async (flowNodeId: string, values: Partial<typeof schema.attempt.$inferInsert> = {}) => {
    const [row] = await db
      .insert(schema.attempt)
      .values({ runId, flowNodeId, number: 1, state: "succeeded", ...values })
      .returning();
    return row!;
  };
  const [browser, gatewaySide] = memorySocketPair();
  const events: BrowserEvent[] = [];
  browser.onMessage((text) => events.push(JSON.parse(text) as BrowserEvent));
  const ask = async (attemptId: string, member: Member = ann, socket: LinkSocket = gatewaySide) => {
    await started.gateway.transcripts.handle(socket, member, JSON.stringify({ type: "session.transcript", requestId: "r1", attemptId }));
    await started.flush();
  };
  return { ...started, ann, bob, nodes, attempt, events, ask, gatewaySide };
}

describe("Claude transcripts (ADR 0016)", () => {
  it("asks the Starter's Machine and passes the masked answer to that socket only", async () => {
    const { agent, nodes, attempt, events, ask } = await setup();
    const a = await attempt(nodes[0]!.id, { claudeSessionId: "sess-1" });
    agent.respond("session.read", ({ requestId }, link) =>
      link.send("session.transcript", { requestId, found: true, messages: [message], truncated: false, inherited: 0 } satisfies Payload<"session.transcript">),
    );

    await ask(a.id);

    expect(agent.of("session.read")).toEqual([{ requestId: expect.any(String), sessionId: "sess-1" }]);
    expect(events).toEqual([
      {
        type: "session.transcript",
        requestId: "r1",
        attemptId: a.id,
        messages: [{ ...message, text: expect.not.stringContaining("app-secret-value") }],
        truncated: false,
        inherited: 0,
        source: null,
      },
    ]);
  });

  it("sends the source session of a continued session and names its Node", async () => {
    const { agent, nodes, attempt, events, ask } = await setup();
    const source = await attempt(nodes[0]!.id, { claudeSessionId: "sess-1" });
    const forked = await attempt(nodes[1]?.id ?? nodes[0]!.id, { number: 2, claudeSessionId: "sess-2", sessionSourceAttemptId: source.id });
    agent.respond("session.read", ({ requestId }, link) => link.send("session.transcript", { requestId, found: true, messages: [message], truncated: true, inherited: 12 }));

    await ask(forked.id);

    expect(agent.of("session.read")).toEqual([{ requestId: expect.any(String), sessionId: "sess-2", sourceSessionId: "sess-1" }]);
    expect(events).toEqual([expect.objectContaining({ type: "session.transcript", truncated: true, inherited: 12, source: { attemptId: source.id, nodeName: nodes[0]!.name } })]);
  });

  it("refuses anyone but the Starter and sends nothing to the Machine", async () => {
    const { agent, bob, nodes, attempt, events, ask } = await setup();
    const a = await attempt(nodes[0]!.id, { claudeSessionId: "sess-1" });
    await ask(a.id, bob);
    expect(events).toEqual([{ type: "session.failed", requestId: "r1", attemptId: a.id, error: expect.stringContaining("Only the person who started") }]);
    expect(agent.of("session.read")).toEqual([]);
  });

  it("refuses an Agent too old to read sessions, and an Attempt without a session", async () => {
    const { agent, nodes, attempt, events, ask } = await setup("0.7.0+abc");
    const a = await attempt(nodes[0]!.id, { claudeSessionId: "sess-1" });
    const none = await attempt(nodes[0]!.id, { number: 2 });
    await ask(a.id);
    await ask(none.id);
    expect(events).toEqual([
      expect.objectContaining({ type: "session.failed", error: expect.stringContaining("too old") }),
      expect.objectContaining({ type: "session.failed", error: expect.stringContaining("no Claude session") }),
    ]);
    expect(agent.of("session.read")).toEqual([]);
  });

  it("says when Claude Code no longer has the session, and when the Machine does not answer", async () => {
    const { agent, clock, flush, nodes, attempt, events, ask } = await setup();
    const a = await attempt(nodes[0]!.id, { claudeSessionId: "sess-1" });
    agent.respond("session.read", ({ requestId }, link) => link.send("session.transcript", { requestId, found: false, messages: [], truncated: false, inherited: 0 }));
    await ask(a.id);
    expect(events.pop()).toMatchObject({ type: "session.failed", error: expect.stringContaining("no longer has this session") });

    agent.respond("session.read", () => {});
    await ask(a.id);
    await clock.advance(TRANSCRIPT_TIMEOUT_MS + 1);
    await flush();
    expect(events.pop()).toMatchObject({ type: "session.failed", error: expect.stringContaining("did not answer") });
  });

  it("ignores an answer from another Machine", async () => {
    const { gateway, nodes, attempt, events, ask, agent } = await setup();
    const a = await attempt(nodes[0]!.id, { claudeSessionId: "sess-1" });
    agent.respond("session.read", () => {});
    await ask(a.id);
    const [sent] = agent.of("session.read");
    gateway.transcripts.transcript({ requestId: sent!.requestId, found: true, messages: [message], truncated: false, inherited: 0 }, "another-machine");
    expect(events).toEqual([]);
  });
});
