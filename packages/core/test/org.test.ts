import { describe, expect, it } from "vitest";
import { can, isValidOrgSlug, ORG_ACTIONS, ORG_ROLES, slugifyOrgName, type OrgAction } from "../src/index";

describe("organization roles", () => {
  it("lists the roles from most to least power", () => {
    expect(ORG_ROLES).toEqual(["owner", "admin", "member"]);
  });

  it("gives Owners everything", () => {
    for (const a of ORG_ACTIONS) expect(can("owner", a)).toBe(true);
  });

  it("lets Admins invite and remove Members, manage Projects and the token, but not roles or the Org", () => {
    const allowed: OrgAction[] = ["invite-member", "remove-member", "manage-projects", "manage-github-token", "edit-flows", "run"];
    const refused: OrgAction[] = ["change-roles", "rename-org", "delete-org", "invite-admin", "invite-owner", "remove-admin", "remove-owner"];
    expect(allowed.every((a) => can("admin", a))).toBe(true);
    expect(refused.some((a) => can("admin", a))).toBe(false);
  });

  it("lets Members only edit Flows and run", () => {
    expect(ORG_ACTIONS.filter((a) => can("member", a))).toEqual(["edit-flows", "run"]);
  });
});

describe("organization slugs", () => {
  it("slugifies names", () => {
    expect(slugifyOrgName("Nimbus Team")).toBe("nimbus-team");
    expect(slugifyOrgName("  Huy's  org!! ")).toBe("huy-s-org");
    expect(slugifyOrgName("Đội Ngũ")).toBe("doi-ngu");
    expect(slugifyOrgName("!!!")).toBe("");
    expect(slugifyOrgName("x".repeat(60))).toHaveLength(40);
  });

  it("validates slugs", () => {
    expect(isValidOrgSlug("agility")).toBe(true);
    expect(isValidOrgSlug("nimbus-team-2")).toBe(true);
    expect(isValidOrgSlug("a")).toBe(false);
    expect(isValidOrgSlug("x".repeat(41))).toBe(false);
    expect(isValidOrgSlug("-agility")).toBe(false);
    expect(isValidOrgSlug("agility-")).toBe(false);
    expect(isValidOrgSlug("Agility")).toBe(false);
    expect(isValidOrgSlug("new")).toBe(false);
  });
});
