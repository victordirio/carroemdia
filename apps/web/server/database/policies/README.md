# PostgreSQL policies

The policies applied by migrations are intentionally narrow:

- `users`: runtime access is limited to the identity represented by `app.user_id`.
- `workshops`: access requires `app.tenant_id`.
- `workshop_memberships`: a principal may read memberships for itself, and tenant operations require `app.tenant_id`.

Policy SQL is the migration source of truth. Keep these policies out of application string concatenation.
