# Validação real da fundação de persistência

## Classificação

**VALIDAÇÃO PARCIAL**

PostgreSQL 17.12 real, migrations, roles, RLS, isolamento, transacções, rollback e pool reuse foram validados com evidências reais. A validação não pode ser aprovada porque a ligação Nitro runtime credentials não foi verificada nesta sessão e lint/typecheck/test/build não foram executados nesta sessão.

## Ambiente

- PostgreSQL 17.12
- Endpoint: 127.0.0.1:55432
- Serviço: carroemdia-postgresql-17-dev
- Node isolado: 24.15.0
- pnpm: 12.30.1
- Drizzle ORM: 0.45.4
- Drizzle Kit: 0.31.11
- Driver pg: 8.23.1

## Bases

- carroemdia_test: migrations aplicadas, fixtures sintéticas, testes reais.
- carroemdia_dev: migrations aplicadas, sem testes destrutivos.
- Cluster padrão 5432 preservado.

## Roles

carroemdia_runtime:

- LOGIN
- NOSUPERUSER
- NOBYPASSRLS
- NOCREATEDB
- NOCREATEROLE
- NOREPLICATION
- NOINHERIT
- Sem membership privilegiada.
- SELECT apenas nas três tabelas core.
- Sem CREATE no schema public.
- Sem DDL/TRUNCATE.
- Não pode SET ROLE para migrator.

carroemdia_migrator:

- LOGIN
- NOSUPERUSER
- NOBYPASSRLS
- NOCREATEDB
- NOCREATEROLE
- NOREPLICATION
- NOINHERIT
- CREATE/USAGE no schema public.
- Privilégios DDL/tabela necessários.
- Aplicou migrations em test/dev.

## Migrations

- 0000_foundation.sql: aplicado.
- 0001_rls.sql: aplicado.
- 0002_runtime_minimum_privileges.sql: aplicado.
- Histórico Drizzle test: 3 entradas.
- Reexecutar db:migrate em test: sucesso, sem novas entradas.
- Dev: migrations aplicadas.

## Schema

Tabelas reais:

- users
- workshops
- workshop_memberships

Constraints:

- UUID primary keys.
- Unique email normalized.
- Unique workshop/user membership.
- FKs membership→workshop/user.
- CHECK status/country.
- timestamptz.

Indexes:

- users_email_normalized_uidx
- primary keys
- membership unique.

## RLS

Todas as três tabelas:

- relrowsecurity=true
- relforcerowsecurity=true

Policies finais:

- users_self_select: SELECT por app.user_id
- workshops_tenant_select: SELECT por app.tenant_id
- memberships_own_user_select: SELECT por app.user_id

Policies antigas FOR ALL removidas pela 0002.

## Testes reais

### Identidade

- User A consulta a própria identidade.
- User A não consulta User B.
- Contexto ausente nega SELECT.

### Membership

- User A consulta memberships próprias.
- Membership B não é visível para User A.
- ACTIVE permite tenant transaction.
- SUSPENDED/REVOKED negam tenant transaction.
- SELECT normal não depende de UPDATE/FOR UPDATE.

### Isolamento

- Tenant A consulta Workshop A.
- Tenant A não consulta Workshop B por direct UUID.
- Cross-tenant direct insert em transaction_probe negado por RLS.
- Tenant A não pode entrar em Workshop B.

### Escritas

- Runtime INSERT workshop: permission denied.
- Runtime INSERT membership: denied.
- Runtime UPDATE/DELETE: denied.
- Runtime DDL CREATE TABLE: permission denied.
- Runtime TRUNCATE users: permission denied.
- Runtime SET ROLE migrator: permission denied.
- Runtime CREATE POLICY: owner denied.

### Transacções

- Commit: marker persisted.
- Rollback: controlled error, marker absent.
- Cross-tenant auth: Active workshop membership not found.
- Missing context: tenant_id empty.
- withTenantTransaction result.rows fix validated.

### Pool

- 3 transacções sequenciais: user/tenant correctos.
- 20 transacções concorrentes: user/tenant correctos.
- PIDs mostraram múltiplas conexões e reuse.
- Nenhuma fuga de contexto.
- Commit marker persisted.
- Rollback marker absent.
- Concurrent rows: 40 across two runs.

## Limitações residuais

- Autenticação completa não implementada.
- GUC não protege contra SQL arbitrário pelo próprio runtime role.
- Revogação concorrente após validação inicial não cancela automaticamente transacções já autorizadas.
- Revogação estritamente imediata exige mecanismo adicional aprovado.
- Deploy Vercel real não executado.
- Nitro runtime credentials não verificadas nesta sessão.
- Lint/typecheck/test/build não executados nesta sessão.

## Validação geral

- Frozen install: passed.
- Drizzle check: passed.
- Node 24 isolated: proved.
- Lint/typecheck/test/build previously passed em sessões anteriores.
- Prompt 10.4 PostgreSQL real tests passed.
- Nitro runtime credentials: NOT VERIFIED.

## Próximo passo

Prompt 10.5: auditoria final, documentação oficial, evidências sanitizadas e aprovação formal.
