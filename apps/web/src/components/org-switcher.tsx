"use client";

import NextLink from "next/link";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { slugifyOrgName, type OrgRole } from "@clauderon/core";
import { acceptAction, createOrgAction, declineAction, type OrgFormState } from "../app/org-actions";
import { closeOnBackdrop } from "./dialog";
import { useOrgSwitching } from "./org-link";
import { Icon } from "./icons";

// The Organization switcher (ADR 0013, design "Nameplate"): each Organization has a nameplate,
// a stamped two-letter mark on a colour picked from its address.

const RAILS = ["#0a6cb0", "#5b4bb7", "#2f6b5a", "#b86e00", "#a3307a", "#00558c"];

export function orgMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const mark = words.length > 1 ? words[0]![0]! + words[1]![0]! : (words[0] ?? "").slice(0, 2);
  return (mark || "?").toUpperCase();
}

export function orgRail(slug: string): string {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return RAILS[h % RAILS.length]!;
}

export function OrgMark({ name, slug, size = "md" }: { name: string; slug: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`org-mark ${size}`} style={{ background: orgRail(slug) }} aria-hidden>
      {orgMonogram(name)}
    </span>
  );
}

const ROLE_NAME: Record<OrgRole, string> = { owner: "Owner", admin: "Admin", member: "Member" };
const ROLE_ARTICLE: Record<OrgRole, string> = { owner: "an Owner", admin: "an Admin", member: "a Member" };

type Org = { id: string; name: string; slug: string; role: OrgRole };
type Invitation = { id: string; role: OrgRole; invitedByEmail: string; invitedByName: string | null; org: { name: string; slug: string } };

export function InvitationCard({ invitation, from }: { invitation: Invitation; from: "switcher" | "welcome" }) {
  const [accepted, accept, accepting] = useActionState<OrgFormState, FormData>(acceptAction, { error: null });
  const [, decline, declining] = useActionState<OrgFormState, FormData>(declineAction, { error: null });
  const who = invitation.invitedByName ?? invitation.invitedByEmail;
  return (
    <article className={`org-inv ${from}`} style={{ "--rail": orgRail(invitation.org.slug) } as React.CSSProperties}>
      <div className="org-inv-top">
        <OrgMark name={invitation.org.name} slug={invitation.org.slug} size={from === "welcome" ? "lg" : "md"} />
        <div className="grow">
          <div className="org-pn">{invitation.org.name}</div>
          <div className="small muted">
            {who} invited you as {ROLE_ARTICLE[invitation.role]}
          </div>
        </div>
      </div>
      <div className="row">
        <form action={accept}>
          <input type="hidden" name="inviteId" value={invitation.id} />
          <button className="btn primary" type="submit" disabled={accepting || declining}>
            Join {invitation.org.name}
          </button>
        </form>
        <form action={decline}>
          <input type="hidden" name="inviteId" value={invitation.id} />
          <input type="hidden" name="from" value={from} />
          <button className="btn" type="submit" disabled={accepting || declining}>
            Decline
          </button>
        </form>
      </div>
      {accepted.error && (
        <p className="err-text small" role="alert">
          {accepted.error}
        </p>
      )}
    </article>
  );
}

