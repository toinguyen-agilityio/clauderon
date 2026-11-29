import { cookies } from "next/headers";
import { ThemeToggle } from "../../components/theme-toggle";
import type { ReactNode } from "react";
import { signOut } from "../../auth";
import { Avatar, Brand } from "../../components/brand";
import { Icon } from "../../components/icons";
import { NeedsYouProvider } from "../../components/needs-you-live";
import { NotificationsProvider } from "../../components/notifications-live";
import { ShellSocketProvider } from "../../components/shell-socket";
import { needsYouAction, tourFactsAction } from "./actions";
import { TourProvider } from "../../components/tour/tour-provider";
import { isOperator } from "@clauderon/db";
import { MobileShell } from "../../components/mobile-shell";
import { OrgSwitcher } from "../../components/org-switcher";
import { viewSwitcher } from "../../server/orgs";
import { OrgProvider } from "../../components/org-link";
import { SideNav } from "../../components/side-nav";
import { parseCollapsed, SIDEBAR_COOKIE } from "../../components/sidebar-state";
import { needsYouCount } from "../../server/runs";
import { deps, gatewayUrl, requireOrg } from "../../server/runtime";
import { appVersion } from "../../server/version";

/** The signed-in shell of the prototype: left rail, work area on the right. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const { member, org } = await requireOrg();
  const [needsYou, switcher] = await Promise.all([needsYouCount(deps(org.id), org), viewSwitcher(deps(org.id), member)]);
  const collapsed = parseCollapsed((await cookies()).get(SIDEBAR_COOKIE)?.value);

  return (
    <OrgProvider slug={org.slug}>
    <ShellSocketProvider gatewayUrl={gatewayUrl()}>
    <NotificationsProvider>
    <TourProvider isOperator={isOperator(member.email, deps(org.id).operators)} loadFacts={tourFactsAction}>
    <div className="shell">
      <NeedsYouProvider initial={needsYou} load={needsYouAction}>
      <MobileShell needsYou={needsYou} collapsed={collapsed}>
        <Brand />
        <div className="side-org">
          <OrgSwitcher current={org} orgs={switcher.orgs} invitations={switcher.invitations} />
        </div>
        <SideNav needsYou={needsYou} />
        <div className="side-foot">
          <div className="me">
            <Avatar name={member.name} email={member.email} picture={member.pictureUrl} />
            <div className="me-text grow">
              <div className="me-name clip">{member.name ?? member.email}</div>
              <div className="small faint me-email">{member.email}</div>
            </div>
          </div>
          <div className="side-tools">
            <ThemeToggle />
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/sign-in" });
              }}
            >
              <button type="submit" className="icon-btn" aria-label="Sign out" title="Sign out">
                {Icon.signOut}
              </button>
            </form>
          </div>
          {appVersion(process.env) && (
            <div className="small faint side-version" title="App version">
              {appVersion(process.env)}
            </div>
          )}
        </div>
      </MobileShell>
      </NeedsYouProvider>
      <main className="main">
        <div className="view">{children}</div>
      </main>
    </div>
    </TourProvider>
    </NotificationsProvider>
    </ShellSocketProvider>
    </OrgProvider>
  );
}
