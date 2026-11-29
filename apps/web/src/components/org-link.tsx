"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from "react";
import { orgPath } from "../org-path";

// The current Organization for client components (ADR 0013): links and navigation to the
// app's pages go to /o/<slug>/… so a tab stays in its Organization.

const OrgSlug = createContext<string | null>(null);

export function OrgProvider({ slug, children }: { slug: string; children: ReactNode }) {
  return <OrgSlug.Provider value={slug}>{children}</OrgSlug.Provider>;
}

/** The current Organization's slug, for requests that are not page addresses (an API route's `?org=`). */
export function useOrgSlug(): string | null {
  return useContext(OrgSlug);
}

/** The address of one of the current Organization's pages; any other path is left as it is. */
export function useOrgHref(): (path: string) => string {
  const slug = useContext(OrgSlug);
  return (path) => (slug ? orgPath(slug, path) : path);
}

/** `useRouter`, with `push` and `replace` going to the current Organization's pages. */
export function useOrgRouter(): ReturnType<typeof useRouter> {
  const router = useRouter();
  const slug = useContext(OrgSlug);
  return useMemo(() => {
    const to = (path: string) => (slug ? orgPath(slug, path) : path);
    return {
      ...router,
      push: (path, options) => (options ? router.push(to(path), options) : router.push(to(path))),
      replace: (path, options) => (options ? router.replace(to(path), options) : router.replace(to(path))),
    };
  }, [router, slug]);
}

/** `next/link`, with an app page's `href` sent to the current Organization. */
export default function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  const to = useOrgHref();
  return <NextLink href={typeof href === "string" ? to(href) : href} {...rest} />;
}
