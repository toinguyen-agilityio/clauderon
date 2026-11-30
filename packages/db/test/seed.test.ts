import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { validateFlow } from "@clauderon/core";
import { eq } from "drizzle-orm";
import { loadFlow, loadLibrary, schema, seedSamples, type Db } from "../src/index";
import { createTestDatabase, type TestDatabase } from "../src/test-database";

let test: TestDatabase;
let db: Db;

beforeAll(async () => {
  test = await createTestDatabase();
  db = test.db;
});
afterAll(() => test.drop());

describe("seedSamples", () => {
  it("inserts the thirteen sample Nodes and two sample Flows, flagged as samples", async () => {
    await seedSamples(db);
    const nodes = await db.select().from(schema.node);
    const flows = await db.select().from(schema.flow).orderBy(schema.flow.name);
    expect(nodes).toHaveLength(13);
    expect(flows.map((f) => f.name)).toEqual(["Basic ticket delivery", "Plan and deliver"]);
    expect([...nodes, ...flows].every((row) => row.isSample && row.orgId === null)).toBe(true);
  });

  it("T0-1: both seeded sample Flows pass validateFlow with no problems", async () => {
    await seedSamples(db);
    const org = (await db.insert(schema.organization).values({ slug: "acme", name: "Acme" }).onConflictDoNothing().returning())[0]?.id ?? (await db.select().from(schema.organization))[0]!.id;
    const library = await loadLibrary(db, org);
    for (const f of await db.select().from(schema.flow)) {
      expect(validateFlow(await loadFlow(db, f.id), library)).toEqual([]);
    }
  });

  it("is idempotent: seeding again adds nothing", async () => {
    await seedSamples(db);
    await seedSamples(db);
    expect(await db.select().from(schema.node)).toHaveLength(13);
    expect(await db.select().from(schema.flow)).toHaveLength(2);
    expect(await db.select().from(schema.flowNode)).toHaveLength(12);
    expect(await db.select().from(schema.flowEdge)).toHaveLength(15);
  });

  // Samples are read-only in the app since ADR 0013; edits made before it (written here directly) are kept.
  it("FLW-8: seeding again keeps earlier edits to samples and brings back a deleted sample", async () => {
    await seedSamples(db);
    const [draft] = await db.select().from(schema.node).where(eq(schema.node.slug, "draft-a-plan"));
    await db.update(schema.node).set({ name: "Draft a plan v2", instructions: "Mine", updatedByEmail: "ann@example.com" }).where(eq(schema.node.id, draft!.id));
    const [basic, plan] = await db.select().from(schema.flow).orderBy(schema.flow.name);
    await db.update(schema.flow).set({ name: "Renamed" }).where(eq(schema.flow.id, plan!.id));
    await db.delete(schema.flow).where(eq(schema.flow.id, basic!.id));

    await seedSamples(db);
    const [kept] = await db.select().from(schema.node).where(eq(schema.node.slug, "draft-a-plan"));
    expect(kept).toMatchObject({ name: "Draft a plan v2", instructions: "Mine", updatedByEmail: "ann@example.com" });
    expect((await db.select().from(schema.flow)).map((f) => f.name).sort()).toEqual(["Basic ticket delivery", "Renamed"]);
    expect(await db.select().from(schema.flowNode)).toHaveLength(12);

    // A deleted, unused sample Node comes back too.
    await db.delete(schema.flowNode).where(eq(schema.flowNode.nodeId, kept!.id));
    await db.delete(schema.node).where(eq(schema.node.id, kept!.id));
    await seedSamples(db);
    expect(await db.select().from(schema.node).where(eq(schema.node.slug, "draft-a-plan"))).toHaveLength(1);
  });
});
