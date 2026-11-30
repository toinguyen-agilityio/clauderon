import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { schema, sql, type Db } from "@clauderon/db";
import { FakeClock, FakeGitHub, createTestDatabase, memberRow, projectRow, type TestDatabase, orgContext } from "@clauderon/testing";
import type { OrgContext } from "../src/server/deps";
import { appGitHubToken, removeGitHubToken, saveGitHubToken, viewGitHubAccess, type GitHubAccessDeps } from "../src/server/github-access";
import { GitHubError, gitHubApi } from "../src/server/github";
import { seal, unseal } from "../src/server/secret-box";

const SECRET = "test-session-secret";
const TOKEN = "github_pat_11AAAAAAA0abcdefghijklmnopqrstuvwxyz1234";

let test: TestDatabase;
let db: Db;
/** The Organization the tests work in: Acme, as an Owner unless a test says otherwise. */
let org: OrgContext;
let deps: GitHubAccessDeps;
let logins: Record<string, string>;

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  org = await orgContext(db);
  await db.execute(sql`truncate member, github_access, audit_entry, project cascade`);
  logins = { [TOKEN]: "acme-bot", "ghp_second0000000000000000000000000wxyz": "acme-bot-2" };
  deps = {
    db,
    operators: ["op@example.com"],
    clock: new FakeClock(new Date("2026-11-24T09:00:00Z")),
    publish: () => {},
    command: async () => {},
    github: new FakeGitHub(),
    sessionSecret: SECRET,
    gitHubLogin: async (token) => {
      const login = logins[token];
      if (!login) throw new GitHubError("GitHub: the token was revoked or is invalid", 401);
      return login;
    },
  };
});

describe("Sealing the GitHub token (ADR 0010)", () => {
  it("round-trips with the same secret, and gives nothing back under another one", () => {
    const sealed = seal(TOKEN, SECRET);
    expect(sealed).not.toContain(TOKEN.slice(12));
    expect(seal(TOKEN, SECRET)).not.toBe(sealed);
    expect(unseal(sealed, SECRET)).toBe(TOKEN);
    expect(unseal(sealed, "another-secret")).toBeNull();
    expect(unseal("v1.broken", SECRET)).toBeNull();
  });
});

describe("The app's GitHub token on the Projects page (PRJ-2, ADR 0010)", () => {
  it("an Operator saves a token GitHub accepts; it is stored sealed and shown only by login and last four characters", async () => {
    const op = await memberRow(db, "op@example.com");
    expect(await viewGitHubAccess(deps, org)).toBeNull();

    expect(await saveGitHubToken(deps, org, op, `  ${TOKEN}\n`)).toEqual({ ok: true, login: "acme-bot" });

    const [row] = await db.select().from(schema.githubAccess);
    expect(row!.tokenSealed).not.toContain(TOKEN);
    expect(await appGitHubToken(db, org.id, SECRET)).toBe(TOKEN);
    expect(await viewGitHubAccess(deps, org)).toEqual({ login: "acme-bot", last4: "1234", setByEmail: "op@example.com", setAt: new Date("2026-11-24T09:00:00Z") });
    const audit = await db.select().from(schema.auditEntry);
    expect(audit.map((a) => [a.action, a.detail])).toEqual([["github.token.set", { login: "acme-bot" }]]);
    expect(JSON.stringify(audit)).not.toContain(TOKEN);
  });

  it("reads every Project again once a token is saved, so an old read failure goes away", async () => {
    const op = await memberRow(db, "op@example.com");
    const p = await projectRow(db, "acme", "web", "main", org.id);
    await db.execute(sql`update project set sync_error = 'GitHub: no token is set.' where id = ${p.id}`);
    (deps.github as FakeGitHub).addRepository({ owner: "acme", repo: "web", defaultBranch: "main" }).addIssue("acme", "web", { number: 1, title: "First" });
    expect(await saveGitHubToken(deps, org, op, TOKEN)).toEqual({ ok: true, login: "acme-bot" });
    expect(await db.select().from(schema.project)).toMatchObject([{ id: p.id, syncError: null }]);
    expect(await db.select().from(schema.ticket)).toHaveLength(1);
  });

  it("replaces the token in place, and removes it", async () => {
    const op = await memberRow(db, "op@example.com");
    await saveGitHubToken(deps, org, op, TOKEN);
    expect(await saveGitHubToken(deps, org, op, "ghp_second0000000000000000000000000wxyz")).toEqual({ ok: true, login: "acme-bot-2" });
    expect(await db.select().from(schema.githubAccess)).toHaveLength(1);
    expect(await appGitHubToken(db, org.id, SECRET)).toBe("ghp_second0000000000000000000000000wxyz");

    expect(await removeGitHubToken(deps, org, op)).toBe(true);
    expect(await viewGitHubAccess(deps, org)).toBeNull();
    expect(await removeGitHubToken(deps, org, op)).toBe(false);
    expect((await db.select().from(schema.auditEntry)).map((a) => a.action)).toEqual(["github.token.set", "github.token.set", "github.token.remove"]);
  });

  it("refuses a token GitHub refuses, an empty one, and anyone who is not the Owner, Admins included", async () => {
    const asMember = { ...org, role: "member" as const };
    const asAdmin = { ...org, role: "admin" as const };
    const op = await memberRow(db, "op@example.com");
    const bob = await memberRow(db, "bob@example.com");
    expect(await saveGitHubToken(deps, org, op, "ghp_revoked")).toEqual({ ok: false, error: expect.stringContaining("refused") });
    expect(await saveGitHubToken(deps, org, op, "   ")).toEqual({ ok: false, error: "Paste a token." });
    expect(await saveGitHubToken(deps, org, op, "two words")).toMatchObject({ ok: false });
    expect(await saveGitHubToken(deps, asMember, bob, TOKEN)).toBe("not-found");
    expect(await removeGitHubToken(deps, asMember, bob)).toBe("not-found");
    expect(await saveGitHubToken(deps, asAdmin, bob, TOKEN)).toBe("not-found");
    expect(await removeGitHubToken(deps, asAdmin, bob)).toBe("not-found");
    expect(await db.select().from(schema.githubAccess)).toEqual([]);
  });

  it("GitHub reads fail with a pointer to the Projects page when no token is set or SESSION_SECRET changed", async () => {
    await expect(appGitHubToken(db, org.id, SECRET)).rejects.toThrow("The organization's Owner adds one on the Projects page");
    const op = await memberRow(db, "op@example.com");
    await saveGitHubToken(deps, org, op, TOKEN);
    await expect(appGitHubToken(db, org.id, "rotated-secret")).rejects.toThrow("SESSION_SECRET changed");
  });

  it("the GitHub reader uses the token saved at the time of each request", async () => {
    const seen: (string | null)[] = [];
    const fetcher = (async (_url: string, init?: RequestInit) => {
      seen.push(new Headers(init?.headers).get("authorization"));
      return new Response("[]", { status: 200 });
    }) as typeof fetch;
    let current = "ghp_first";
    const reader = gitHubApi(async () => current, fetcher);
    await reader.listBranches("acme", "web");
    current = "ghp_second";
    await reader.listBranches("acme", "web");
    expect(seen).toEqual(["Bearer ghp_first", "Bearer ghp_second"]);
  });
});
