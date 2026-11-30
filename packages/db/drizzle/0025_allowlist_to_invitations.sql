-- ADR 0013, open sign-in: the allowlist no longer decides who gets in. An allowed email that
-- never signed in becomes an Invitation to Agility as a Member, which they accept from the
-- Welcome page after signing in (its link is unknown: only a random token's hash is stored).
INSERT INTO "org_invite" ("org_id", "email", "role", "token_hash", "invited_by_email")
SELECT o."id", a."email", 'member', encode(sha256(convert_to(gen_random_uuid()::text || a."email", 'UTF8')), 'hex'), a."added_by_email"
FROM "allowlist_entry" a
JOIN "organization" o ON o."slug" = 'agility'
WHERE NOT EXISTS (SELECT 1 FROM "member" m WHERE m."email" = a."email")
ON CONFLICT DO NOTHING;
