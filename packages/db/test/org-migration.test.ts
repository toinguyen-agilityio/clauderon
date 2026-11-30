import { afterEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { schema, type Db } from "../src/index";
import { createTestDatabaseAt, type TestDatabase } from "../src/test-database";

// ADR 0013: migrations 0020–0022 move a one-team database into the Organization named Agility.

let test: TestDatabase | undefined;
afterEach(async () => {
  await test?.drop();
  test = undefined;
});

/** Rows as they were under the old schema (before 0020), written with plain SQL. */
async function oldRows(db: Db) {
  const ids = async (q: ReturnType<typeof sql>) => ((await db.execute(q)).rows[0] as { id: string }).id;
  const ann = await ids(sql`insert into member (email) values ('ann@example.com') returning id`);
  await ids(sql`insert into member (email) values ('op@example.com') returning id`);
  await ids(sql`insert into member (email) values ('dee@example.com') returning id`);
  await db.execute(sql`insert into allowlist_entry (email, added_by_email) values ('ann@example.com', 'op@example.com')`);
  const project = await ids(sql`insert into project (owner, repo, base_branch, enabled_by_email) values ('acme', 'web', 'main', 'op@example.com') returning id`);
  const ticket = await ids(
    sql`insert into ticket (project_id, number, title, issue_state, url, synced_at) values (${project}, 1, 'One', 'open', 'https://github.com/acme/web/issues/1', now()) returning id`,
  );
  await db.execute(sql`insert into node (name, kind, is_sample, updated_by_email) values ('Sample', 'agent', true, 'seed'), ('Mine', 'agent', false, 'ann@example.com')`);
  await db.execute(sql`insert into flow (name, is_sample, updated_by_email) values ('Sample', true, 'seed')`);
  const mine = await ids(sql`insert into flow (name, is_sample, updated_by_email) values ('Mine', false, 'ann@example.com') returning id`);
  // A version of a live Flow and one of a Flow deleted since (history has no foreign key).
  await db.execute(
    sql`insert into flow_version (flow_id, seq, kind, actor_email, flow_name, snapshot) values (${mine}, 1, 'create', 'ann@example.com', 'Mine', '{}'), (gen_random_uuid(), 1, 'create', 'ann@example.com', 'Gone', '{}')`,
  );
  const batch = await ids(sql`insert into batch (starter_member_id) values (${ann}) returning id`);
  await db.execute(sql`insert into run (batch_id, ticket_id, flow_snapshot, starter_member_id) values (${batch}, ${ticket}, '{}', ${ann})`);
  await db.execute(
    sql`insert into audit_entry (actor_email, action, subject_type, subject_id) values ('ann@example.com', 'run.cancel', 'run', 'x'), ('op@example.com', 'machine.remove', 'machine', 'm')`,
  );
  await db.execute(sql`insert into github_access (token_sealed, token_last4, login, set_by_email) values ('sealed', 'abcd', 'bot', 'op@example.com')`);
  return { ann };
}

describe("organizations migrations", () => {
  it("moves a one-team database into Agility", async () => {
    const at = await createTestDatabaseAt("0019_node_model_turn_limit");
    test = at;
    const { db } = at;
    const { ann } = await oldRows(db);
    await at.migrateRest();

    const orgs = await db.select().from(schema.organization);
    expect(orgs).toMatchObject([{ name: "Agility", slug: "agility" }]);
    const org = orgs[0]!.id;
    // Operators join at their next request (joinLegacyOrg); Dee was removed from the allowlist.
    expect(await db.select({ memberId: schema.membership.memberId, role: schema.membership.role }).from(schema.membership)).toEqual([{ memberId: ann, role: "member" }]);
    for (const t of [schema.project, schema.batch, schema.run]) {
      expect((await db.select({ o: t.orgId }).from(t)).map((r) => r.o)).toEqual([org]);
    }
    expect((await db.select().from(schema.auditEntry)).map((a) => [a.subjectType, a.orgId]).sort()).toEqual([
      ["machine", null],
      ["run", org],
    ]);
    expect((await db.select().from(schema.flow)).map((f) => [f.isSample, f.orgId]).sort()).toEqual([
      [false, org],
      [true, null],
    ]);
    expect((await db.select().from(schema.node)).map((n) => [n.isSample, n.orgId]).sort()).toEqual([
      [false, org],
      [true, null],
    ]);
    expect(await db.select({ o: schema.githubAccess.orgId, last4: schema.githubAccess.tokenLast4 }).from(schema.githubAccess)).toEqual([{ o: org, last4: "abcd" }]);
    expect((await db.select({ o: schema.flowVersion.orgId }).from(schema.flowVersion)).map((v) => v.o)).toEqual([org, org]);
  });

  it("creates no Organization on an empty database", async () => {
    const at = await createTestDatabaseAt("0019_node_model_turn_limit");
    test = at;
    await at.migrateRest();
    expect(await at.db.select().from(schema.organization)).toEqual([]);
  });

  it("refuses a non-sample Flow without an Organization once migrated", async () => {
    const at = await createTestDatabaseAt(null);
    test = at;
    await expect(at.db.execute(sql`insert into flow (name, is_sample, updated_by_email) values ('Orphan', false, 'x')`)).rejects.toMatchObject({ cause: { constraint: "flow_sample_has_no_org" } });
  });
});
