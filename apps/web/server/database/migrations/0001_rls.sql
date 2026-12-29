ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users" FORCE ROW LEVEL SECURITY;
ALTER TABLE "workshops" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workshops" FORCE ROW LEVEL SECURITY;
ALTER TABLE "workshop_memberships" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workshop_memberships" FORCE ROW LEVEL SECURITY;

CREATE POLICY "users_self_select" ON "users"
  FOR SELECT TO carroemdia_runtime
  USING (id = NULLIF(current_setting('app.user_id', true), '')::uuid);

CREATE POLICY "workshops_tenant_all" ON "workshops"
  FOR ALL TO carroemdia_runtime
  USING (id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY "memberships_own_user_select" ON "workshop_memberships"
  FOR SELECT TO carroemdia_runtime
  USING (user_id = NULLIF(current_setting('app.user_id', true), '')::uuid);

CREATE POLICY "memberships_tenant_all" ON "workshop_memberships"
  FOR ALL TO carroemdia_runtime
  USING (workshop_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (workshop_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

GRANT USAGE ON SCHEMA public TO carroemdia_runtime;
GRANT SELECT ON "users" TO carroemdia_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON "workshops" TO carroemdia_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON "workshop_memberships" TO carroemdia_runtime;
REVOKE TRUNCATE ON "users", "workshops", "workshop_memberships" FROM carroemdia_runtime;
