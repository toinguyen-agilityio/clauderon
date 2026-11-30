import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import {
  acceptInvite,
  changeRole,
  createOrg,
  declineInvite,
  deleteOrg,
  ensureLandingOrg,
  invitationByToken,
  invitationsFor,
  inviteToOrg,
  listOrgInvites,
  listOrgMembers,
  membershipsOf,
  orgSummary,
  removeFromOrg,
  renameOrg,
  renewInviteLink,
  revokeInvite,
  schema,
  type Actor,
  type Db,
} from "../src/index";
import { createTestDatabase, createTestDatabaseAt, type TestDatabase } from "../src/test-database";

// ADR 0013: managing Organizations.

let test: TestDatabase;
let db: Db;

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());
beforeEach(async () => {
  await db.execute(sql`truncate organization, member, machine, project, ticket, batch, run, audit_entry, flow, flow_version, node cascade`);
});

const person = async (email: string, name: string | null = null) => (await db.insert(schema.member).values({ email, name }).returning())[0]!;
const asActor = (p: { id: string; email: string }, role: Actor["role"]): Actor => ({ id: p.id, email: p.email, role });
async function orgWithOwner(slug = "acme") {
  const owner = await person(`owner@${slug}.test`, "Olive");
  const made = await createOrg(db, owner, { name: slug === "acme" ? "Acme" : slug, slug });
  if (!made.ok) throw new Error(made.reason);
  return { org: made.org, owner: asActor(owner, "owner") };
}
async function join(orgId: string, p: { id: string }, role: Actor["role"]) {
  await db.insert(schema.membership).values({ orgId, memberId: p.id, role });
}
async function activeRunFor(orgId: string, starterId: string) {
  const [project] = await db.insert(schema.project).values({ orgId, owner: "a", repo: `r${Math.random()}`, baseBranch: "main", enabledByEmail: "x" }).returning();
  const [batch] = await db.insert(schema.batch).values({ orgId, starterMemberId: starterId }).returning();
  const [r] = await db.insert(schema.run).values({ orgId, batchId: batch!.id, projectId: project!.id, flowSnapshot: {}, starterMemberId: starterId, state: "running" }).returning();
  return r!;
}

describe("creating Organizations", () => {
  it("makes the creator its Owner, and refuses a taken or reserved address", async () => {
    const ann = await person("ann@example.com");
    const made = await createOrg(db, ann, { name: "Nimbus Team" });
    expect(made).toMatchObject({ ok: true, org: { name: "Nimbus Team", slug: "nimbus-team" } });
    expect((await membershipsOf(db, ann.id)).map((m) => m.role)).toEqual(["owner"]);
    expect(await createOrg(db, ann, { name: "Nimbus Team" })).toEqual({ ok: false, reason: "slug-taken" });
    expect(await createOrg(db, ann, { name: "New", slug: "new" })).toEqual({ ok: false, reason: "slug" });
    expect(await createOrg(db, ann, { name: "  " })).toEqual({ ok: false, reason: "name" });
  });

  it("gives someone with no Organization and no Invitation one of their own", async () => {
    const ann = await person("ann.vo@example.com", "Ann Vo");
    const org = await ensureLandingOrg(db, ann, false);
    expect(org).toMatchObject({ name: "Ann's org", slug: "ann-vo" });
    expect(await ensureLandingOrg(db, ann, false)).toMatchObject({ id: org!.id });
    const other = await person("ann.vo@other.test");
    expect(await ensureLandingOrg(db, other, false)).toMatchObject({ slug: "ann-vo-2", name: "ann.vo's org" });
  });

  it("gives none while Invitations wait, so the Welcome page can offer them", async () => {
    const { org, owner } = await orgWithOwner();
    await inviteToOrg(db, org.id, owner, "thao@example.com", "member");
    const thao = await person("thao@example.com");
    expect(await ensureLandingOrg(db, thao, false)).toBeNull();
    await declineInvite(db, thao, (await invitationsFor(db, thao.email))[0]!.id);
    expect(await ensureLandingOrg(db, thao, false)).toMatchObject({ slug: "thao" });
  });

  it("puts an Operator with no Organization in the oldest one, as an Admin since it has an Owner", async () => {
    const { org } = await orgWithOwner("agility");
    const op = await person("op@example.com");
    expect(await ensureLandingOrg(db, op, true)).toMatchObject({ id: org.id });
    expect((await membershipsOf(db, op.id)).map((m) => m.role)).toEqual(["admin"]);
  });

  it("makes an Operator the Owner of the oldest Organization when it has none", async () => {
    const [org] = await db.insert(schema.organization).values({ name: "Agility", slug: "agility" }).returning();
    const op = await person("op@example.com");
    expect(await ensureLandingOrg(db, op, true)).toMatchObject({ id: org!.id });
    expect((await membershipsOf(db, op.id)).map((m) => m.role)).toEqual(["owner"]);
  });
});

