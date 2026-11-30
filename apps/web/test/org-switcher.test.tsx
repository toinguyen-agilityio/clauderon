// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/o/acme/tickets" }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("../src/app/org-actions", () => ({ acceptAction: vi.fn(), createOrgAction: vi.fn(), declineAction: vi.fn() }));

import { OrgProvider } from "../src/components/org-link";
import { OrgSwitcher } from "../src/components/org-switcher";

afterEach(cleanup);

const acme = { id: "1", name: "Acme", slug: "acme", role: "owner" as const };
const beta = { id: "2", name: "Beta", slug: "beta", role: "member" as const };

function shell(current = acme) {
  return render(
    <OrgProvider slug={current.slug}>
      <OrgSwitcher current={current} orgs={[acme, beta]} invitations={[]} />
    </OrgProvider>,
  );
}

const plate = () => screen.getByRole("button", { name: /Organization:|Switching to/ });

describe("OrgSwitcher nameplate", () => {
  it("shows the current Organization when the address agrees", () => {
    nav.pathname = "/o/acme/tickets";
    shell();
    expect(plate().textContent).toContain("Acme");
    expect(plate().getAttribute("aria-busy")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the Organization in the address as switching until the shell reloads", () => {
    nav.pathname = "/o/beta/tickets";
    shell();
    expect(plate().getAttribute("aria-label")).toBe("Switching to Beta");
    expect(plate().getAttribute("aria-busy")).toBe("true");
    expect(plate().textContent).toContain("Switching…");
    expect(screen.getByRole("status").textContent).toContain("Beta");
    expect(screen.getByRole("status").textContent).toContain("Switching organization…");
  });

  it("shows the picked Organization as switching as soon as it is clicked", () => {
    nav.pathname = "/o/acme/tickets";
    shell();
    fireEvent.click(plate());
    fireEvent.click(screen.getByRole("link", { name: /Beta/ }));
    expect(plate().getAttribute("aria-label")).toBe("Switching to Beta");
    expect(screen.getByRole("status").textContent).toContain("Beta");
  });

  it("stops switching once the shell shows the picked Organization", () => {
    nav.pathname = "/o/acme/tickets";
    const { rerender } = shell();
    fireEvent.click(plate());
    fireEvent.click(screen.getByRole("link", { name: /Beta/ }));
    nav.pathname = "/o/beta/tickets";
    rerender(
      <OrgProvider slug="beta">
        <OrgSwitcher current={beta} orgs={[acme, beta]} invitations={[]} />
      </OrgProvider>,
    );
    expect(plate().getAttribute("aria-label")).toBe("Organization: Beta. Switch organization");
    expect(plate().getAttribute("aria-busy")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("uncovers the app when a picked switch never lands", () => {
    vi.useFakeTimers();
    try {
      nav.pathname = "/o/acme/tickets";
      shell();
      fireEvent.click(plate());
      fireEvent.click(screen.getByRole("link", { name: /Beta/ }));
      expect(screen.getByRole("status")).toBeTruthy();
      act(() => vi.advanceTimersByTime(15_000));
      expect(screen.queryByRole("status")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
