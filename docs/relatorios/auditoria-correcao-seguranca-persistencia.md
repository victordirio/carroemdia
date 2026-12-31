# Auditoria e correcção da segurança da persistência

## Estado

Auditoria realizada sobre o commit publicado `1f12643`. Não foram feitos commits ou pushes.

## Problemas encontrados

- `0001_rls.sql` tinha `workshops_tenant_all` e `memberships_tenant_all` com `FOR ALL`.
- O runtime recebia INSERT/UPDATE/DELETE sobre workshops e memberships.
- `withTenantTransaction` usava `FOR UPDATE`, exigindo privilégio UPDATE e política UPDATE para a validação inicial.
- A política `memberships_tenant_all` permitia operações administrativas genéricas por contexto tenant.
- A política `workshops_tenant_all` permitia operações administrativas genéricas por contexto tenant.
- O bootstrap não reforçava propriedades de roles existentes.

## Correcções

### Migration 0002

Foi criada `0002_runtime_minimum_privileges.sql`, preservando `0001_rls.sql` porque foi publicada e não é possível provar que nunca foi aplicada num ambiente partilhado.

A migration:

- Remove `workshops_tenant_all`.
- Cria `workshops_tenant_select` apenas para SELECT.
- Remove `memberships_tenant_all`.
- Mantém `memberships_own_user_select` para memberships próprias.
- Revoga INSERT/UPDATE/DELETE de workshops e memberships.
- Revoga todos os privilégios antigos sobre users e concede apenas SELECT.
- Concede apenas SELECT sobre workshops e memberships.
- Revoga TRUNCATE sobre as três tabelas.

Não existem políticas INSERT/UPDATE/DELETE para estas tabelas. A ausência de policy nega essas operações ao runtime.

### withTenantTransaction

`FOR UPDATE` foi removido. A membership é consultada por SELECT normal por `workshop_id`, `user_id`, `status = 'ACTIVE'` e `revoked_at IS NULL`. Só depois é definido `app.tenant_id`.

Esta alteração evita depender de privilégio UPDATE e de política UPDATE para validar a membership.

### Bootstrap

O bootstrap agora aplica propriedades mínimas a roles existentes:

- runtime: LOGIN, NOINHERIT, NOSUPERUSER, NOCREATEDB, NOCREATEROLE, NOREPLICATION, NOBYPASSRLS.
- migrator: LOGIN, NOINHERIT, NOSUPERUSER, NOCREATEDB, NOCREATEROLE, NOREPLICATION, NOBYPASSRLS.

Memberships herdadas em roles privilegiados continuam a exigir auditoria PostgreSQL real.

## Concorrência e revogação

Uma revogação antes de uma nova transacção impede a validação da membership. Uma revogação após a validação inicial não cancela automaticamente uma transacção já autorizada. A estratégia actual não oferece revogação estritamente imediata para transacções já iniciadas.

Uma semântica estritamente imediata exigiria mecanismo adicional aprovado, como revalidação antes de operações sensíveis ou lock/serviço privilegiado cuidadosamente analisado. Não foi criado SECURITY DEFINER.

## Validação

- `pnpm db:check`: passado.
- Typecheck: passou antes destas alterações.
- Lint/testes/build: passaram antes destas alterações.
- PostgreSQL 17 real: indisponível.
- Aplicação da migration 0002: bloqueada.
- Testes RLS reais: bloqueados.
- Privilégios efectivos reais: bloqueados.
- Roles reais: bloqueados.

Não foi possível declarar isolamento provado. A migration 0002 está preparada, mas permanece por aplicar numa instância PostgreSQL real.
