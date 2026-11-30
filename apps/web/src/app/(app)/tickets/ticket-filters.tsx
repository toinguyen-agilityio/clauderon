"use client";

import Link, { useOrgRouter } from "../../../components/org-link";
import { Icon } from "../../../components/icons";
import { createContext, use, useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";

type Filters = { pending: boolean; target: string | null; go: (href: string) => void };

const FiltersContext = createContext<Filters>({ pending: false, target: null, go: () => {} });

/** Runs filter changes in one transition, so the page can show them loading until the new rows arrive. */
export function TicketFilters({ children }: { children: ReactNode }) {
  const router = useOrgRouter();
  const [pending, startTransition] = useTransition();
  const [target, setTarget] = useState<string | null>(null);
  const go = (href: string) => {
    setTarget(href);
    startTransition(() => router.push(href));
  };
  return <FiltersContext value={{ pending, target, go }}>{children}</FiltersContext>;
}

export function FilterLink({ href, className, current, children }: { href: string; className?: string; current?: boolean; children: ReactNode }) {
  const { pending, target, go } = use(FiltersContext);
  const loading = pending && target === href;
  return (
    <Link
      href={href}
      className={`${className ?? ""}${loading ? " filter-pending" : ""}`}
      aria-busy={loading || undefined}
      aria-current={current || undefined}
      onNavigate={(e) => {
        e.preventDefault();
        go(href);
      }}
    >
      {children}
    </Link>
  );
}

const ticketsHref = (query: URLSearchParams) => `/tickets${query.size ? `?${query}` : ""}`;

/** The search box; `keep` is the rest of the query (Project, states, labels, sort, size), kept on each search. */
export function TicketSearch({ keep, q }: { keep: string; q?: string }) {
  const { pending, target, go } = use(FiltersContext);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    const query = new URLSearchParams(keep);
    if (value) query.set("q", value);
    const href = ticketsHref(query);
    setSubmitted(href);
    go(href);
  };
  return (
    <form
      method="get"
      role="search"
      className="filter-search tk-search"
      aria-busy={(pending && target === submitted) || undefined}
      onSubmit={submit}
    >
      {[...new URLSearchParams(keep)].map(([name, value], i) => (
        <input key={`${name}-${i}`} type="hidden" name={name} value={value} />
      ))}
      {Icon.search}
      <input className="input" type="search" name="q" defaultValue={q ?? ""} placeholder="Search title or #number" aria-label="Search Tickets" />
    </form>
  );
}

type LabelChoice = { name: string; n: number; color: string };

/** Matches `.tk-filter-pop` in globals.css. */
const MENU_WIDTH = 260;
const MENU_GAP = 8;

/**
 * A dropdown with a checkbox per label on the open Tickets: the table keeps
 * the Tickets with any picked label, or every open Ticket when none is picked.
 * Each change applies at once; the menu stays open for the next one.
 */
export function TicketFilterMenu({ keep, labels, labelChoices }: { keep: string; labels: string[]; labelChoices: LabelChoice[] }) {
  const { pending, go } = use(FiltersContext);
  const [open, setOpen] = useState(false);
  // The menu is fixed to the viewport under the button: the Tickets board clips its overflow,
  // so a menu inside it would be cut off when the table is short.
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = button.current?.getBoundingClientRect();
      if (!r) return;
      // Line the menu up with the button's right edge, but keep it inside the viewport:
      // on a phone the button sits at the left, so right-aligning pushed the menu off screen.
      const width = Math.min(MENU_WIDTH, window.innerWidth - 2 * MENU_GAP);
      const left = Math.min(Math.max(MENU_GAP, r.right - width), window.innerWidth - width - MENU_GAP);
      setAt({ top: r.bottom + 6, left });
    };
    place();
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  const apply = (nextLabels: string[]) => {
    const query = new URLSearchParams(keep);
    for (const l of nextLabels) query.append("label", l);
    go(ticketsHref(query));
  };
  const toggle = (name: string) => apply(labels.includes(name) ? labels.filter((l) => l !== name) : [...labels, name]);

  // A label picked from the URL stays listed even when no open Ticket has it any more.
  const choices = [...labelChoices, ...labels.filter((l) => !labelChoices.some((c) => c.name === l)).map((name) => ({ name, n: 0, color: "var(--fg3)" }))];
  const summary = labels.length === 0 ? "All labels" : labels.length === 1 ? labels[0] : `${labels.length} labels`;

  return (
    <div className="tk-filter" ref={box}>
      <button
        ref={button}
        type="button"
        className="btn tk-filter-btn"
        aria-haspopup="true"
        aria-expanded={open}
        aria-busy={pending || undefined}
        onClick={() => setOpen(!open)}
      >
        <span className="tk-filter-k">Show</span> {summary}
      </button>
      {open && at && (
        <div className="tk-filter-pop" role="group" aria-label="Filter Tickets by label" style={{ top: at.top, left: at.left }}>
          <p className="tk-filter-h">
            Labels
            {labels.length > 0 && (
              <button type="button" className="tk-filter-clear" onClick={() => apply([])}>
                Clear
              </button>
            )}
          </p>
          {choices.length === 0 && <p className="tk-filter-none small">No labels on the open Tickets</p>}
          <div className="tk-filter-labels">
            {choices.map((c) => (
              <label key={c.name} className="tk-filter-opt">
                <input type="checkbox" checked={labels.includes(c.name)} onChange={() => toggle(c.name)} />
                <i aria-hidden style={{ background: c.color }} />
                <span className="grow">{c.name}</span>
                <span className="n">{c.n}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function FilterResults({ children }: { children: ReactNode }) {
  const { pending } = use(FiltersContext);
  return (
    <div className="filter-results" aria-busy={pending}>
      {children}
    </div>
  );
}
