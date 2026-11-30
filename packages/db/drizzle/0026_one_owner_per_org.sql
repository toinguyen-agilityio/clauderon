-- An Organization has exactly one Owner. Where several are Owners, the one who joined first
-- stays Owner and the others become Admins; waiting Invitations as Owner become Admin ones.
UPDATE "membership" m SET "role" = 'admin'
WHERE m."role" = 'owner'
  AND EXISTS (
    SELECT 1 FROM "membership" o
    WHERE o."org_id" = m."org_id" AND o."role" = 'owner'
      AND (o."created_at", o."member_id") < (m."created_at", m."member_id")
  );--> statement-breakpoint
UPDATE "org_invite" SET "role" = 'admin' WHERE "role" = 'owner';--> statement-breakpoint
CREATE UNIQUE INDEX "membership_one_owner_idx" ON "membership" USING btree ("org_id") WHERE "membership"."role" = 'owner';
