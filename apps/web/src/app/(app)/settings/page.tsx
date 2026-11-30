import { viewSettings } from "../../../server/orgs";
import { requireOrg } from "../../../server/runtime";
import { DeleteOrg, LeaveOrg, RenameForm } from "./forms";

export const dynamic = "force-dynamic";

/** An Organization's settings (ADR 0013): its name and address, leaving it, deleting it. */
export default async function SettingsPage() {
  const { org, deps } = await requireOrg();
  const view = await viewSettings(deps, org);
  return (
    <div className="org-settings">
      <div className="page-head">
        <div>
          <h1>{org.name} settings</h1>
          <p className="sub">Only the Owner can rename or delete the organization.</p>
        </div>
      </div>

      <section className="org-sec" aria-labelledby="s-name">
        <div className="org-sec-l">
          <h2 id="s-name">Name and address</h2>
          <p>How {org.name} appears in the switcher and in its links.</p>
        </div>
        <div className="org-sec-c">
          <RenameForm name={org.name} slug={org.slug} canRename={view.canRename} />
        </div>
      </section>

      <section className="org-sec" aria-labelledby="s-leave">
        <div className="org-sec-l">
          <h2 id="s-leave">Leave {org.name}</h2>
          <p>Your Machine stays yours and keeps running Runs for your other organizations.</p>
        </div>
        <div className="org-sec-c">
          <LeaveOrg orgName={org.name} />
        </div>
      </section>

      {view.canDelete && (
        <section className="org-sec" aria-labelledby="s-delete">
          <div className="org-sec-l">
            <h2 id="s-delete" className="org-danger">
              Delete {org.name}
            </h2>
            <p>Removes the organization for every member. This can&apos;t be undone.</p>
          </div>
          <div className="org-sec-c">
            <DeleteOrg orgName={org.name} slug={org.slug} summary={view.summary} />
          </div>
        </section>
      )}
    </div>
  );
}
