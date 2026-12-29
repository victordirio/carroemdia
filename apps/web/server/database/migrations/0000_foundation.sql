CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email_normalized" text NOT NULL,
  "status" text NOT NULL DEFAULT 'ACTIVE',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "users_status_check" CHECK ("status" IN ('ACTIVE', 'SUSPENDED', 'DELETED'))
);
CREATE UNIQUE INDEX "users_email_normalized_uidx" ON "users" ("email_normalized");

CREATE TABLE "workshops" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "legal_name" text NOT NULL,
  "commercial_name" text,
  "country_code" text NOT NULL,
  "status" text NOT NULL DEFAULT 'ACTIVE',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "workshops_country_code_check" CHECK ("country_code" ~ '^[A-Z]{2}$'),
  CONSTRAINT "workshops_status_check" CHECK ("status" IN ('ACTIVE', 'SUSPENDED', 'ARCHIVED'))
);

CREATE TABLE "workshop_memberships" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workshop_id" uuid NOT NULL REFERENCES "workshops"("id"),
  "user_id" uuid NOT NULL REFERENCES "users"("id"),
  "status" text NOT NULL DEFAULT 'ACTIVE',
  "invited_at" timestamptz,
  "activated_at" timestamptz,
  "revoked_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "workshop_memberships_workshop_user_uidx" UNIQUE ("workshop_id", "user_id"),
  CONSTRAINT "workshop_memberships_status_check" CHECK ("status" IN ('ACTIVE', 'SUSPENDED', 'REVOKED'))
);
