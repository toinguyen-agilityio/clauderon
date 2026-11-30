import Link from "../../../components/org-link";
import { Suspense } from "react";
import { getMachineOfMember } from "@clauderon/db";
import { deps, requireOrg } from "../../../server/runtime";
import { listParam, TICKET_SORTS, viewTickets } from "../../../server/tickets";
import { Icon } from "../../../components/icons";
import { ago } from "../../../components/format";
import { Pager } from "../../../components/pager";
import { parsePaging } from "../../../components/paging";
import { parseSort } from "../../../components/sorting";
import { tagColor } from "../../../components/state-pill";
import { FilterLink, FilterResults, TicketFilterMenu, TicketFilters, TicketSearch } from "./ticket-filters";
import { TicketTable } from "./ticket-table";
import { TicketsSync } from "./tickets-sync";

export const dynamic = "force-dynamic";

// `label` (repeated) keeps the open Tickets with any of those labels.
type Search = { project?: string; q?: string; label?: string | string[]; page?: string; size?: string; sort?: string; dir?: string };

/** A query string from the search, repeating `label`. */
function queryOf(search: Search) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) for (const v of listParam(value)) query.append(key, v);
  return query;
}

export default async function TicketsPage({ searchParams }: { searchParams: Promise<Search & { status?: unknown }> }) {
  const { member, org } = await requireOrg();
  // Only open Tickets are listed; an old `?status=` link is ignored.
  const { status: _old, ...search } = await searchParams;
  const labels = listParam(search.label);
  // Render from the database; TicketsSync pulls GitHub afterwards (at most once a minute per Project).
  const paging = parsePaging(search);
  const [{ projects, all, labelCounts, rows, listed, page }, machine] = await Promise.all([
    viewTickets(deps(org.id), org, { projectId: search.project, q: search.q, view: "Open", labels }, paging, parseSort(search, TICKET_SORTS)),
    getMachineOfMember(deps(org.id).db, member.id),
  ]);
  const href = (change: Search) => {
    // A new filter starts again at page 1; the page size stays.
    const query = queryOf({ ...search, page: undefined, ...change });
    return `/tickets${query.size ? `?${query}` : ""}`;
  };
  // What the filter menu keeps when it changes the labels: the Project, search, sort and page size.
  const keep = queryOf({ ...search, page: undefined, label: undefined }).toString();
  // The Project tabs count open Tickets, the only ones listed.
  const open = all.filter((r) => r.status !== "Closed");
  const perProject = (id: string) => open.filter((r) => r.projectId === id).length;
  const failed = projects.filter((p) => p.syncError);

  // The newest successful sync of any Project, for the "Synced … ago" line.
  const lastSynced = projects.reduce<Date | null>((d, p) => (p.lastSyncedAt && (!d || p.lastSyncedAt > d) ? p.lastSyncedAt : d), null);

  return (
    <>
      <TicketsSync />
      <div className="page-head">
        <div>
          <h1>Tickets</h1>
          <p className="sub">GitHub issues from your Projects. Select the ones to work on and start Runs on your Machine.</p>
        </div>
        {projects.length > 0 && (
          <p className="tk-synced small" title="Tickets sync from GitHub in the background, at most once a minute.">
            {Icon.sync}
            {lastSynced ? `Synced from GitHub ${ago(lastSynced)}` : "Not synced from GitHub yet"}
          </p>
        )}
      </div>

      {!(machine?.tokenHash && machine.claudeLoggedIn && machine.ghLoggedIn) && (
        <div className="banner wait">
          <div className="grow small">
            <b>{machine?.tokenHash ? "Log in to Claude Code and gh on your Machine" : "Pair your computer"} to start Runs.</b> Runs always run on your own
            Machine, with your own accounts.
          </div>
          <Link className="btn sm primary" href={machine?.tokenHash ? `/machines/${machine.id}` : "/machines"}>
            {machine?.tokenHash ? "Open my Machine" : "Pair my computer"}
          </Link>
        </div>
      )}

      {failed.length > 0 && (
        <div className="banner wait">
          <div className="grow small">
            <b>Could not read {failed.map((p) => p.repo).join(", ")} from GitHub.</b> Showing the last synced issues. {failed[0]!.syncError}
          </div>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="card empty">
          <b>No Project yet</b>
          Enable a repository on the <Link href="/projects">Projects</Link> page; its open issues show up here.
        </div>
      ) : (
        <TicketFilters>
          <section className="tk-board" aria-label="Tickets">
            <div className="tk-toolbar">
              <nav className="tk-tabs" aria-label="Project">
                <FilterLink href={href({ project: undefined })} className={!search.project ? "on" : ""} current={!search.project}>
                  All projects <span className="n">{open.length}</span>
                </FilterLink>
                {projects.map((p) => (
                  <FilterLink key={p.id} href={href({ project: p.id })} className={search.project === p.id ? "on" : ""} current={search.project === p.id}>
                    <i aria-hidden style={{ background: tagColor(p.repo) }} />
                  {p.repo} <span className="n">{perProject(p.id)}</span>
                  </FilterLink>
                ))}
              </nav>
              <div className="tk-tools">
                <TicketFilterMenu
                  keep={keep}
                  labels={labels}
                  labelChoices={labelCounts.map(([name, n]) => ({ name, n, color: tagColor(name) }))}
                />
                <TicketSearch keep={queryOf({ ...search, page: undefined, q: undefined }).toString()} q={search.q} />
              </div>
            </div>

            <FilterResults>
              <TicketTable rows={rows} searched={!!search.q} view="Open" />
            </FilterResults>
            <Suspense>
              <Pager page={page} size={paging.size} total={listed} />
            </Suspense>
          </section>
        </TicketFilters>
      )}
    </>
  );
}
