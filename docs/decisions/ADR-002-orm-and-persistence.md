# ADR-002 — ORM e persistência

**Estado:** proposta técnica; não aprovada pelo responsável do projecto e não implementada  
**Data:** 2026-12-24

## Contexto

O repositório contém uma API NestJS actual e PostgreSQL definido para desenvolvimento, mas ainda não possui ORM, schema, migrations nem ligação da API à base de dados. A arquitectura oficial pretende migrar a execução da API para Nitro/Nuxt; nesta proposta, a persistência continuará fora do frontend e será responsabilidade da camada server de Nuxt/Nitro. O domínio exige transacções, constraints relacionais, publicação idempotente, dados de oficina isolados e um histórico global de veículos, incluindo suporte complementar a PostgreSQL Row-Level Security (RLS).

## Alternativas avaliadas

| Critério | Prisma ORM | TypeORM | Drizzle ORM |
|---|---|---|---|
| Integração NestJS | Integração comum via provider/module; cliente gerado. | Integração madura através de `@nestjs/typeorm`, módulos e repositórios. | Sem integração NestJS oficial equivalente; provider/factory explícito é pequeno, mas fica a cargo do projecto. |
| PostgreSQL | Suporte amplo e cliente gerado. | Suporte amplo através de driver PostgreSQL. | Suporte PostgreSQL directo e tipado. |
| Migrations | Prisma Migrate gera migrations SQL versionadas; permite SQL manual, essencial para features que não cabem no schema Prisma. | Migrations TypeScript com geração opcional. A geração precisa de revisão e não deve ser aplicada automaticamente em produção. | Drizzle Kit gera migrations SQL a partir do schema TypeScript; migrations podem conter SQL explícito. |
| Tipagem TypeScript | Tipos derivados do schema Prisma e do client gerado. | Tipos de entidades/repositórios; parte do comportamento depende de metadata e decorators. | Tipos inferidos do schema TypeScript e das consultas. |
| Relações e constraints | Relações declarativas e constraints relacionais comuns; extensões PostgreSQL e regras avançadas podem exigir SQL manual. | Relações e constraints através de metadata/decorators e migrations. Mapeamento pode ficar implícito. | Chaves, índices e relações declarados em TypeScript; SQL explícito para regras específicas. |
| Transacções | API transaccional e operações agrupadas. | Transacções e query runners; boa integração com unidade de trabalho/repositórios. | Transacções explícitas; consultas mantêm proximidade com SQL. |
| SQL personalizado | `$queryRaw`/`$executeRaw`; necessário para RLS, triggers e SQL avançado. | Query builder e SQL bruto. | SQL bruto e extensões SQL são parte natural do modelo de uso. |
| RLS PostgreSQL | Não representada integralmente no schema Prisma; policy SQL manual e contexto de tenant por transacção. | RLS configurada em SQL; contexto por transacção. | RLS configurada em SQL; contexto por transacção. |
| Manutenção | Workflow integrado e produtivo; depende de geração do client e de gerir diferenças entre schema declarativo e capacidades exclusivas do PostgreSQL. | Ecossistema Nest conhecido; entidades/decorators, lazy loading e sincronização podem introduzir comportamento implícito. | Camada mais fina e explícita; menos convenções e integração/framework tooling ficam sob responsabilidade da equipa. |
| Testabilidade | Fácil substituir provider; testes realistas continuam a exigir PostgreSQL para constraints e RLS. | Integração de módulos Nest e repositórios; testes de integração também exigem PostgreSQL. | Provider tipado injectável; requer abstração pequena da ligação para testes e PostgreSQL real nos testes de integração. |
| Escalabilidade | Adequado; transacções e acesso SQL avançado disponíveis. | Adequado; depende de consultas, índices e limites de conexão bem desenhados. | Adequado; escala do PostgreSQL e da aplicação, sem acrescentar um runtime de ORM pesado. |

## Decisão proposta

