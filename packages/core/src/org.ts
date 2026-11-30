// Organization roles and slugs (ADR 0013): pure rules, no I/O.

export const ORG_ROLES = ["owner", "admin", "member"] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const ORG_ACTIONS = [
  "change-roles",
  "rename-org",
  "delete-org",
  "invite-member",
  "invite-admin",
  "invite-owner",
  "remove-member",
  "remove-admin",
  "remove-owner",
  "manage-projects",
  "manage-github-token",
  "edit-flows",
  "run",
] as const;
export type OrgAction = (typeof ORG_ACTIONS)[number];

const ADMIN_ACTIONS: ReadonlySet<OrgAction> = new Set(["invite-member", "remove-member", "manage-projects", "manage-github-token", "edit-flows", "run"]);
const MEMBER_ACTIONS: ReadonlySet<OrgAction> = new Set(["edit-flows", "run"]);

/** Only Owners change roles and the Org itself; Admins manage Members, Projects and the token. */
export function can(role: OrgRole, action: OrgAction): boolean {
  if (role === "owner") return true;
  return (role === "admin" ? ADMIN_ACTIONS : MEMBER_ACTIONS).has(action);
}

export const ORG_SLUG_MAX = 40;
/** Words that name app routes under `/o/` or next to it. */
export const RESERVED_ORG_SLUGS: readonly string[] = ["new", "invite", "settings", "api", "admin"];

/** An address from a name: ASCII letters and digits, dashes between words. */
export function slugifyOrgName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, ORG_SLUG_MAX)
    .replace(/-+$/, "");
}

export function isValidOrgSlug(slug: string): boolean {
  return /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])$/.test(slug) && !RESERVED_ORG_SLUGS.includes(slug);
}