/** The New organization dialog: the nameplate previews as the name is typed. */
export function NewOrgDialog({ dialogRef }: { dialogRef: React.RefObject<HTMLDialogElement | null> }) {
  const titleId = useId();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [edited, setEdited] = useState(false);
  const [state, action, pending] = useActionState<OrgFormState, FormData>(createOrgAction, { error: null });
  const shownSlug = edited ? slug : slugifyOrgName(name);
  return (
    <dialog ref={dialogRef} {...closeOnBackdrop} className="modal org-modal" aria-labelledby={titleId}>
      <form action={action} className="modal-in">
        <div className="modal-h">
          <div>
            <h2 id={titleId}>New organization</h2>
            <p className="small muted">You&apos;ll be its Owner. Add Projects and invite people once it exists.</p>
          </div>
          <button type="button" className="icon-btn dark" aria-label="Close" onClick={() => dialogRef.current?.close()}>
            {Icon.close}
          </button>
        </div>
        <div className="modal-b">
          <div className="org-preview" role="img" aria-label="Preview of the switcher">
            <div className="org-plate static">
              <OrgMark name={name || "?"} slug={shownSlug || "org"} />
              <span className="org-plate-text">
                <span className="org-pn">{name.trim() || "Your organization"}</span>
                <span className="org-pr">You&apos;re the Owner</span>
              </span>
            </div>
          </div>
          <div className="field">
            <label htmlFor={`${titleId}-n`}>Name</label>
            <input id={`${titleId}-n`} className="input" name="name" required maxLength={80} placeholder="Your team's name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`${titleId}-s`}>Address</label>
            <div className="org-affix">
              <span>/o/</span>
              <input
                id={`${titleId}-s`}
                name="slug"
                value={shownSlug}
                onChange={(e) => {
                  setEdited(true);
                  setSlug(e.target.value);
                }}
              />
            </div>
            <p className="small faint">Made from the name. You can change it later in Settings.</p>
          </div>
          {state.error && (
            <p className="err-text" role="alert">
              {state.error}
            </p>
          )}
        </div>
        <div className="modal-f">
          <button type="button" className="btn" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={!name.trim() || pending}>
            {pending ? "Creating…" : "Create organization"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/** The nameplate at the top of the sidebar, and the panel it opens. */
export function OrgSwitcher({ current, orgs, invitations }: { current: Org; orgs: Org[]; invitations: Invitation[] }) {
  const [open, setOpen] = useState(false);
  // The shell and page reload after the address changes (see OrgProvider), which takes a server
  // round trip: until then the whole app is covered, so nobody acts on the old Organization's data.
  // A pick only counts while the shell still shows the Organization it was made from.
  const [picked, setPicked] = useState<{ from: string; to: string } | null>(null);
  const inAddress = useOrgSwitching();
  const targetSlug = inAddress ?? (picked?.from === current.slug ? picked.to : null);
  const target = targetSlug && targetSlug !== current.slug ? orgs.find((o) => o.slug === targetSlug) : undefined;
  const shown = target ?? current;
  // A navigation that never lands (cancelled, offline) must not leave the app covered.
  useEffect(() => {
    if (!picked) return;
    const t = setTimeout(() => setPicked(null), 15_000);
    return () => clearTimeout(t);
  }, [picked]);
  const panelRef = useRef<HTMLElement>(null);
  const plateRef = useRef<HTMLButtonElement>(null);
  const newRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        plateRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={plateRef}
        type="button"
        className="org-plate"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-busy={target ? true : undefined}
        aria-label={target ? `Switching to ${target.name}` : `Organization: ${current.name}. Switch organization`}
        title={shown.name}
        onClick={() => setOpen((v) => !v)}
      >
        <OrgMark name={shown.name} slug={shown.slug} />
        <span className="org-plate-text">
          <span className="org-pn">{shown.name}</span>
          {target ? (
            <span className="org-pr org-switching">
              <span className="org-spin" aria-hidden />
              Switching…
            </span>
          ) : (
            <span className="org-pr">You&apos;re {ROLE_ARTICLE[current.role]}</span>
          )}
        </span>
        {invitations.length > 0 && (
          <span className="badge" aria-label={`${invitations.length} invitations`}>
            {invitations.length}
          </span>
        )}
        <svg className="org-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M7 9l5-5 5 5M7 15l5 5 5-5" />
        </svg>
      </button>
      {open &&
        createPortal(
        <>
          <div className="org-scrim" onClick={() => setOpen(false)} aria-hidden />
          <section ref={panelRef} className="org-panel" role="dialog" aria-labelledby={titleId}>
            <div className="org-panel-h">
              <h2 id={titleId}>Switch organization</h2>
              <button type="button" className="icon-btn dark" aria-label="Close" onClick={() => setOpen(false)}>
                {Icon.close}
              </button>
            </div>
            <div className="org-list">
              {orgs.map((o) => (
                <NextLink key={o.id} href={`/o/${o.slug}/tickets`} className={`org-row${o.id === current.id ? " cur" : ""}`} aria-current={o.id === current.id ? "true" : undefined}
                  onClick={() => {
                    setOpen(false);
                    if (o.id !== current.id) setPicked({ from: current.slug, to: o.slug });
                  }}
                >
                  <OrgMark name={o.name} slug={o.slug} />
                  <span className="grow">
                    <span className="org-pn">{o.name}</span>
                    <span className="org-slug">/o/{o.slug}</span>
                  </span>
                  <span className="org-pr">{ROLE_NAME[o.role]}</span>
                  {o.id === current.id && <span className="org-cur">{Icon.check}</span>}
                </NextLink>
              ))}
            </div>
            {invitations.length > 0 && (
              <div className="org-panel-inv">
                <h3>
                  Invitations <span className="org-cnt">{invitations.length}</span>
                </h3>
                {invitations.map((i) => (
                  <InvitationCard key={i.id} invitation={i} from="switcher" />
                ))}
              </div>
            )}
            <div className="org-panel-f">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setOpen(false);
                  newRef.current?.showModal();
                }}
              >
                {Icon.plus}
                New organization
              </button>
              <NextLink href={`/o/${current.slug}/settings`} className="small" onClick={() => setOpen(false)}>
                {current.name} settings
              </NextLink>
            </div>
          </section>
        </>,
        document.body,
      )}
      {target &&
        createPortal(
          <div className="org-switch-cover" role="status" aria-live="polite">
            <div className="org-switch-card">
              <OrgMark name={target.name} slug={target.slug} size="lg" />
              <div className="org-pn">{target.name}</div>
              <div className="org-switching small muted">
                <span className="org-spin" aria-hidden />
                Switching organization…
              </div>
            </div>
          </div>,
          document.body,
        )}
      <NewOrgDialog dialogRef={newRef} />
    </>
  );
}