Adoptar **Drizzle ORM** para consultas tipadas sobre PostgreSQL, condicionado à aprovação explícita do responsável do projecto. O domínio precisa de usar explicitamente transacções, foreign keys compostas, índices parciais, políticas RLS, constraints e SQL de publicação. Drizzle mantém o modelo e as consultas próximos do SQL, sem esconder o comportamento da base de dados nem obrigar a duplicar a fonte de verdade entre um schema ORM muito abstracto e migrations SQL avançadas.

Esta escolha troca integração Nest pronta e convenções de alto nível por controlo explícito. A equipa terá de manter um provider/factory de ligação, módulos de repositório, fronteiras transaccionais e políticas de migrations. Se a equipa preferir integração Nest e repositórios com unidade de trabalho integrada a SQL explícito, TypeORM é alternativa válida. Prisma continua válido caso se aceite gerir SQL complementar e migrations manuais como parte normal do processo. Não instalar dependências antes da aprovação.

## Organização proposta

```text
apps/web/server/
  database/
    client.ts
    schema/
      identity.schema.ts
      workshop.schema.ts
      vehicle.schema.ts
      work-order.schema.ts
      history.schema.ts
      document.schema.ts
    migrations/              # SQL versionado e aplicado por ferramenta controlada
  modules/
    <dominio>/
      <dominio>.repository.ts
      <dominio>.service.ts
```

- O schema Drizzle descreve colunas, tipos, relações, índices e constraints que a ferramenta consegue expressar.
- Cada migration é uma unidade pequena, revista, versionada e imutável depois de aplicada em qualquer ambiente partilhado. Usar migrations geradas como ponto de partida e editar/rever SQL antes de aprovar.
- RLS, triggers, constraints não expressáveis, funções e grants ficam em SQL explícito na migration correspondente.
- Desactivar `synchronize`/DDL automático em execução da aplicação. Aplicar migrations como passo de deploy separado, por identidade com privilégios de DDL.
- Migrations têm identificador ordenável, finalidade, SQL `up` e estratégia de rollback documentada. Não executar migrações destrutivas sem cópia, plano de recuperação e fase de compatibilidade.
- Seeds são scripts idempotentes e separados de migrations: primeiro apenas catálogos estáveis (permissões e papéis de sistema). Nunca carregar oficinas, utilizadores ou clientes reais como seed.
- Repositórios encapsulam SQL e operações de persistência; services de domínio definem transacções e regras de negócio. Não expor a conexão Drizzle directamente a routes Nitro.
- Não usar `tenant_id` recebido do browser como autoridade. O contexto da oficina é derivado de identidade autenticada e memberships autorizadas.

## Estratégia transaccional

Uma unidade de trabalho abre uma transacção PostgreSQL, instala o contexto tenant com configuração local à transacção (`set_config('app.tenant_id', ..., true)`), executa as leituras/escritas e termina a transacção. Uma transacção não pode ser dividida por chamadas HTTP ou dependências que usem outra conexão. Usar constraints/índices como última defesa contra concorrência; locks explícitos apenas quando uma regra de sequência não puder ser expressa por constraint. O contexto custom GUC não defende contra execução arbitrária de SQL pelo mesmo runtime role; limites e controlos complementares estão em [multi-tenancy-and-vehicle-history.md](../multi-tenancy-and-vehicle-history.md).

## Consequências

- PostgreSQL é a autoridade de integridade: foreign keys, constraints, índices únicos e RLS complementam as validações da camada Nitro.
- SQL específico de PostgreSQL é aceite e revisto; não se promete portabilidade para outra base de dados.
- Testes de RLS, constraints e concorrência precisam de uma instância PostgreSQL real, não apenas mocks.
- Nenhum ORM, migration ou tabela foi criado nesta decisão documental.

## Aprovações em falta

1. Aprovar Drizzle como ORM.
2. Aprovar o uso de RLS como defesa adicional e o desenho de roles de base de dados.
3. Aprovar a granularidade e o processo de deploy/rollback de migrations.
4. Aprovar se haverá papéis customizados por oficina ou só papéis de sistema.

Até à aprovação, esta ADR é uma recomendação comparativa. Nenhuma dependência, provider, migration ou tabela deve ser criada com base apenas neste estado documental.
