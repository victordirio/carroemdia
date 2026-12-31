DROP POLICY "workshops_tenant_all" ON "workshops";
DROP POLICY "memberships_tenant_all" ON "workshop_memberships";

CREATE POLICY "workshops_tenant_select" ON "workshops"
  FOR SELECT TO carroemdia_runtime
  USING (id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

REVOKE INSERT, UPDATE, DELETE ON "workshops" FROM carroemdia_runtime;
REVOKE INSERT, UPDATE, DELETE ON "workshop_memberships" FROM carroemdia_runtime;
REVOKE ALL PRIVILEGES ON "users" FROM carroemdia_runtime;
GRANT SELECT ON "users" TO carroemdia_runtime;
GRANT SELECT ON "workshops" TO carroemdia_runtime;
GRANT SELECT ON "workshop_memberships" TO carroemdia_runtime;
REVOKE TRUNCATE ON "users", "workshops", "workshop_memberships" FROM carroemdia_runtime;
