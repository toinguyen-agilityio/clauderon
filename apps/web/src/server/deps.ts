import type { GitHubReader, OrgRole } from "@clauderon/core";
import type { CommandPublish } from "@clauderon/db";
import type { AccessDeps } from "./access";

/** What the app's commands and queries need; tests pass fakes (spec "test seam"). */
export type AppDeps = AccessDeps & {
  /** Asks the Gateway to act (Postgres NOTIFY). */
  command: CommandPublish;
  /** Reads GitHub with the token of the Organization being worked in (ADR 0013). */
  github: GitHubReader;
};

export type Viewer = { id: string; email: string };

/** The Organization a request works in, and the viewer's Role there (ADR 0013). */
export type OrgContext = { id: string; slug: string; name: string; role: OrgRole };
