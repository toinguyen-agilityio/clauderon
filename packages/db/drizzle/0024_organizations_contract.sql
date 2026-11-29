ALTER TABLE "batch" ALTER COLUMN "org_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "project" ALTER COLUMN "org_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "run" ALTER COLUMN "org_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "member" ADD COLUMN "last_org_id" uuid;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_last_org_id_organization_id_fk" FOREIGN KEY ("last_org_id") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;