describe("Invitations", () => {
  it("the Owner invites Admins and Members, Admins only Members, Members nobody; nobody invites an Owner", async () => {
    const { org, owner } = await orgWithOwner();
    const admin = await person("lan@example.com");
    await join(org.id, admin, "admin");
    expect(await inviteToOrg(db, org.id, owner, "a@example.com", "owner")).toEqual({ ok: false, reason: "not-found" });
    expect(await inviteToOrg(db, org.id, owner, "a@example.com", "admin")).toMatchObject({ ok: true });
    expect(await inviteToOrg(db, org.id, asActor(admin, "admin"), "b@example.com", "admin")).toEqual({ ok: false, reason: "not-found" });
    expect(await inviteToOrg(db, org.id, asActor(admin, "admin"), "B@Example.com", "member")).toMatchObject({ ok: true, invitation: { email: "b@example.com" } });
    expect(await inviteToOrg(db, org.id, asActor(admin, "member"), "c@example.com", "member")).toEqual({ ok: false, reason: "not-found" });
    expect(await inviteToOrg(db, org.id, owner, "not an email", "member")).toEqual({ ok: false, reason: "email" });
    expect(await inviteToOrg(db, org.id, owner, owner.email, "member")).toEqual({ ok: false, reason: "member" });
  });

  it("stores only a hash of the link; a new link replaces the old one; revoking ends it", async () => {
    const { org, owner } = await orgWithOwner();
    const made = await inviteToOrg(db, org.id, owner, "thao@example.com", "member");
    if (!made.ok) throw new Error();
    expect(JSON.stringify(await db.select().from(schema.orgInvite))).not.toContain(made.token);
    expect(await invitationByToken(db, made.token)).toMatchObject({ email: "thao@example.com", org: { slug: "acme" } });
    const renewed = await renewInviteLink(db, org.id, owner, made.invitation.id);
    if (!renewed.ok) throw new Error();
    expect(await invitationByToken(db, made.token)).toBeNull();
    expect(await invitationByToken(db, renewed.token)).not.toBeNull();
    // Inviting the same address again keeps one Invitation.
    await inviteToOrg(db, org.id, owner, "thao@example.com", "admin");
    expect((await listOrgInvites(db, org.id)).map((i) => i.role)).toEqual(["admin"]);
    expect(await revokeInvite(db, org.id, owner, made.invitation.id)).toBe(true);
    expect(await listOrgInvites(db, org.id)).toEqual([]);
  });

  it("only the invited email accepts; accepting joins with the Role and uses it up", async () => {
    const { org, owner } = await orgWithOwner();
    const made = await inviteToOrg(db, org.id, owner, "thao@example.com", "admin");
    if (!made.ok) throw new Error();
    const eve = await person("eve@example.com");
    expect(await acceptInvite(db, eve, made.invitation.id)).toEqual({ ok: false, reason: "not-found" });
    const thao = await person("thao@example.com");
    expect(await acceptInvite(db, thao, made.invitation.id)).toMatchObject({ ok: true, org: { slug: "acme" } });
    expect((await membershipsOf(db, thao.id)).map((m) => [m.org.slug, m.role])).toEqual([["acme", "admin"]]);
    expect(await invitationsFor(db, thao.email)).toEqual([]);
    expect(await acceptInvite(db, thao, made.invitation.id)).toEqual({ ok: false, reason: "not-found" });
  });

  it("joins an Invitation as Owner made before the one-Owner rule as an Admin", async () => {
    const { org, owner } = await orgWithOwner();
    const made = await inviteToOrg(db, org.id, owner, "thao@example.com", "admin");
    if (!made.ok) throw new Error();
    await db.update(schema.orgInvite).set({ role: "owner" }).where(eq(schema.orgInvite.id, made.invitation.id));
    const thao = await person("thao@example.com");
    expect(await acceptInvite(db, thao, made.invitation.id)).toMatchObject({ ok: true });
    expect((await membershipsOf(db, thao.id)).map((m) => m.role)).toEqual(["admin"]);
  });
});

