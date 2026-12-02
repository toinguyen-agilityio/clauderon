"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, type ComponentProps, type ReactNode } from "react";
import { orgPath, splitOrgPath } from "../org-path";

// The current Organization for client components (ADR 0013): links and navigation to the
// app's pages go to /o/<slug>/… so a tab stays in its Organization.

const OrgSlug = createContext<string | null>(null);
const ShellSlug = createContext<string | null>(null);

export function OrgProvider({ slug, children }: { slug: string; children: ReactNode }) {
  // Every Organization's pages are rewritten to the same routes, so on a client navigation to
  // another Organization the App Router keeps this layout and its old `slug`. Until the shell is
  // reloaded, links follow the Organization in the address, not the one the shell was rendered for.
  const router = useRouter();
  const inAddress = splitOrgPath(usePathname())?.slug ?? slug;
  useEffect(() => {
    if (inAddress !== slug) router.refresh();
  }, [inAddress, slug, router]);
  return (
    <ShellSlug.Provider value={slug}>
      <OrgSlug.Provider value={inAddress}>{children}</OrgSlug.Provider>
    </ShellSlug.Provider>
  );
}

/** The Organization the address moved to while the shell still shows another one; null once they agree. */
export function useOrgSwitching(): string | null {
  const shown = useContext(ShellSlug);
  const inAddress = useContext(OrgSlug);
  return inAddress !== shown ? inAddress : null;
}

/** The current Organization's slug, for requests that are not page addresses (an API route's `?org=`). */
export function useOrgSlug(): string | null {
  return useContext(OrgSlug);
}

/**
 * The address of one of the current Organization's pages; any other path is left as it is.
 * Stable while the slug is: effects list it as a dependency (the tour redraws on every change).
 */
export function useOrgHref(): (path: string) => string {
  const slug = useContext(OrgSlug);
  return useCallback((path: string) => (slug ? orgPath(slug, path) : path), [slug]);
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
