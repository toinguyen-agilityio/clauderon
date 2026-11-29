import { NextResponse, type NextRequest } from "next/server";
import { ORG_HEADER, isOrgPage, splitOrgPath } from "./org-path";

// Organization addresses (ADR 0013). /o/<slug>/runs/1 is served by the /runs/[id] page with the
// Organization named in a request header; the server still checks the Member is in it. An old
// address without the prefix goes to the Organization worked in last.

/** The last Organization's slug, so an old address lands there without a database read here. */
export const LAST_ORG_COOKIE = "clauderon-org";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const headers = new Headers(request.headers);
  // Only this proxy names the Organization.
  headers.delete(ORG_HEADER);

  const inOrg = splitOrgPath(pathname);
  if (inOrg) {
    if (inOrg.rest === "/") return NextResponse.redirect(new URL(`/o/${inOrg.slug}/tickets${search}`, request.url));
    headers.set(ORG_HEADER, inOrg.slug);
    const response = NextResponse.rewrite(new URL(`${inOrg.rest}${search}`, request.url), { request: { headers } });
    response.cookies.set(LAST_ORG_COOKIE, inOrg.slug, { path: "/", sameSite: "lax", httpOnly: true, maxAge: 60 * 60 * 24 * 365 });
    return response;
  }

  // An old address, a bookmark or a link written without the prefix: open it in the last Organization.
  if (request.method === "GET" && isOrgPage(pathname)) {
    const last = request.cookies.get(LAST_ORG_COOKIE)?.value;
    const target = last && /^[a-z0-9-]{1,40}$/.test(last) ? `/o/${last}${pathname}${search}` : `/?to=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(new URL(target, request.url));
  }

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|agent/).*)"],
};
