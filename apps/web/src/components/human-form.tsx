"use client";

import { useActionState, useRef, useState } from "react";
import { APPROVE_EDIT_MAX } from "@clauderon/core";
import { CONTINUE_TURNS, GRILL_CONFIRM_ID } from "@clauderon/core";
import { respondAction, type RespondFormState } from "../app/(app)/needs-you/actions";
import { OTHER_CHOICE } from "../server/grill-answers";
import { Icon } from "./icons";
import { MarkdownBody } from "./markdown-text";

export type OpenRequest = {
  id: string;
  kind: "approve" | "grill" | "turns";
  round: number;
  questions: Question[];
  /** A turn-limit request: the turns the session reached (#218). */
  turns?: number | null;
  /** An Approve request's text inputs, which can be edited before approving. */
  editable?: { name: string; type: string; value: string }[];
};

type Question = { id: string; text: string; options?: { label: string; recommended?: boolean }[]; multiSelect?: boolean };

/**
 * The answer form of one waiting Human Node (spec M3 §2, §3): Approve, or
 * Reject with feedback; or one answer per Grill question, required unless
 * the person marks it still open (#274). Any
 * Member may send it; a second response is told who answered first.
 */
export function HumanForm({ request, runId }: { request: OpenRequest; runId: string }) {
  const [state, action, pending] = useActionState<RespondFormState, FormData>(respondAction, { error: null, done: false });
  const [feedback, setFeedback] = useState("");
  // Approve with edits: the text of each input being edited, by its name.
  const [edits, setEdits] = useState<Record<string, string>>({});
  const editing = Object.keys(edits).length > 0;
  // Grill questions the person leaves still open (#274): their answer is not required.
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggleOpen = (id: string, checked: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  if (state.done) return <p className="small muted">Sent. The Run carries on.</p>;
  const error = state.error && (
    <span className="err-text small" role="alert">
      {state.error}
    </span>
  );

  if (request.kind === "turns") {
    return (
      <form action={action} className="stack" style={{ gap: 8 }} data-testid="turns-form">
        <input type="hidden" name="requestId" value={request.id} />
        <input type="hidden" name="runId" value={runId} />
        <p className="small muted">
          Claude reached this Node&apos;s turn limit{request.turns ? ` after ${request.turns} turns` : ""}. Its work so far is kept: Continue lets the same session go on for up to {CONTINUE_TURNS} more turns, Stop fails the Node.
        </p>
        {error}
        <div className="row">
          <button type="submit" name="decision" value="approve" className="btn ok" disabled={pending}>
            {Icon.check}
            Continue
          </button>
          <button type="submit" name="decision" value="reject" className="btn danger" disabled={pending}>
            {Icon.x}
            Stop
          </button>
        </div>
      </form>
    );
  }

  if (request.kind === "grill") {
    return (
      <form action={action} className="stack" style={{ gap: 12 }} data-testid="grill-form">
        <input type="hidden" name="requestId" value={request.id} />
        <input type="hidden" name="runId" value={runId} />
        <input type="hidden" name="decision" value="answer" />
        {request.questions.map((q, i) => (
          <div key={q.id} className="stack" style={{ gap: 4 }}>
            {q.options?.length ? (
              <Choices requestId={request.id} index={i} question={q} required={!open.has(q.id)} />
            ) : (
              <div className="field">
                <label htmlFor={`a-${request.id}-${q.id}`}>
                  {i + 1}. {q.text}
                </label>
                <textarea className="textarea" id={`a-${request.id}-${q.id}`} name={`answer:${q.id}`} required={!open.has(q.id)} style={{ minHeight: 56 }} />
              </div>
            )}
            {q.id !== GRILL_CONFIRM_ID && (
              <label className="choice small muted">
                <input type="checkbox" name={`pending:${q.id}`} checked={open.has(q.id)} onChange={(e) => toggleOpen(q.id, e.target.checked)} />
                <span>Still open: ask me again in a later round</span>
              </label>
            )}
          </div>
        ))}
        {error}
        <div className="row">
          <button type="submit" className="btn primary" disabled={pending}>
            {pending ? "Sending…" : `Send answers (round ${request.round})`}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form action={action} className="stack" style={{ gap: 8 }} data-testid="approve-form">
      <input type="hidden" name="requestId" value={request.id} />
      <input type="hidden" name="runId" value={runId} />
      {(request.editable ?? []).map((input) =>
        input.name in edits ? (
          <EditInput
            key={input.name}
            name={input.name}
            value={edits[input.name]!}
            onChange={(value) => setEdits({ ...edits, [input.name]: value })}
            onDiscard={() => setEdits(Object.fromEntries(Object.entries(edits).filter(([n]) => n !== input.name)))}
          />
        ) : (
          <div key={input.name}>
            <button type="button" className="btn sm" onClick={() => setEdits({ ...edits, [input.name]: input.value })} data-testid={`edit-${input.name}`}>
              Edit {input.name}
            </button>
          </div>
        ),
      )}
      <div className="field">
        <label htmlFor={`fb-${request.id}`}>Feedback (required to reject)</label>
        <textarea
          className="textarea"
          id={`fb-${request.id}`}
          name="feedback"
          placeholder="What should change?"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
      </div>
      {error}
      <div className="row">
        <button type="submit" name="decision" value="approve" className="btn ok" disabled={pending}>
          {Icon.check}
          {editing ? "Approve with edits" : "Approve"}
        </button>
        <button type="submit" name="decision" value="reject" className="btn danger" disabled={pending || !feedback.trim()}>
          {Icon.x}
          Reject
        </button>
      </div>
    </form>
  );
}

/**
 * A question with Claude's suggested options: one choice (radio) or several
 * (checkbox), the recommended one picked already, and "Other" with a text of
 * the person's own. Typing in that text picks "Other".
 */
function Choices({ requestId, index, question, required }: { requestId: string; index: number; question: Question; required: boolean }) {
  const other = useRef<HTMLInputElement>(null);
  const type = question.multiSelect ? "checkbox" : "radio";
  const name = `answer:${question.id}`;
  const id = (suffix: string) => `c-${requestId}-${question.id}-${suffix}`;
  return (
    <fieldset className="field choices">
      <legend>
        {index + 1}. {question.text}
        {question.multiSelect && <span className="hint"> · pick any that apply</span>}
      </legend>
      {question.options!.map((o, n) => (
        <label key={o.label} className="choice" htmlFor={id(String(n))}>
          <input type={type} id={id(String(n))} name={name} value={o.label} defaultChecked={o.recommended} required={required && type === "radio"} />
          <span>
            {o.label}
            {o.recommended && <span className="faint"> (Recommended)</span>}
          </span>
        </label>
      ))}
      <div className="choice">
        <input ref={other} type={type} id={id("other")} name={name} value={OTHER_CHOICE} aria-label="Other" required={required && type === "radio"} />
        <input
          className="input"
          name={`other:${question.id}`}
          placeholder="Other: write your own answer"
          aria-label={`Other answer to: ${question.text}`}
          onFocus={() => {
            if (other.current) other.current.checked = true;
          }}
        />
      </div>
    </fieldset>
  );
}

/**
 * One input being edited before approving: Markdown with a Preview. The textarea stays in the
 * form while the Preview shows, so the edit is always sent.
 */
function EditInput({ name, value, onChange, onDiscard }: { name: string; value: string; onChange: (value: string) => void; onDiscard: () => void }) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  const id = `edit-${name}`;
  return (
    <div className="field">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <label htmlFor={id}>Edit {name}</label>
        <div className="row" style={{ gap: 8 }}>
          <div className="att-tabs" role="tablist" aria-label={`${name} view`}>
            <button type="button" role="tab" aria-selected={tab === "write"} className={tab === "write" ? "on" : ""} onClick={() => setTab("write")}>
              Write
            </button>
            <button type="button" role="tab" aria-selected={tab === "preview"} className={tab === "preview" ? "on" : ""} onClick={() => setTab("preview")}>
              Preview
            </button>
          </div>
          <button type="button" className="btn ghost sm" onClick={onDiscard}>
            Discard edits
          </button>
        </div>
      </div>
      <textarea id={id} className="textarea sf-text" name={`edit:${name}`} maxLength={APPROVE_EDIT_MAX} required hidden={tab === "preview"} value={value} onChange={(e) => onChange(e.target.value)} />
      {tab === "preview" && <div className="sf-preview">{value.trim() ? <MarkdownBody text={value} /> : <span className="faint small">Nothing to preview.</span>}</div>}
      <span className="hint">What you approve goes on to the next Nodes instead of Claude&apos;s version.</span>
    </div>
  );
}
