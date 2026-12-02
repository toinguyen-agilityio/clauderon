import { isTextInputType } from "./flow";

// Human Nodes and Retry (spec M3 §2, §4): the shapes stored on
// `human_request` and `attempt.retry_context`, and the prompt parts built from
// them. Pure functions, shared by the Gateway and the web app.

/** A suggested answer; Claude may mark the one it recommends. */
export type GrillOption = { label: string; recommended?: boolean };
/**
 * One Grill question. With `options`, the form offers them plus "Other" for a
 * free answer; `multiSelect` lets the person pick several.
 */
export type GrillQuestion = { id: string; text: string; options?: GrillOption[]; multiSelect?: boolean };

/** The most suggested options kept per question. */
export const MAX_GRILL_OPTIONS = 6;

function parseOptions(raw: unknown, multiSelect: boolean): GrillOption[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const options: GrillOption[] = [];
  for (const o of raw) {
    const label = (typeof o === "string" ? o : (o as { label?: unknown })?.label);
    if (typeof label !== "string" || !label.trim()) continue;
    if (options.some((x) => x.label === label.trim())) continue;
    const recommended = typeof o === "object" && (o as { recommended?: unknown }).recommended === true;
    options.push(recommended ? { label: label.trim(), recommended: true } : { label: label.trim() });
  }
  if (options.length === 0) return undefined;
  // A single choice keeps one recommendation, listed first.
  if (!multiSelect) {
    const first = options.findIndex((o) => o.recommended);
    options.forEach((o, i) => {
      if (i !== first) delete o.recommended;
    });
    if (first > 0) options.unshift(...options.splice(first, 1));
  }
  return options.slice(0, MAX_GRILL_OPTIONS);
}
export type GrillAnswers = Record<string, string>;

/** `human_request.response`: what the person decided, or that a Cancel closed it. */
export type HumanResponse =
  /** `edited`: the inputs a person changed before approving (Approve with edits); absent when none. */
  | { decision: "approve"; edited?: string[] }
  | { decision: "reject"; feedback: string }
  | { decision: "answer"; answers: GrillAnswers; pending?: string[] }
  | { cancelled: true };

/** What a turn-limit request holds in `questions` (#218): the turns the session reached. */
export type TurnsSubject = { turns: number };

/** The prompt that resumes a session a person let go on after its turn limit (#218). */
export const CONTINUE_PROMPT = "You reached the turn limit and a person let you go on. Continue where you left off, then finish with the result block as asked before.\n";

export type ApproveInput = { name: string; type: string; value: unknown };

/**
 * What an Approve request holds in `questions`: the inputs it passes through. `input` is the
 * first one, which the pages show; `inputs` has them all, and is absent on requests stored by an
 * older Gateway.
 */
export type ApproveSubject = { input: ApproveInput | null; inputs?: ApproveInput[] };

/** The most characters one edited input may hold, as for a text Input of a Run. */
export const APPROVE_EDIT_MAX = 20_000;

/** Every input of an Approve request, also of one stored before `inputs` existed. */
export function approveInputs(subject: ApproveSubject | null): ApproveInput[] {
  return subject?.inputs ?? (subject?.input ? [subject.input] : []);
}

/** The inputs a person may edit before approving: a plan, summary or text held as a string. */
export function editableApproveInputs(subject: ApproveSubject | null): ApproveInput[] {
  return approveInputs(subject).filter((i) => isTextInputType(i.type) && typeof i.value === "string");
}

export type ApproveEdits = { ok: true; subject: ApproveSubject; edited: string[] } | { ok: false; error: string };

/**
 * Approve with edits: replaces the value of each edited input, named as on the request, before
 * it passes through. Only text inputs can be edited and none may be emptied. An edit that equals
 * the input, line endings aside, changes nothing and is not counted as edited.
 */
