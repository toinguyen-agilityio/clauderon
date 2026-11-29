// Organization addresses (ADR 0013): every page of an Organization is served at /o/<slug>/…;
// `proxy.ts` rewrites that to the page's own route and names the Organization in a header.
// No imports here: the proxy, server code and client components all use it.

/** The request header `proxy.ts` sets from the address; never trusted from the browser. */
export const ORG_HEADER = "x-org-slug";

/** The first segment of the app's own pages, which live under an Organization. */
export const ORG_PAGES = ["tickets", "runs", "pull-requests", "needs-you", "flows", "machines", "projects", "members", "audit", "allowlist", "settings"] as const;

const PAGE = new RegExp(`^/(${ORG_PAGES.join("|")})(?=/|\\?|#|$)`);

/** Whether a path is one of an Organization's pages, written without its /o/<slug> prefix. */
export function isOrgPage(path: string): boolean {
  return PAGE.test(path);
}

/** The address of an Organization's page: `/runs/1` in `acme` is `/o/acme/runs/1`. Other paths are left as they are. */
export function orgPath(slug: string, path: string): string {
  return isOrgPage(path) ? `/o/${slug}${path}` : path;
}

/** `/o/acme/runs/1` → { slug: "acme", rest: "/runs/1" }; null for any other path. */
export function splitOrgPath(pathname: string): { slug: string; rest: string } | null {
  const m = /^\/o\/([a-z0-9][a-z0-9-]{0,39})(\/.*)?$/.exec(pathname);
  return m ? { slug: m[1]!, rest: m[2] ?? "/" } : null;
}
