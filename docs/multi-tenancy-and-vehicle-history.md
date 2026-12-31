# Multi-tenancy e histórico universal do veículo

**Estado:** proposta para aprovação; sem implementação de schema ou policies. A definição canónica das entidades está em [data-model-v1.2.md](./data-model-v1.2.md); a matriz de acesso está em [access-control-model.md](./access-control-model.md).

## Fronteiras de dados

Recomendação: schema PostgreSQL partilhado com discriminação explícita por tenant, FK compostas e RLS como defesa adicional.

| Classe | Exemplos | Fronteira |
|---|---|---|
| Tenant-owned | `Customer`, contactos, `WorkshopMembership`, `Role`, `WorkshopMembershipRole`, `WorkOrder`, parties, estimate/approval, work scopes, execução/alocações, branch/staff e documentos internos | `workshop_id` em cada row; FKs compostas conservam o mesmo tenant. Role templates e permissions são catálogo global, mas atribuições usam instâncias de Role da oficina. |
| Plataforma global | `Vehicle`, identifier/specification claims e decisions, ownership ledger/revisions, grants | Não pertence a oficina. Acesso depende de actor/scope/policy, não de possuir UUID. |
| Histórico global | `VehicleMaintenanceEvent`, snapshot items, corrections/decisions, odometer facts, auditoria | Associado a Vehicle e preserva workshop/order/author de origem. Oficinas só propõem correcções via fluxo auditável. |
| Projecções | identifier/specification corrente, ownership revision + composição completa, autorização corrente de work scope, estado actual de order/correction e histórico público | Actualizáveis/reconstruíveis; readers só vêem revisão completa apontada pelo cursor. Não são evidência histórica primária. |
| Documentos/media | metadata, versões, links e storage object | Acesso é intersecção entre classificação do documento e autorização do recurso/actor. |

```mermaid
flowchart LR
  U[User] --> M[Membership activa + permission]
  M --> W[Workshop / tenant]
  W --> WO[WorkOrder e dados operacionais tenant-owned]
  V[Vehicle global] --> WO
  WO -->|transacção + unique source order| E[VehicleMaintenanceEvent imutável]
  W -->|origem/autoria preservadas| E
  E --> CP[Correction proposal + decisions append-only]
  CP --> EP[Projecção efectiva de apresentação]
  O[VehicleOwner] -->|eventos imutáveis| OP[Ownership actual projection]
  O --> G[Grant + scopes normalizados]
  G --> M
  QR[Digest QR válido] --> PUB[Projection pública allow-listed se aprovada]
  PUB --> V
```

## Integridade tenant e autorização

1. NestJS autentica actor, resolve membership activa, roles atribuídas por `WorkshopMembershipRole`, permission e contexto de oficina a partir de identidade confiável. Todas as roles são instâncias tenant-scoped; o catálogo global não é atribuível directamente.
2. `workshop_id` enviado pelo cliente é apenas selector de contexto; nunca prova acesso.
3. Toda a consulta/mutation interna filtra tenant na aplicação e passa por repos transaccionais tenant-scoped.
4. FKs incluem tenant: um Estimate de A não pode referenciar order de B mesmo se service tiver bug. WorkOrder expõe chave composta com Vehicle para publicação verificar tenant/order/vehicle em conjunto.
5. IDs opacos não mitigam IDOR por si só. Cada object read/write verifica tenant e permission; grants de oficina não dispensam essa validação individual. Falhas podem retornar 404 para reduzir enumeração conforme política.
6. Dados globais do veículo não se tornam públicos pelo facto de não terem `workshop_id`. Grant/owner/QR policy determina acesso; histórico privado usa repository/query dedicada e DTO allow-listed.

## Policies PostgreSQL RLS

### Tabelas tenant-owned

Aplicar `ENABLE ROW LEVEL SECURITY` e `FORCE ROW LEVEL SECURITY` após schema/migrations. Policies `USING` e `WITH CHECK` comparam `workshop_id` ao setting local da transacção:

```sql
NULLIF(current_setting('app.tenant_id', true), '')::uuid
```

