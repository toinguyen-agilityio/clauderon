"use client";

import { useActionState, useId, useRef, useState } from "react";
import { closeOnBackdrop } from "../../../components/dialog";
import { Icon } from "../../../components/icons";
import { OrgMark } from "../../../components/org-switcher";
import { deleteAction, leaveAction, renameAction, type SettingsState } from "./actions";

export function RenameForm({ name, slug, canRename }: { name: string; slug: string; canRename: boolean }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(renameAction, { error: null });
  const id = useId();
  return (
    <form action={action} className="org-form">
      <div className="field">
        <label htmlFor={`${id}-n`}>Name</label>
        <input id={`${id}-n`} className="input" name="name" defaultValue={name} maxLength={80} required disabled={!canRename} />
      </div>
      <div className="field">
        <label htmlFor={`${id}-s`}>Address</label>
        <div className="org-affix">
          <span>/o/</span>
          <input id={`${id}-s`} name="slug" defaultValue={slug} required disabled={!canRename} aria-describedby={`${id}-sh`} />
        </div>
        <p className="small faint" id={`${id}-sh`}>
          Lowercase letters, numbers and dashes. Links that use the old address stop working after you change it.
        </p>
      </div>
      {state.error && (
        <p className="err-text" role="alert">
          {state.error}
        </p>
      )}
      {canRename && (
        <div className="row">
          <button className="btn primary" type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save changes"}
          </button>
          {state.saved && <span className="small muted">Saved.</span>}
        </div>
      )}
    </form>
  );
}

export function LeaveOrg({ orgName }: { orgName: string }) {
  const [state, action, pending] = useActionState<SettingsState>(leaveAction, { error: null });
  return (
    <form action={action} className="org-act">
      <p>You&apos;ll lose access to {orgName}&apos;s Projects, Flows and Runs. You can&apos;t leave while one of your Runs here is active, or while you&apos;re the only Owner.</p>
      <button className="btn" type="submit" disabled={pending}>
        Leave {orgName}
      </button>
      {state.error && (
        <p className="err-text" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}

type Summary = { projects: number; flows: number; tickets: number; runs: number; activeRuns: number; members: number; invitations: number };

export function DeleteOrg({ orgName, slug, summary }: { orgName: string; slug: string; summary: Summary }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [typed, setTyped] = useState("");
  const [state, action, pending] = useActionState<SettingsState, FormData>(deleteAction, { error: null });
  const blocked = summary.activeRuns > 0;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return (
    <>
      {blocked && (
        <p className="org-hold" role="status">
          {plural(summary.activeRuns, "Run", "Runs")} in {orgName} {summary.activeRuns === 1 ? "is" : "are"} still active. Cancel them or wait for them to finish, then come back to delete.
        </p>
      )}
      <div className="org-act">
        <p>Deletes every Project, Flow, Node, Ticket, Run, log and invitation in {orgName}. Members&apos; Machines and pull requests already on GitHub are kept.</p>
        <button type="button" className="btn danger" disabled={blocked} onClick={() => ref.current?.showModal()}>
          Delete {orgName}…
        </button>
      </div>
      <dialog ref={ref} {...closeOnBackdrop} className="modal danger org-modal" aria-labelledby={titleId}>
        <form action={action} className="modal-in">
          <div className="modal-h">
            <div>
              <h2 id={titleId}>Delete {orgName} for everyone?</h2>
              <p className="small muted">This can&apos;t be undone. Nobody will be able to open {orgName} again.</p>
            </div>
            <button type="button" className="icon-btn dark" aria-label="Close" onClick={() => ref.current?.close()}>
              {Icon.close}
            </button>
          </div>
          <div className="modal-b">
            <div className="org-what">
              <OrgMark name={orgName} slug={slug} />
              <div>
                <b>Everything in {orgName} is deleted</b>
                <ul>
                  <li>
                    {plural(summary.projects, "Project", "Projects")} and {plural(summary.tickets, "Ticket", "Tickets")}, and the GitHub token
                  </li>
                  <li>{plural(summary.flows, "Flow", "Flows")} and the Nodes made here</li>
                  <li>{plural(summary.runs, "Run", "Runs")} with their logs and attachments</li>
                  <li>
                    Access for {plural(summary.members, "member", "members")} and {plural(summary.invitations, "open invitation", "open invitations")}
                  </li>
                </ul>
              </div>
            </div>
            <p className="small muted">Kept: each person&apos;s Machine and their other organizations, and pull requests already on GitHub.</p>
            <div className="field">
              <label htmlFor={`${titleId}-c`}>
                Type <span className="mono">{orgName}</span> to confirm
              </label>
              <input id={`${titleId}-c`} className="input" name="confirm" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
            </div>
            {state.error && (
              <p className="err-text" role="alert">
                {state.error}
              </p>
            )}
          </div>
          <div className="modal-f">
            <button type="button" className="btn" onClick={() => ref.current?.close()}>
              Keep {orgName}
            </button>
            <button type="submit" className="btn danger solid" disabled={typed !== orgName || pending}>
              {pending ? "Deleting…" : `Delete ${orgName}`}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

