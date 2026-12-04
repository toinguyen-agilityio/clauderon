import { describe, expect, it } from "vitest";
import {
  FEEDBACK_HEADING,
  APPROVE_EDIT_MAX,
  applyApproveEdits,
  approvedOutputs,
  buildAgentPrompt,
  GRILL_CONFIRM_ID,
  GRILL_CONFIRM_YES,
  buildGrillAnswerPrompt,
  canLeaveGrill,
  checkAnswers,
  grillQuestionStatus,
  unresolvedQuestions,
  extractResultBlock,
  parseGrillQuestions,
  renderRetryContext,
  resultContract,
  retryLogLines,
  WRITING,
  type GrillRound,
} from "../src/index";

describe("Grill results (spec M3 §2.2)", () => {
  it("reads a batch of questions, and none when the result holds Outputs", () => {
    expect(parseGrillQuestions({ questions: [{ id: "q1", text: " Which endpoint? " }] })).toEqual({ ok: true, questions: [{ id: "q1", text: "Which endpoint?" }] });
    expect(parseGrillQuestions({ outputs: { plan: "x" } })).toBeNull();
    expect(parseGrillQuestions(undefined)).toBeNull();
  });

  it("accepts plain strings as questions and numbers them", () => {
    expect(parseGrillQuestions({ questions: ["A?", "B?"] })).toEqual({ ok: true, questions: [{ id: "q1", text: "A?" }, { id: "q2", text: "B?" }] });
  });

  it("refuses empty, malformed or repeated questions with a reason", () => {
    expect(parseGrillQuestions({ questions: [] })).toEqual({ ok: false, reason: "The Grill result holds no questions" });
    expect(parseGrillQuestions({ questions: [{ id: "q1" }] })).toMatchObject({ ok: false });
    expect(parseGrillQuestions({ questions: [{ id: "q1", text: "a" }, { id: "q1", text: "b" }] })).toEqual({ ok: false, reason: "Grill question id q1 is repeated" });
  });

  it("keeps suggested options: one recommendation listed first for a single choice, several for a multi-select", () => {
    const single = parseGrillQuestions({
      questions: [{ id: "q1", text: "Rounding?", options: ["Per line", { label: "Per invoice", recommended: true }, { label: "Per day", recommended: true }, " ", "Per line"] }],
    });
    expect(single).toEqual({
      ok: true,
      questions: [{ id: "q1", text: "Rounding?", options: [{ label: "Per invoice", recommended: true }, { label: "Per line" }, { label: "Per day" }] }],
    });
    const multi = parseGrillQuestions({
      questions: [{ id: "q1", text: "Formats?", multiSelect: true, options: [{ label: "CSV", recommended: true }, { label: "XLSX", recommended: true }] }],
    });
    expect(multi).toEqual({
      ok: true,
      questions: [{ id: "q1", text: "Formats?", multiSelect: true, options: [{ label: "CSV", recommended: true }, { label: "XLSX", recommended: true }] }],
    });
    // multiSelect means nothing without options; too many options are cut.
    expect(parseGrillQuestions({ questions: [{ id: "q1", text: "Open?", multiSelect: true, options: [] }] })).toEqual({ ok: true, questions: [{ id: "q1", text: "Open?" }] });
    const many = parseGrillQuestions({ questions: [{ id: "q1", text: "Pick", options: ["a", "b", "c", "d", "e", "f", "g", "h"] }] });
    expect(many?.ok ? many.questions[0]!.options : []).toHaveLength(6);
  });

  it("requires every answer", () => {
    const questions = [{ id: "q1", text: "A?" }, { id: "q2", text: "B?" }];
    expect(checkAnswers(questions, { q1: " yes ", q2: "no" })).toEqual({ ok: true, answers: { q1: "yes", q2: "no" }, pending: [] });
    expect(checkAnswers(questions, { q1: "yes", q2: "  " })).toMatchObject({ ok: false });
  });

  it("a Grill prompt allows questions; the answer prompt holds every question and answer", () => {
    const prompt = buildAgentPrompt({ instructions: "Plan it.", placementInstructions: "", batchInstructions: "", inputs: [], outputs: ["plan"], grill: true });
    expect(prompt).toContain('"options":[{"label":"<option you recommend>","recommended":true}');
    expect(prompt).toContain('"multiSelect":true');
    const plain = buildAgentPrompt({ instructions: "Plan it.", placementInstructions: "", batchInstructions: "", inputs: [], outputs: ["plan"] });
    expect(plain).not.toContain("questions");

    const answer = buildGrillAnswerPrompt([{ id: "q1", text: "Which endpoint?" }], { q1: "/totals" }, ["plan"]);
    expect(answer).toContain("### Which endpoint?\n\n/totals");
    expect(answer).toContain('{"outputs":{"plan":"<plan>"}}');
  });

  it("reads a bare JSON message as the result, as a resumed session may answer", () => {
    expect(extractResultBlock('{"questions": [{"id": "q1", "text": "Why?"}]}')).toEqual({ questions: [{ id: "q1", text: "Why?" }] });
    expect(extractResultBlock("no json here")).toBeNull();
  });
});

