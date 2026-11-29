-- ADR 0013: one GitHub token per Organization; a repository unique within an Organization;
-- a sample Flow or Node belongs to no Organization and every other one belongs to one.
ALTER TABLE "github_access" DROP CONSTRAINT "github_access_singleton";--> statement-breakpoint
ALTER TABLE "github_access" DROP CONSTRAINT "github_access_pkey";--> statement-breakpoint
ALTER TABLE "github_access" DROP COLUMN "singleton";--> statement-breakpoint
ALTER TABLE "github_access" ALTER COLUMN "org_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "github_access" ADD PRIMARY KEY ("org_id");--> statement-breakpoint
CREATE UNIQUE INDEX "project_org_owner_repo_idx" ON "project" USING btree ("org_id","owner","repo");--> statement-breakpoint
DROP INDEX "project_owner_repo_idx";--> statement-breakpoint
ALTER TABLE "flow" ADD CONSTRAINT "flow_sample_has_no_org" CHECK ("flow"."is_sample" = ("flow"."org_id" is null));--> statement-breakpoint
ALTER TABLE "node" ADD CONSTRAINT "node_sample_has_no_org" CHECK ("node"."is_sample" = ("node"."org_id" is null));