export function applyApproveEdits(subject: ApproveSubject | null, edits: Readonly<Record<string, string>>): ApproveEdits {
  const editable = new Map(editableApproveInputs(subject).map((i) => [i.name, i]));
  const changed = new Map<string, string>();
  for (const [name, raw] of Object.entries(edits)) {
    const input = editable.get(name);
    if (!input) return { ok: false, error: `“${name}” cannot be edited: only a plan, summary or text input can.` };
    // A browser sends a textarea's line breaks as CRLF.
    const text = raw.replace(/\r\n?/g, "\n");
    if (!text.trim()) return { ok: false, error: `“${name}” cannot be empty.` };
    if (text.length > APPROVE_EDIT_MAX) return { ok: false, error: `“${name}” is longer than ${APPROVE_EDIT_MAX.toLocaleString("en-US")} characters.` };
    if (text !== input.value) changed.set(name, text);
  }
  const inputs = approveInputs(subject).map((i) => (changed.has(i.name) ? { ...i, value: changed.get(i.name) } : i));
  return { ok: true, subject: { input: inputs[0] ?? null, inputs }, edited: [...changed.keys()] };
}

/**
 * The Outputs an approved request writes (FLW-2): each input passes through unchanged as the
 * Output of its type, the one of the same name first. A lone input whose type no Output has
 * goes to the first Output, as it always did.
 */
export function approvedOutputs(subject: ApproveSubject | null, outputs: readonly { name: string; type: string }[]): { name: string; type: string; value: unknown }[] {
  const inputs = approveInputs(subject);
  const used = new Set<string>();
  const written: { name: string; type: string; value: unknown }[] = [];
  for (const input of inputs) {
    const free = outputs.filter((o) => !used.has(o.name));
    const out =
      free.find((o) => o.type === input.type && o.name === input.name) ??
      free.find((o) => o.type === input.type) ??
      (inputs.length === 1 ? free[0] : undefined);
    if (!out) continue;
    used.add(out.name);
    written.push({ name: out.name, type: out.type, value: input.value });
  }
  return written;
}

/**
 * The questions of a Grill result (M0 §6), or null when the result holds none.
 * Malformed questions (no id, no text, a repeated id) are refused with a reason.
 */
export function parseGrillQuestions(result: unknown): { ok: true; questions: GrillQuestion[] } | { ok: false; reason: string } | null {
  if (!result || typeof result !== "object" || !("questions" in result)) return null;
  const raw = (result as { questions: unknown }).questions;
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, reason: "The Grill result holds no questions" };
  const questions: GrillQuestion[] = [];
  const seen = new Set<string>();
  for (const [i, q] of raw.entries()) {
    const text = typeof q === "string" ? q : (q as { text?: unknown })?.text;
    const id = typeof q === "string" ? `q${i + 1}` : (q as { id?: unknown })?.id;
    if (typeof text !== "string" || !text.trim() || typeof id !== "string" || !id.trim()) {
      return { ok: false, reason: "Each Grill question needs an id and a text" };
    }
    if (seen.has(id)) return { ok: false, reason: `Grill question id ${id} is repeated` };
    seen.add(id);
    const multiSelect = typeof q === "object" && (q as { multiSelect?: unknown }).multiSelect === true;
    const options = typeof q === "object" ? parseOptions((q as { options?: unknown }).options, multiSelect) : undefined;
    questions.push({ id, text: text.trim(), ...(options ? { options, ...(multiSelect ? { multiSelect } : {}) } : {}) });
  }
  return { ok: true, questions };
}

/**
 * Every question answered with some text (spec M3 §2.2: each answer required),
 * except the ones the person marks still open (`pending`, #274): those may be
 * empty and are asked again before the Grill can finish.
 */
export function checkAnswers(
  questions: readonly GrillQuestion[],
  answers: GrillAnswers,
  pending: readonly string[] = [],
): { ok: true; answers: GrillAnswers; pending: string[] } | { ok: false; error: string } {
  const clean: GrillAnswers = {};
  const open: string[] = [];
  for (const q of questions) {
    const answer = (answers[q.id] ?? "").trim();
    if (pending.includes(q.id)) {
      open.push(q.id);
      if (answer) clean[q.id] = answer;
      continue;
    }
    if (!answer) return { ok: false, error: `Answer every question: “${q.text}” is empty.` };
    clean[q.id] = answer;
  }
  return { ok: true, answers: clean, pending: open };
}

