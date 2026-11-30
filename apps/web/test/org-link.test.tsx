// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/o/acme/tickets", refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ refresh: nav.refresh, push: nav.push, replace: nav.replace }),
}));

import Link, { OrgProvider, useOrgSlug } from "../src/components/org-link";

afterEach(cleanup);
beforeEach(() => {
  nav.refresh.mockClear();
});

function Probe() {
  return (
    <>
      <span data-testid="slug">{useOrgSlug()}</span>
      <Link href="/runs">Runs</Link>
    </>
  );
}

// Every Organization's pages share one route, so the App Router keeps the shell's layout (and
// this provider's slug) when the address moves to another Organization.
describe("OrgProvider", () => {
  it("follows the Organization in the address while the shell still shows the old one", () => {
    nav.pathname = "/o/beta/tickets";
    render(
      <OrgProvider slug="acme">
        <Probe />
      </OrgProvider>,
    );
    expect(screen.getByTestId("slug").textContent).toBe("beta");
    expect(screen.getByRole("link", { name: "Runs" }).getAttribute("href")).toBe("/o/beta/runs");
  });

  it("reloads the shell once the address names another Organization", () => {
    nav.pathname = "/o/beta/tickets";
    render(
      <OrgProvider slug="acme">
        <Probe />
      </OrgProvider>,
    );
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });

  it("leaves the shell alone in its own Organization", () => {
    nav.pathname = "/o/acme/runs/3";
    render(
      <OrgProvider slug="acme">
        <Probe />
      </OrgProvider>,
    );
    expect(screen.getByTestId("slug").textContent).toBe("acme");
    expect(nav.refresh).not.toHaveBeenCalled();
  });
});
