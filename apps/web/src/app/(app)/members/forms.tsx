"use client";

import { useActionState, useId, useRef, useState, useTransition } from "react";
import type { OrgRole } from "@clauderon/core";
import { Confirm } from "../../../components/confirm";
import { closeOnBackdrop } from "../../../components/dialog";
import { Icon } from "../../../components/icons";
import { copyLinkAction, inviteAction, removeAction, revokeAction, roleAction, type InviteState } from "./actions";

const ROLE_TEXT: Record<OrgRole, { name: string; desc: string }> = {
  member: { name: "Member", desc: "Builds Flows and Nodes, starts and answers Runs." },
  admin: { name: "Admin", desc: "Also invites and removes people and adds Projects." },
  owner: { name: "Owner", desc: "Also changes roles, sets the GitHub token and can delete the organization." },
};

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** The Invite dialog: an email and a Role; then the link to send, since the app sends no email. */
export function InviteDialog({ orgName, roles }: { orgName: string; roles: OrgRole[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteAction, { result: null });
  const [shown, setShown] = useState(0);
  const [copied, setCopied] = useState(false);
  const done = state.result?.ok && shown === 0 ? state.result : null;

  const open = () => {
    setShown(0);
    setCopied(false);
    ref.current?.showModal();
  };

  return (
    <>
      <button type="button" className="btn primary" onClick={open}>
        {Icon.plus}
        Invite people
      </button>
      <dialog ref={ref} {...closeOnBackdrop} className="modal org-modal" aria-labelledby={titleId}>
        <div className="modal-in">
          <div className="modal-h">
            <div>
              <h2 id={titleId}>Invite people to {orgName}</h2>
              <p className="small muted">They join after signing in with this Google account and accepting.</p>
            </div>
            <button type="button" className="icon-btn dark" aria-label="Close" onClick={() => ref.current?.close()}>
              {Icon.close}
            </button>
          </div>
          {done ? (
            <>
              <div className="modal-b">
                <div className="org-done">
                  <span className="org-tick" aria-hidden>
                    {Icon.check}
                  </span>
                  <div>
                    <b>Invitation created for {done.email}</b>
                    <p className="small muted">
                      Joins as {done.role === "member" ? "a Member" : "an Admin"}. Clauderon doesn&apos;t send email, so send this link yourself. It only works for that
                      account and stays valid until you revoke it.
                    </p>
                  </div>
                </div>
                <div className="org-linkbox">
                  <input className="input mono" readOnly value={done.link} aria-label="Invitation link" onFocus={(e) => e.currentTarget.select()} />
                  <button type="button" className="btn" onClick={async () => setCopied(await copy(done.link))}>
                    {copied ? "Copied" : "Copy link"}
                  </button>
                </div>
              </div>
              <div className="modal-f">
                <button type="button" className="btn" onClick={() => setShown((n) => n + 1)}>
                  Invite someone else
                </button>
                <button type="button" className="btn primary" onClick={() => ref.current?.close()}>
                  Done
                </button>
              </div>
            </>
          ) : (
            <form
              action={(form) => {
                setShown(0);
                setCopied(false);
                action(form);
              }}
            >
              <div className="modal-b">
                <div className="field">
                  <label htmlFor={`${titleId}-email`}>Email address</label>
                  <input id={`${titleId}-email`} className="input" type="email" name="email" required autoComplete="off" placeholder="name@example.com" />
                </div>
                <fieldset className="org-roles">
                  <legend>Role in {orgName}</legend>
                  {roles.map((r, i) => (
                    <label key={r} className="org-role">
                      <input type="radio" name="role" value={r} defaultChecked={i === 0} />
                      <span>
                        <b>{ROLE_TEXT[r].name}</b>
                        <span className="small muted">{ROLE_TEXT[r].desc}</span>
                      </span>
                    </label>
                  ))}
                  {roles.length === 1 && <p className="small faint">Only the Owner can invite Admins.</p>}
                </fieldset>
                {state.result && !state.result.ok && (
                  <p className="err-text" role="alert">
                    {state.result.error}
                  </p>
                )}
              </div>
              <div className="modal-f">
                <button type="button" className="btn" onClick={() => ref.current?.close()}>
                  Cancel
                </button>
                <button type="submit" className="btn primary" disabled={pending}>
                  {pending ? "Creating…" : "Create invitation"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}

/** Copies a fresh link for an Invitation: only a hash of each link is kept, so the earlier one stops working. */
export function CopyInviteLink({ inviteId }: { inviteId: string }) {
  const [label, setLabel] = useState("Copy link");
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn sm"
      disabled={pending}
      title="Makes a new link: the one sent before stops working."
      onClick={() =>
        start(async () => {
          const result = await copyLinkAction(inviteId);
          setLabel(result.ok ? ((await copy(result.link)) ? "Copied" : result.link) : result.error);
          setTimeout(() => setLabel("Copy link"), 2500);
        })
      }
    >
      {Icon.copy}
      {label}
    </button>
  );
}

export function RevokeInvite({ inviteId, email }: { inviteId: string; email: string }) {
  return (
    <Confirm trigger="Revoke" title={`Revoke the invitation for ${email}?`} confirm="Revoke" pendingLabel="Revoking…" action={revokeAction} fields={{ inviteId }}>
      <p>Its link stops working. You can invite them again later.</p>
    </Confirm>
  );
}

/**
 * The Role of a Member who is not the Owner. An Organization has exactly one Owner, so picking
 * Owner hands ownership over after a confirm, and the viewer becomes an Admin.
 */
export function RoleSelect({ memberId, role, who, orgName }: { memberId: string; role: OrgRole; who: string; orgName: string }) {
  const [error, setError] = useState<string | null>(null);
  const [handOverError, setHandOverError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const select = useRef<HTMLSelectElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const handedOver = useRef(false);
  const titleId = useId();

  const change = (next: string, onDone?: () => void) =>
    start(async () => {
      const result = await roleAction(memberId, next);
      if (next === "owner") setHandOverError(result.error);
      else setError(result.error);
      if (result.error) {
        if (select.current && next !== "owner") select.current.value = role;
      } else onDone?.();
    });

  return (
    <span className="org-rolecell">
      <select
        ref={select}
        className="select org-rolesel"
        aria-label={`Role of ${who}`}
        defaultValue={role}
        disabled={pending}
        onChange={(e) => {
          const next = e.currentTarget.value;
          if (next === "owner") {
            setHandOverError(null);
            handedOver.current = false;
            dialog.current?.showModal();
            return;
          }
          change(next);
        }}
      >
        <option value="owner">Owner (hand over)</option>
        <option value="admin">Admin</option>
        <option value="member">Member</option>
      </select>
      {error && (
        <span className="err-text small" role="alert">
          {error}
        </span>
      )}
      <dialog
        ref={dialog}
        {...closeOnBackdrop}
        className="modal danger"
        aria-labelledby={titleId}
        // Closed without handing over (Cancel, Esc, backdrop): the select goes back to the Role.
        onClose={() => {
          if (!handedOver.current && select.current) select.current.value = role;
        }}
      >
        <div className="modal-in">
          <div className="modal-h">
            <h2 id={titleId}>Make {who} the Owner?</h2>
            <button type="button" className="btn ghost sm" aria-label="Close" onClick={() => dialog.current?.close()}>
              {Icon.x}
            </button>
          </div>
          <div className="modal-b">
            <p>
              {orgName} has exactly one Owner. {who} becomes its Owner and <b>you become an Admin</b>.
            </p>
            <p className="small muted">As an Admin you can no longer change roles, set the GitHub token, or rename or delete the organization. Only the new Owner can make you Owner again.</p>
            {handOverError && (
              <p className="err-text" role="alert">
                {handOverError}
              </p>
            )}
          </div>
          <div className="modal-f">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button
              type="button"
              className="btn danger solid"
              disabled={pending}
              onClick={() =>
                change("owner", () => {
                  // Keep "owner" picked while the page refreshes into the Admin view.
                  handedOver.current = true;
                  dialog.current?.close();
                })
              }
            >
              {pending ? "Handing over…" : "Make Owner"}
            </button>
          </div>
        </div>
      </dialog>
    </span>
  );
}

export function RemoveFromOrg({ memberId, who, orgName, leaving }: { memberId: string; who: string; orgName: string; leaving?: boolean }) {
  return (
    <Confirm
      trigger={leaving ? "Leave" : "Remove"}
      title={leaving ? `Leave ${orgName}?` : `Remove ${who} from ${orgName}?`}
      confirm={leaving ? "Leave" : "Remove"}
      pendingLabel={leaving ? "Leaving…" : "Removing…"}
      action={removeAction}
      fields={{ memberId }}
      linkLabel="See the Runs"
    >
      <p>{leaving ? `You lose access to ${orgName}'s Projects, Flows and Runs.` : `${who} loses access to ${orgName}'s Projects, Flows and Runs.`}</p>
      <p className="small muted">Their Machine stays theirs, for their other organizations. Their Runs and audit entries are kept.</p>
    </Confirm>
  );
}