describe("Members and Roles", () => {
  it("lists Members Owners first with their Active Runs there", async () => {
    const { org, owner } = await orgWithOwner();
    const minh = await person("minh@example.com", "Minh");
    await join(org.id, minh, "member");
    await activeRunFor(org.id, minh.id);
    const rows = await listOrgMembers(db, org.id);
    expect(rows.map((r) => [r.email, r.role, r.activeRuns])).toEqual([
      [owner.email, "owner", 0],
      ["minh@example.com", "member", 1],
    ]);
  });

  it("only the Owner changes Roles, and stays Owner until handing it over", async () => {
    const { org, owner } = await orgWithOwner();
    const lan = await person("lan@example.com");
    await join(org.id, lan, "member");
    expect(await changeRole(db, org.id, asActor(lan, "admin"), lan.id, "owner")).toEqual({ ok: false, reason: "not-found" });
    expect(await changeRole(db, org.id, owner, owner.id, "member")).toEqual({ ok: false, reason: "last-owner" });
    expect(await changeRole(db, org.id, owner, lan.id, "admin")).toEqual({ ok: true });
  });

  it("hands ownership over: the new Owner is the only one and the old Owner becomes an Admin", async () => {
    const { org, owner } = await orgWithOwner();
    const lan = await person("lan@example.com");
    await join(org.id, lan, "member");
    expect(await changeRole(db, org.id, owner, lan.id, "owner")).toEqual({ ok: true });
    expect((await listOrgMembers(db, org.id)).map((m) => [m.email, m.role])).toEqual([
      ["lan@example.com", "owner"],
      [owner.email, "admin"],
    ]);
    // The old Owner, now an Admin, changes nothing more.
    expect(await changeRole(db, org.id, owner, owner.id, "owner")).toEqual({ ok: false, reason: "not-found" });
  });

  it("never lets the database hold two Owners of one Organization", async () => {
    const { org } = await orgWithOwner();
    const lan = await person("lan@example.com");
    await expect(join(org.id, lan, "owner")).rejects.toThrow();
  });

  it("refuses removing or leaving with Active Runs there, and for the last Owner; Admins remove Members only", async () => {
    const { org, owner } = await orgWithOwner();
    const lan = await person("lan@example.com");
    const minh = await person("minh@example.com");
    await join(org.id, lan, "admin");
    await join(org.id, minh, "member");
    const r = await activeRunFor(org.id, minh.id);
    expect(await removeFromOrg(db, org.id, asActor(lan, "admin"), minh.id)).toEqual({ ok: false, reason: "active-runs", activeRuns: 1 });
    expect(await removeFromOrg(db, org.id, asActor(minh, "member"), minh.id)).toEqual({ ok: false, reason: "active-runs", activeRuns: 1 });
    await db.update(schema.run).set({ state: "succeeded" }).where(eq(schema.run.id, r.id));
    expect(await removeFromOrg(db, org.id, asActor(lan, "admin"), owner.id)).toEqual({ ok: false, reason: "not-found" });
    expect(await removeFromOrg(db, org.id, owner, owner.id)).toEqual({ ok: false, reason: "last-owner" });
    expect(await removeFromOrg(db, org.id, asActor(lan, "admin"), minh.id)).toEqual({ ok: true });
    expect(await removeFromOrg(db, org.id, asActor(lan, "admin"), lan.id)).toEqual({ ok: true });
    expect((await listOrgMembers(db, org.id)).map((m) => m.email)).toEqual([owner.email]);
    // Their Runs stay.
    expect(await db.select().from(schema.run)).toHaveLength(1);
  });
});