Contexto ausente fica `NULL` e policy não permite rows; tenant inválido deve falhar, não cair para contexto default. Todas as tabelas tenant-owned e tabelas de junção precisam de coverage; não é suficiente habilitar RLS apenas em `WorkOrder`.

### Tabelas globais

Não aplicar policy “tenant_id = current tenant” a Vehicle/history, porque são globais e recebem contribuições de várias oficinas. Definir caminhos controlados:

- Owner/grant privado: contexto transaccional inclui `app.user_id` e resolução de grant/ownership; policy/repository limita linhas e colunas necessárias.
- Contribuição de oficina: `app.tenant_id` e membership/permission; inserção de event ocorre apenas pelo use case de publicação com order elegível da mesma oficina.
- QR público: nunca permitir `SELECT` irrestrito às tabelas de Vehicle/Event/Document ao role anónimo. Resolver digest e consultar projection pública allow-listed por endpoint/service dedicado. Se for necessária função/view SQL com privilégios elevados, dar-lhe grants mínimos, `search_path` fixo, inputs validados e teste de bypass; não expor função genérica.
- `VehicleOwnershipHistory`, grants, corrections e audit têm policies próprias; dados privados/actor não são legíveis por oficina apenas por conhecer Vehicle.

RLS não substitui DTO field filtering: policies PostgreSQL são essencialmente row-level; colunas sensíveis requerem views/permissions e API allow-list.

## Roles de base de dados

- **Migration owner/role:** cria schema, policies, triggers e grants; credencial disponível apenas no job de deploy/migration. Não usada pela API.
- **Runtime role:** `NOSUPERUSER`, sem `BYPASSRLS`, não owner de tabelas, sem DDL, sem ability de alterar policies/functions/grants. Apenas permissões DML necessárias.
- **Public/anonymous path:** idealmente sem login PostgreSQL público. API resolve token com runtime path extremamente restrito; se houver role/view/function dedicada, conceder apenas execução/leitura da projection mínima.
- **Worker role:** separado se tarefas outbox/PDF precisarem de permissões distintas; escopo mínimo e auditado.
- Nunca partilhar secrets de migration com runtime ou utilizadores.

`FORCE ROW LEVEL SECURITY` não restringe superuser nem roles com `BYPASSRLS`; proprietário de tabela também requer atenção. A aplicação não deve possuir tabelas.

## Contexto transaccional, pool e limite crítico

Cada operação tenant-scoped abre transacção e executa, na mesma conexão física:

```sql
SELECT set_config('app.tenant_id', $1, true);
SELECT set_config('app.user_id', $2, true);
```

O terceiro argumento `true` torna o setting local à transacção; rollback/commit limpa-o. Os repositórios recebem o transaction handle, não obtêm conexão independente. Nunca usar setting de sessão que sobreviva ao retorno ao pool. Em PgBouncer transaction pooling, a unidade de trabalho inteira precisa ficar dentro de uma única transacção e não depender de state de sessão.

**Limite de segurança essencial:** `app.tenant_id`/`app.user_id` são custom settings definidos pelo próprio role de runtime. Se um atacante conseguir execução arbitrária de SQL com esse mesmo role, poderá chamar `set_config` com outro tenant e atravessar a policy RLS. Portanto, contexto configurado pela aplicação **não é protecção contra SQL arbitrário pelo mesmo role**; RLS detecta sobretudo query sem filtro, erro de repositório e algumas classes de bug, não comprometimento do runtime DB principal.

### Fundação actual: membership antes do tenant

O fluxo actual de tenant abre uma transacção, define `app.user_id` localmente, lê a membership correspondente ao utilizador e ao workshop seleccionado, confirma `status = 'ACTIVE'` e `revoked_at IS NULL`, e só então define `app.tenant_id`. A leitura da membership usa SELECT normal, sem `FOR UPDATE`.

Esta escolha evita exigir UPDATE ao runtime apenas para executar `FOR UPDATE`. A revogação concorrente após a validação não cancela automaticamente uma transacção já autorizada; uma nova transacção vê a membership revogada e falha. Revogação estritamente imediata para operações já iniciadas exigiria um mecanismo adicional aprovado, como revalidação/lock ou função privilegiada cuidadosamente analisada.

