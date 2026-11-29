ALTER TABLE "flow_version" ADD COLUMN "org_id" uuid;--> statement-breakpoint
ALTER TABLE "flow_version" ADD CONSTRAINT "flow_version_org_id_organization_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "flow_version_org_idx" ON "flow_version" USING btree ("org_id");--> statement-breakpoint
-- ADR 0013: a version belongs to its Flow's Organization. A deleted Flow's history goes to Agility,
-- the only Organization so far (a deleted sample's too: harmless, it can only be cloned from there).
UPDATE "flow_version" v SET "org_id" = f."org_id" FROM "flow" f WHERE f."id" = v."flow_id";
--> statement-breakpoint
UPDATE "flow_version" SET "org_id" = (SELECT "id" FROM "organization" WHERE "slug" = 'agility')
WHERE "org_id" IS NULL AND "flow_id" NOT IN (SELECT "id" FROM "flow");