describe("renaming and deleting", () => {
  it("only Owners rename; a taken address is refused", async () => {
    const { org, owner } = await orgWithOwner();
    await orgWithOwner("taken");
    expect(await renameOrg(db, org.id, { ...owner, role: "admin" }, { name: "X", slug: "x-co" })).toEqual({ ok: false, reason: "not-found" });
    expect(await renameOrg(db, org.id, owner, { name: "X", slug: "taken" })).toEqual({ ok: false, reason: "slug-taken" });
    expect(await renameOrg(db, org.id, owner, { name: "Acme Labs", slug: "acme-labs" })).toMatchObject({ ok: true, org: { slug: "acme-labs" } });
  });

  it("deletes everything in it once confirmed and no Run is Active, and nothing of another Organization", async () => {
    const { org, owner } = await orgWithOwner();
    const other = await orgWithOwner("other");
    const r = await activeRunFor(org.id, owner.id);
    await activeRunFor(other.org.id, other.owner.id);
    await db.insert(schema.flow).values({ orgId: org.id, name: "Mine", updatedByEmail: "x" });
    await db.insert(schema.node).values({ orgId: org.id, name: "N", kind: "agent", updatedByEmail: "x" });
    await inviteToOrg(db, org.id, owner, "thao@example.com", "member");
    expect((await orgSummary(db, org.id))).toMatchObject({ projects: 1, flows: 1, runs: 1, activeRuns: 1, members: 1, invitations: 1 });
    expect(await deleteOrg(db, org.id, { ...owner, role: "admin" }, "Acme")).toEqual({ ok: false, reason: "not-found" });
    expect(await deleteOrg(db, org.id, owner, "Acme")).toEqual({ ok: false, reason: "active-runs", activeRuns: 1 });
    await db.update(schema.run).set({ state: "failed" }).where(eq(schema.run.id, r.id));
    expect(await deleteOrg(db, org.id, owner, "Acme")).toEqual({ ok: false, reason: "active-runs", activeRuns: 1 });
    await db.update(schema.run).set({ state: "succeeded" }).where(eq(schema.run.id, r.id));
    expect(await deleteOrg(db, org.id, owner, "acme")).toEqual({ ok: false, reason: "confirm" });
    expect(await deleteOrg(db, org.id, owner, "Acme")).toEqual({ ok: true });
    expect((await db.select().from(schema.organization)).map((o) => o.slug)).toEqual(["other"]);
    expect(await db.select().from(schema.run)).toHaveLength(1);
    expect(await db.select().from(schema.flow)).toEqual([]);
    expect(await db.select().from(schema.member)).toHaveLength(2);
    expect((await db.select().from(schema.auditEntry).where(sql`action = 'org.delete'`)).map((e) => e.orgId)).toEqual([null]);
  });
});

describe("the allowlist migration", () => {
  it("turns allowed emails that never signed in into Invitations to Agility", async () => {
    const at = await createTestDatabaseAt("0024_organizations_contract");
    try {
      await at.db.execute(sql`insert into organization (name, slug) values ('Agility', 'agility')`);
      await at.db.execute(sql`insert into member (email) values ('ann@example.com')`);
      await at.db.execute(sql`insert into allowlist_entry (email, added_by_email) values ('ann@example.com', 'op@x'), ('new@example.com', 'op@x')`);
      await at.migrateRest();
      expect((await invitationsFor(at.db, "new@example.com")).map((i) => [i.org.slug, i.role, i.invitedByEmail])).toEqual([["agility", "member", "op@x"]]);
      expect(await invitationsFor(at.db, "ann@example.com")).toEqual([]);
    } finally {
      await at.drop();
    }
  });
});

describe("the one-Owner migration", () => {
  it("keeps the Owner who joined first, makes the others Admins and turns Owner Invitations into Admin ones", async () => {
    const at = await createTestDatabaseAt("0025_allowlist_to_invitations");
    try {
      const [org] = (await at.db.execute(sql`insert into organization (name, slug) values ('Agility', 'agility') returning id`)).rows as { id: string }[];
      const ids: string[] = [];
      for (const email of ["first@example.com", "second@example.com", "third@example.com"]) {
        const [m] = (await at.db.execute(sql`insert into member (email) values (${email}) returning id`)).rows as { id: string }[];
        ids.push(m!.id);
      }
      await at.db.execute(sql`insert into membership (org_id, member_id, role, created_at) values
        (${org!.id}, ${ids[0]}, 'owner', '2026-01-01'), (${org!.id}, ${ids[1]}, 'owner', '2026-02-01'), (${org!.id}, ${ids[2]}, 'member', '2026-03-01')`);
      await at.db.execute(sql`insert into org_invite (org_id, email, role, token_hash, invited_by_email) values (${org!.id}, 'new@example.com', 'owner', 'h', 'first@example.com')`);
      await at.migrateRest();
      expect((await listOrgMembers(at.db, org!.id)).map((m) => [m.email, m.role])).toEqual([
        ["first@example.com", "owner"],
        ["second@example.com", "admin"],
        ["third@example.com", "member"],
      ]);
      expect((await invitationsFor(at.db, "new@example.com")).map((i) => i.role)).toEqual(["admin"]);
    } finally {
      await at.drop();
    }
  });
});