describe("Retry context (RUN-7)", () => {
  const context = {
    feedback: "Use the ledger service.",
    failure: { node: "Run tests", exitCode: 1, error: "Command exited 1", lastLines: "FAIL totals.test.ts" },
    note: "Try again with the fix.",
    retriedBy: "bo@example.com",
  };

  it("renders the feedback heading, exit code, last lines and note", () => {
    const text = renderRetryContext(context);
    expect(text).toContain(`## ${FEEDBACK_HEADING}\n\nUse the ledger service.`);
    expect(text).toContain("“Run tests” failed with exit code 1: Command exited 1");
    expect(text).toContain("FAIL totals.test.ts");
    expect(text).toContain("## Note from bo@example.com\n\nTry again with the fix.");
    expect(renderRetryContext(null)).toBe("");
  });

  it("goes into the Agent prompt before the result contract", () => {
    const prompt = buildAgentPrompt({ instructions: "Code.", placementInstructions: "", batchInstructions: "", inputs: [], outputs: ["summary"], retryContext: context });
    expect(prompt.indexOf(FEEDBACK_HEADING)).toBeGreaterThan(0);
    expect(prompt.indexOf(FEEDBACK_HEADING)).toBeLessThan(prompt.indexOf("## Result"));
  });

  it("keeps 200 lines for a Command Node", () => {
    expect(retryLogLines("command")).toBe(200);
    expect(retryLogLines("agent")).toBeLessThan(200);
  });
});

describe("resultContract: how text Outputs should read", () => {
  it("asks for scannable Markdown when the Node has a text Output, and not for a branch alone", () => {
    const contract = resultContract(["summary", "branch"], false);
    for (const line of WRITING) expect(contract).toContain(line);
    expect(contract).toContain("never escape it twice");
    expect(contract.indexOf(WRITING[0]!)).toBeGreaterThan(contract.indexOf("```json"));
    expect(resultContract(["branch"], false)).not.toContain(WRITING[0]);
  });
});

describe("Grill question status and exit criteria (#274)", () => {
  const q1 = { id: "q1", text: "Which endpoint?" };
  const q2 = { id: "q2", text: "Which rounding?" };
  const q3 = { id: "q3", text: "Which currency?" };

  it("lets a question be left still open, and still requires the others", () => {
    expect(checkAnswers([q1, q2], { q1: "", q2: " per line " }, ["q1"])).toEqual({ ok: true, answers: { q2: "per line" }, pending: ["q1"] });
    expect(checkAnswers([q1, q2], { q1: "", q2: "" }, ["q1"])).toMatchObject({ ok: false });
    // A still open question keeps what the person wrote so far.
    expect(checkAnswers([q1], { q1: "maybe /v2" }, ["q1"])).toEqual({ ok: true, answers: { q1: "maybe /v2" }, pending: ["q1"] });
  });

  it("one question repeats until it is answered", () => {
    const open = [{ questions: [q1], answers: {}, pending: ["q1"] }];
    expect(unresolvedQuestions(open)).toEqual([q1]);
    expect(canLeaveGrill(open)).toEqual({ ok: false, ask: [q1] });
    const answered = [...open, { questions: [q1], answers: { q1: "/v2" } }];
    expect(unresolvedQuestions(answered)).toEqual([]);
    expect(canLeaveGrill(answered)).toEqual({ ok: true });
  });

  it("several questions repeat only the pending ones, with their latest status", () => {
    const rounds: GrillRound[] = [
      { questions: [q1, q2, q3], answers: { q1: "/v2" }, pending: ["q2", "q3"] },
      { questions: [q2, q3], answers: { q2: "per line" }, pending: ["q3"] },
    ];
    expect(grillQuestionStatus(rounds).map((s) => [s.question.id, s.resolved, s.round])).toEqual([
      ["q1", true, 1],
      ["q2", true, 2],
      ["q3", false, 2],
    ]);
    expect(canLeaveGrill(rounds)).toEqual({ ok: false, ask: [q3] });
    expect(canLeaveGrill([...rounds, { questions: [q3], answers: { q3: "EUR" } }])).toEqual({ ok: true });
  });

  it("the approval exit cannot be left before the person confirms in the latest round", () => {
    expect(canLeaveGrill([], "approval")).toMatchObject({ ok: false, ask: [{ id: GRILL_CONFIRM_ID }] });
    const answered = [{ questions: [q1], answers: { q1: "/v2" } }];
    expect(canLeaveGrill(answered, "approval")).toMatchObject({ ok: false, ask: [{ id: GRILL_CONFIRM_ID }] });
    // Open questions come before the confirmation.
    expect(canLeaveGrill([{ questions: [q1], answers: {}, pending: ["q1"] }], "approval")).toEqual({ ok: false, ask: [q1] });
    const confirm = { id: GRILL_CONFIRM_ID, text: "Clear?" };
    expect(canLeaveGrill([...answered, { questions: [confirm], answers: { [GRILL_CONFIRM_ID]: "The rounding is unclear" } }], "approval")).toMatchObject({ ok: false });
    const approved = [...answered, { questions: [confirm], answers: { [GRILL_CONFIRM_ID]: GRILL_CONFIRM_YES } }];
    expect(canLeaveGrill(approved, "approval")).toEqual({ ok: true });
    // A later round of Claude's questions needs a new confirmation.
    expect(canLeaveGrill([...approved, { questions: [q2], answers: { q2: "per line" } }], "approval")).toMatchObject({ ok: false });
    // The default exit needs no confirmation.
    expect(canLeaveGrill(answered, null)).toEqual({ ok: true });
  });

  it("the answer prompt names still open questions so Claude asks them again", () => {
    const prompt = buildGrillAnswerPrompt([q1, q2], { q2: "per line" }, ["plan"], ["q1"]);
    expect(prompt).toContain("### Which endpoint?\n\n(Still open");
    expect(prompt).toContain("### Which rounding?\n\nper line");
    expect(prompt).toContain("asked again before this Node can finish");
    expect(buildGrillAnswerPrompt([q2], { q2: "per line" }, ["plan"])).not.toContain("Still open");
  });
});

