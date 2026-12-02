import Link from "../../../components/org-link";
import { ago } from "../../../components/format";
import { StatePill } from "../../../components/state-pill";
import { CancelRun } from "../runs/[id]/cancel-run";

type Kept = { runId: string; state: string; endedAt: Date | null; ticketTitle: string; flowName: string; key: string };

/**
 * Failed or Interrupted Runs whose worktree stays on this Machine (RUN-14). Cancelling one ends the
 * Run for good and removes its worktree and local branch (ADR 0016). Shown to the owner only.
 */
export function KeptWorktrees({ runs, now }: { runs: Kept[]; now: Date }) {
  return (
    <section className="card card-pad stack" aria-labelledby="mach-kept-h" data-testid="kept-worktrees">
      <h2 id="mach-kept-h" className="mach-card-h">
        Kept worktrees
      </h2>
      {runs.length === 0 ? (
        <p className="faint small">None. A Failed or Interrupted Run keeps its worktree here until it is retried to success or cancelled.</p>
      ) : (
        <>
          <p className="faint small">These Runs keep their worktree under ~/.clauderon so they can be retried. Cancel a Run to remove its worktree; the pushed branch stays on GitHub.</p>
          <table className="tbl">
            <thead>
              <tr>
                <th>Run</th>
                <th>State</th>
                <th>Ended</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.runId}>
                  <td>
                    <Link href={`/runs/${r.runId}`}>
                      <span className="mono">{r.key}</span> {r.ticketTitle}
                    </Link>
                    <div className="faint small">{r.flowName}</div>
                  </td>
                  <td>
                    <StatePill state={r.state} />
                  </td>
                  <td className="faint">{ago(r.endedAt, now)}</td>
                  <td className="num">
                    <CancelRun runId={r.runId} running={false} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