Medidas complementares:

- SQL parametrizado e proibição de concatenar input em SQL; validar allow-list para identificadores/ordenadores que não aceitam bind parameters.
- Minimizar superfícies de SQL bruto; revisão de queries e testes de injection; usar APIs ORM parametrizadas.
- Runtime role mínimo, sem DDL/owner/BYPASSRLS, separar secrets e limitar acesso à rede/DB.
- Context manager único para membership authorization + transaction-local settings + repositories; negar consulta sem contexto.
- Views/funções narrowly-scoped com grants mínimos apenas se evitarem concessão de leitura directa de global tables; rever SECURITY DEFINER cuidadosamente.
- Monitorizar access-denied e queries sensíveis, sem logar token ou PII.
- Para ameaça que exija isolamento mesmo após arbitrary SQL, avaliar credentials/roles por tenant, schema/database por tenant ou serviço isolado; aumenta custo operacional e não é resolvido por custom GUC.

## Imutabilidade, concorrência e publicação

- Eventos de ownership, decisões, maintenance events/items, decisions de correction, auditoria, approval evidence e document versions são append-only para runtime roles.
- Identifier/specification/current order/correction são projections com origem e watermark explícitos. Ownership usa `OwnershipProjectionRevision` imutável com composição completa e `OwnershipProjectionCurrent`; header, conjunto de titulares e troca do ponteiro são validados/commitados atomicamente. Readers nunca vêem staging parcial.
- Fecho/publicação: lock/CAS da order e de cada autorização de work scope; validar autoridade do contacto, quantities aprovadas, reservas/execução e inspecção; inserir snapshot/event/audit/outbox/job na mesma transacção. Unique (`origin_workshop_id`,`source_work_order_id`) torna retry idempotente; conteúdo divergente exige correction.
- Ownership mutações serializam por `vehicle_id` e sequência; VIN verificado corrente tem unique parcial global e colisão cria `CONFLICT`, nunca merge. Quotas percentuais são validadas na composição completa da revisão com decimal exacto, se aprovadas.
- Execução parcial reserva quantidade sob lock do scope; soma executada + reservas activas não pode exceder limite autorizado. Reaprovação/redução não pode apagar consumo ou ignorar alocações em curso; trabalho adicional exige nova authority/version.
- PDF/object storage não participa em transacção PostgreSQL. `OutboxMessage` e `DocumentGenerationJob` têm chaves idempotentes, estados, leases, retries/backoff e dead-letter auditável. Falha não apaga evento; PDF só fica disponível com `DocumentVersion`/hash persistidos. A exigência de PDF antes da visibilidade do evento está pendente em PD-16.
- Corrections são propostas imutáveis + decisões append-only. A projection efectiva pode aplicar overlay aprovado, sem modificar bytes/evento original.

## Cenários negativos obrigatórios

1. Contexto vazio não lê nem escreve tabela tenant.
2. Contexto A tenta ler/alterar por UUID dados B: sem resultado sensível e sem mutação.
3. FKs compostas rejeitam mistura de tenants mesmo com RLS desligado em teste de constraint.
4. Role runtime falha ao fazer UPDATE/DELETE em histórico publicado, alterar RLS ou criar objectos.
5. Após rollback e reutilização da conexão, o contexto anterior não persiste; contexto ausente/B não lê A.
6. Usuário sem membership não usa grant de workshop; usuário com grant individual não ganha permissão administrativa da oficina.
7. QR revogado/expirado/inválido não consulta projection; endpoint QR nunca consegue ler documento privado.
8. SQL injection em valor não muda query/contexto; documentar explicitamente que arbitrary SQL no role de runtime pode definir custom GUC, então RLS não é garantia contra esse comprometimento.

Testes completos estão em [persistence-testing-strategy.md](./persistence-testing-strategy.md). Estado das decisões: [product-decisions-pending.md](./decisions/product-decisions-pending.md).