/** The prompt that resumes a Grill session with a round's answers; still open questions are named as such. */
export function buildGrillAnswerPrompt(
  questions: readonly GrillQuestion[],
  answers: GrillAnswers,
  outputs: readonly string[],
  pending: readonly string[] = [],
): string {
  const sections = ["Here are the answers to your questions."];
  for (const q of questions) {
    if (q.id === GRILL_CONFIRM_ID) sections.push(`### ${q.text}\n\n${answers[q.id] ?? ""}`);
    else if (pending.includes(q.id)) sections.push(`### ${q.text}\n\n(Still open: the person will answer it in a later round.${answers[q.id] ? ` So far: ${answers[q.id]}` : ""})`);
    else sections.push(`### ${q.text}\n\n${answers[q.id] ?? ""}`);
  }
  if (pending.length > 0) {
    sections.push("Questions marked still open are asked again before this Node can finish. Ask them again in your next batch, with anything that would help the person decide.");
  }
  sections.push(resultContract(outputs, true));
  return `${sections.join("\n\n")}\n`;
}

/**
 * When a Grill Node may finish (#274): `all-answered` (the default) once no
 * question is still open; `approval` also needs the person to confirm that
 * everything is clear in the latest round.
 */
export const GRILL_EXITS = ["all-answered", "approval"] as const;
export type GrillExit = (typeof GRILL_EXITS)[number];
export const DEFAULT_GRILL_EXIT: GrillExit = "all-answered";
export const GRILL_EXIT_LABEL: Record<GrillExit, string> = {
  "all-answered": "Every question answered",
  approval: "Answered and approved",
};

/** The question the Gateway adds for the `approval` exit; its id never clashes with Claude's `q<n>`. */
export const GRILL_CONFIRM_ID = "clauderon-confirm";
export const GRILL_CONFIRM_YES = "Everything is clear";
export const GRILL_CONFIRM_QUESTION: GrillQuestion = {
  id: GRILL_CONFIRM_ID,
  text: "Is everything clear now? Approve to let this Node finish, or write what is still unclear.",
  options: [{ label: GRILL_CONFIRM_YES, recommended: true }],
};

/** One answered Grill round, oldest first: its questions and the person's response. */
export type GrillRound = { questions: readonly GrillQuestion[]; answers: GrillAnswers; pending?: readonly string[] };

export type GrillQuestionStatus = { question: GrillQuestion; answer: string | null; resolved: boolean; round: number };

/**
 * Each question's latest status across the rounds of one Attempt (#274): a
 * question asked again by id takes its latest answer. The confirm question is
 * left out; it is a decision, not a question.
 */
export function grillQuestionStatus(rounds: readonly GrillRound[]): GrillQuestionStatus[] {
  const byId = new Map<string, GrillQuestionStatus>();
  rounds.forEach((r, i) => {
    for (const q of r.questions) {
      if (q.id === GRILL_CONFIRM_ID) continue;
      byId.delete(q.id);
      const resolved = !(r.pending ?? []).includes(q.id) && Boolean(r.answers[q.id]?.trim());
      byId.set(q.id, { question: q, answer: r.answers[q.id] ?? null, resolved, round: i + 1 });
    }
  });
  return [...byId.values()];
}

/** The questions still open after these rounds, in the order they were first asked. */
export function unresolvedQuestions(rounds: readonly GrillRound[]): GrillQuestion[] {
  return grillQuestionStatus(rounds)
    .filter((s) => !s.resolved)
    .map((s) => s.question);
}

/** Whether the latest round confirmed that everything is clear. */
function approved(rounds: readonly GrillRound[]): boolean {
  const last = rounds.at(-1);
  if (!last || !last.questions.some((q) => q.id === GRILL_CONFIRM_ID)) return false;
  return !(last.pending ?? []).includes(GRILL_CONFIRM_ID) && last.answers[GRILL_CONFIRM_ID]?.trim() === GRILL_CONFIRM_YES;
}

/**
 * Whether a Grill Node whose Claude session produced its Outputs may finish
 * (#274). If not, `ask` holds the round to open first: the questions still
 * open, or the confirm question for the `approval` exit. The Grill cannot skip
 * to the next Node early.
 */
export function canLeaveGrill(rounds: readonly GrillRound[], exit: GrillExit | null | undefined = DEFAULT_GRILL_EXIT): { ok: true } | { ok: false; ask: GrillQuestion[] } {
  const open = unresolvedQuestions(rounds);
  if (open.length > 0) return { ok: false, ask: open };
  if ((exit ?? DEFAULT_GRILL_EXIT) === "approval" && !approved(rounds)) return { ok: false, ask: [GRILL_CONFIRM_QUESTION] };
  return { ok: true };
}

