import { sortRows, type Sort } from "../components/sorting";
import { isActive, ticketKeys, ticketStatus, type PullRequestState, type TicketStatus } from "@clauderon/core";
import { listProjects, listTicketsWithRuns } from "@clauderon/db";
import { pageOf, type Paging } from "../components/paging";
import type { AppDeps, OrgContext } from "./deps";

export type TicketFilters = {
  projectId?: string;
  q?: string;
  status?: TicketStatus | string;
  /** Only Tickets whose issue carries any of these labels, whatever the team named them. */
  labels?: readonly string[];
  /** Open: every Ticket whose issue is open, any Status; Closed: closed on GitHub. */
  view?: TicketView;
  /**
   * Always one Project, as on the Tickets page: `projectId` when it names one of the
   * Organization's Projects, else the first one added.
   */
  oneProject?: boolean;
};

/** The Project the Tickets page shows: the one asked for when it exists, else the first one added. */
export function pickProject<P extends { id: string; createdAt: Date }>(projects: readonly P[], requested?: string): P | null {
  return projects.find((p) => p.id === requested) ?? [...projects].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0] ?? null;
}

export type TicketRow = {
  id: string;
  projectId: string;
  number: number;
  key: string;
  title: string;
  labels: string[];
  url: string;
  authorAssociation: string | null;
  status: TicketStatus;
  /** The Active Run that keeps this Ticket from being selected (TIC-7). */
  activeRunId: string | null;
  activeRunState: string | null;
  /** The newest Real Run, for the table's "Latest Run" column. */
  latestRun: { id: string; state: string; pullRequestState: string | null } | null;
};

const asPrState = (state: string | null): PullRequestState | null => (state === "open" || state === "merged" || state === "closed" ? state : null);

/** The Tickets page's two views: Open (the issue is open on GitHub, whatever its Runs) or Closed. */
export type TicketView = "Open" | "Closed";

/** The view a URL picks; Open unless it asks for Closed. */
export function ticketViewParam(status: string | undefined): TicketView {
  return status === "Closed" ? "Closed" : "Open";
}

/** A repeated URL parameter as a list: blanks and repeats dropped. */
export function listParam(value: string | string[] | undefined): string[] {
  return [...new Set((Array.isArray(value) ? value : value ? [value] : []).filter(Boolean))];
}

/**
 * The Tickets page (TIC-1, TIC-2, TIC-3, TIC-6): key, title, labels and the
 * derived Ticket Status; search by title or key, filter by Project, label and status.
 */
/** The Tickets columns a Member can sort by. */
export const TICKET_SORTS = ["issue", "title", "status", "latest"] as const;

const ticketSortKeys = {
  issue: (t: TicketRow) => t.key,
  title: (t: TicketRow) => t.title,
  status: (t: TicketRow) => t.status,
  latest: (t: TicketRow) => t.latestRun?.state,
};

export async function viewTickets(deps: AppDeps, org: OrgContext, filters: TicketFilters, paging?: Paging, sort?: Sort) {
  const [projects, tickets] = await Promise.all([listProjects(deps.db, org.id), listTicketsWithRuns(deps.db, org.id)]);
  const keyOf = ticketKeys(projects);
  const q = filters.q?.trim().toLowerCase() ?? "";

  const rows: TicketRow[] = tickets.map((t) => {
    const runs = t.runs.map((r) => ({ ...r, pullRequestState: asPrState(r.pullRequestState) }));
    const labels = Array.isArray(t.labels) ? (t.labels as string[]) : [];
    const real = [...runs].sort((a, b) => b.queuedAt.getTime() - a.queuedAt.getTime());
    const active = real.find((r) => isActive(r.state));
    const latest = real[0];
    return {
      id: t.id,
      projectId: t.projectId,
      number: t.number,
      key: keyOf(t.projectId, t.number),
      title: t.title,
      labels,
      url: t.url,
      authorAssociation: t.authorAssociation,
      status: ticketStatus({ issueState: t.issueState === "closed" ? "closed" : "open" }, runs),
      activeRunId: active?.id ?? null,
      activeRunState: active?.state ?? null,
      latestRun: latest ? { id: latest.id, state: latest.state, pullRequestState: latest.pullRequestState } : null,
    };
  });

  // One read serves the whole page: `all` has every Ticket (for the per-Project counts), the rest is filtered.
  const projectId = filters.oneProject ? pickProject(projects, filters.projectId)?.id : filters.projectId;
  const inProject = projectId ? rows.filter((r) => r.projectId === projectId) : rows;
  // Counts for the status chips: every Ticket the search matches, any status.
  const matching = inProject.filter((r) => !q || r.title.toLowerCase().includes(q) || r.key.toLowerCase().includes(q));
  const counts: Record<string, number> = {};
  for (const r of matching) counts[r.status] = (counts[r.status] ?? 0) + 1;

  const inView = (r: TicketRow) => !filters.view || (filters.view === "Closed") === (r.status === "Closed");
  const views: Record<TicketView, number> = { Open: matching.filter((r) => r.status !== "Closed").length, Closed: counts.Closed ?? 0 };

  // The label choices: every label on the Tickets in view that the search matches, most used first.
  const perLabel = new Map<string, number>();
  for (const r of matching) if (inView(r)) for (const l of r.labels) perLabel.set(l, (perLabel.get(l) ?? 0) + 1);
  const labelCounts = [...perLabel].sort(([a, n], [b, m]) => m - n || a.localeCompare(b));

  const withLabel = (r: TicketRow) => !filters.labels?.length || r.labels.some((l) => filters.labels!.includes(l));
  const keep = (r: TicketRow) => inView(r) && (!filters.status || r.status === filters.status) && withLabel(r);
  // Sorted before paging, so the order covers the whole list.
  const listed = sortRows(matching.filter(keep), sort, ticketSortKeys);
  // Without paging (tests, callers that need them all), every listed Ticket.
  const shown = paging ? pageOf(listed, paging) : { rows: listed, page: 1, total: listed.length };
  return { projects, projectId: projectId ?? null, all: rows, counts, views, labelCounts, total: matching.length, listed: shown.total, page: shown.page, rows: shown.rows };
}