describe("approvedOutputs (FLW-2)", () => {
  const plan = { name: "plan", type: "plan", value: "P" };
  const spec = { name: "spec", type: "spec", value: "S" };

  it("passes every input through as the Output of its type, not only the first", () => {
    const outputs = [{ name: "plan", type: "plan" }, { name: "spec", type: "spec" }];
    expect(approvedOutputs({ input: plan, inputs: [plan, spec] }, outputs)).toEqual([
      { name: "plan", type: "plan", value: "P" },
      { name: "spec", type: "spec", value: "S" },
    ]);
  });

  it("matches two inputs of one type to the Outputs of the same name", () => {
    const old = { name: "old", type: "plan", value: "A" };
    const fresh = { name: "fresh", type: "plan", value: "B" };
    const outputs = [{ name: "fresh", type: "plan" }, { name: "old", type: "plan" }];
    expect(approvedOutputs({ input: old, inputs: [old, fresh] }, outputs)).toEqual([
      { name: "old", type: "plan", value: "A" },
      { name: "fresh", type: "plan", value: "B" },
    ]);
  });

  it("reads a request stored before `inputs`, and keeps a lone input going to the first Output", () => {
    expect(approvedOutputs({ input: plan }, [{ name: "plan", type: "plan" }])).toEqual([{ name: "plan", type: "plan", value: "P" }]);
    expect(approvedOutputs({ input: plan }, [{ name: "approved", type: "spec" }])).toEqual([{ name: "approved", type: "spec", value: "P" }]);
    expect(approvedOutputs({ input: null }, [{ name: "plan", type: "plan" }])).toEqual([]);
    expect(approvedOutputs(null, [{ name: "plan", type: "plan" }])).toEqual([]);
  });
});

describe("applyApproveEdits (Approve with edits)", () => {
  const plan = { name: "plan", type: "plan", value: "1. Fix totals" };
  const spec = { name: "spec", type: "spec", value: { a: 1 } };
  const subject = { input: plan, inputs: [plan, spec] };

  it("replaces an edited text input and names it, leaving the others as they were", () => {
    expect(applyApproveEdits(subject, { plan: "1. Fix totals\r\n2. Add a test" })).toEqual({
      ok: true,
      subject: { input: { ...plan, value: "1. Fix totals\n2. Add a test" }, inputs: [{ ...plan, value: "1. Fix totals\n2. Add a test" }, spec] },
      edited: ["plan"],
    });
  });

  it("does not count an edit that only changes line endings, and reads a request stored before `inputs`", () => {
    expect(applyApproveEdits({ input: plan }, { plan: "1. Fix totals" })).toEqual({ ok: true, subject: { input: plan, inputs: [plan] }, edited: [] });
  });

  it("refuses an input that is not text, an unknown one, an empty one and a too long one", () => {
    expect(applyApproveEdits(subject, { spec: "x" })).toMatchObject({ ok: false, error: expect.stringContaining("only a plan, summary or text") });
    expect(applyApproveEdits(subject, { other: "x" })).toMatchObject({ ok: false });
    expect(applyApproveEdits(subject, { plan: "  \n" })).toMatchObject({ ok: false, error: "“plan” cannot be empty." });
    expect(applyApproveEdits(subject, { plan: "x".repeat(APPROVE_EDIT_MAX + 1) })).toMatchObject({ ok: false, error: expect.stringContaining("longer than") });
  });
});