/** How text Outputs should read: people see them on the Run page, rendered as Markdown. */
export const WRITING = [
  "Write each text Output (a spec, a plan, a review, a decision, a summary) as GitHub Markdown that a person can scan:",
  "- one numbered item or short heading per point; details go in bullets indented under their point",
  "- start a detail with a bold label, such as **File:**, **Problem:** or **Fix:**",
  "- put file paths (with :line), commands and code names in backticks",
  "- mark a finding's severity as [critical], [major] or [minor] at the start of its item",
  "- keep paragraphs to two or three sentences",
  "In the JSON block a line break is \\n, written once: never escape it twice.",
];

/**
 * The result contract of M0 §6 at the end of an Agent or Grill prompt. A
 * Grill Node may finish with questions instead of its Outputs.
 */
/** How a `context` Output should read (#218): short, for the next Agent, not for people. */
export const CONTEXT_WRITING =
  "A context Output is for the next Agent in this Flow, so it does not explore the repository again: list the files that matter (with :line), the decisions already made and what you ruled out. Keep it under 300 words; no code.";

export function resultContract(outputs: readonly string[], grill: boolean, contextOutputs: readonly string[] = []): string {
  const example = Object.fromEntries(outputs.filter((o) => o !== "branch").map((o) => [o, `<${o}>`]));
  const lines = [
    "## Result",
    "",
    "Finish your final message with one fenced JSON block, the last one in the message, naming your Outputs:",
    "",
    "```json",
    JSON.stringify({ outputs: example }),
    "```",
  ];
  if (grill) {
    lines.push(
      "",
      "If you need a person to answer questions before you can produce your Outputs, ask them all in one batch instead, as one fenced JSON block, the last one in the message:",
      "",
      "```json",
      JSON.stringify({
        questions: [
          { id: "q1", text: "<question>", options: [{ label: "<option you recommend>", recommended: true }, { label: "<another option>" }] },
          { id: "q2", text: "<question with several answers>", multiSelect: true, options: [{ label: "<option>" }, { label: "<option>" }] },
          { id: "q3", text: "<open question>" },
        ],
      }),
      "```",
      "",
      `Where you can, suggest 2 to 4 short options per question and mark the one you recommend; set "multiSelect": true only when several options can apply together. The person can always write their own answer instead. Leave "options" out for an open question.`,
    );
  }
  if (outputs.some((o) => o !== "branch")) lines.push("", ...WRITING);
  for (const name of contextOutputs) if (outputs.includes(name)) lines.push("", `${name}: ${CONTEXT_WRITING}`);
  if (outputs.includes("branch")) lines.push("", "Commit your work on the current branch before you finish. The branch is reported for you; do not push.");
  return lines.join("\n");
}

/** `attempt.retry_context` (RUN-7): what a retried Node is told. */
export type RetryContext = {
  /** The Run's latest Reject feedback. */
  feedback: string | null;
  /** Why the failed Node failed. */
  failure: { node: string; exitCode: number | null; error: string | null; lastLines: string } | null;
  note: string | null;
  retriedBy: string;
};

export const FEEDBACK_HEADING = "Feedback from the last review";

/** Lines of log kept for the retry context: 200 for a Command Node (RUN-7), fewer for an Agent's chatty log. */
export function retryLogLines(kind: string): number {
  return kind === "command" ? 200 : 50;
}

/** The retry context as Markdown, for a prompt or the Command Node's file; "" when empty. */
export function renderRetryContext(context: RetryContext | null | undefined): string {
  if (!context) return "";
  const sections: string[] = [];
  if (context.feedback) sections.push(`## ${FEEDBACK_HEADING}\n\n${context.feedback}`);
  if (context.failure) {
    const { node, exitCode, error, lastLines } = context.failure;
    const head = [`“${node}” failed${exitCode !== null ? ` with exit code ${exitCode}` : ""}${error ? `: ${error}` : "."}`];
    if (lastLines.trim()) head.push("", "Its last log lines:", "", "```", lastLines, "```");
    sections.push(`## Why the last attempt failed\n\n${head.join("\n")}`);
  }
  if (context.note) sections.push(`## Note from ${context.retriedBy}\n\n${context.note}`);
  return sections.join("\n\n");
}
