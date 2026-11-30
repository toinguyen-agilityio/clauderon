-- ADR 0013: everything that exists moves into the Organization named Agility.
-- A fresh database (no Members, no Projects) gets no Organization; the first
-- sign-in creates one. Operators live in OPERATOR_EMAILS, which SQL cannot
-- read: they join as Owners at their next request (joinLegacyOrg).
INSERT INTO "organization" ("name", "slug")
SELECT 'Agility', 'agility'
WHERE EXISTS (SELECT 1 FROM "member") OR EXISTS (SELECT 1 FROM "project");
--> statement-breakpoint
-- Only allowlisted Members: someone removed from the allowlist gets no access back.
INSERT INTO "membership" ("org_id", "member_id", "role")
SELECT o."id", m."id", 'member'
FROM "organization" o
JOIN "member" m ON m."email" IN (SELECT "email" FROM "allowlist_entry")
WHERE o."slug" = 'agility';
--> statement-breakpoint
UPDATE "project" SET "org_id" = (SELECT "id" FROM "organization" WHERE "slug" = 'agility');
--> statement-breakpoint
UPDATE "batch" SET "org_id" = (SELECT "id" FROM "organization" WHERE "slug" = 'agility');
--> statement-breakpoint
UPDATE "run" SET "org_id" = (SELECT "id" FROM "organization" WHERE "slug" = 'agility');
--> statement-breakpoint
-- Machine and allowlist entries stay app-level: Machines are their Member's, not an Organization's.
UPDATE "audit_entry" SET "org_id" = (SELECT "id" FROM "organization" WHERE "slug" = 'agility')
WHERE "subject_type" NOT IN ('machine', 'allowlist_entry');
--> statement-breakpoint
UPDATE "flow" SET "org_id" = (SELECT "id" FROM "organization" WHERE "slug" = 'agility') WHERE NOT "is_sample";
--> statement-breakpoint
UPDATE "node" SET "org_id" = (SELECT "id" FROM "organization" WHERE "slug" = 'agility') WHERE NOT "is_sample";
--> statement-breakpoint
UPDATE "github_access" SET "org_id" = (SELECT "id" FROM "organization" WHERE "slug" = 'agility');
--> statement-breakpoint
DELETE FROM "github_access" WHERE "org_id" IS NULL;
