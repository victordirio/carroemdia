# Arquitetura CarroEmDia — Nuxt 4 Full-Stack

## DECISÃO OFICIAL DO PROJECTO

A equipa decidiu adoptar uma arquitectura full-stack baseada em **Nuxt 4**.

A prioridade inicial é simplicidade absoluta de desenvolvimento, manutenção e alojamento.

A arquitectura pretendida passa a ser:

- **Nuxt 4** para frontend e backend.
- **Vue 3** para interfaces.
- **TypeScript** em toda a stack.
- **Nitro** para execução do servidor e APIs.
- **PostgreSQL** como base de dados.
- **Vercel** como plataforma de alojamento da aplicação.

O **NestJS deixa de fazer parte da arquitectura de execução pretendida**.

A aplicação deverá concentrar frontend e backend no mesmo projecto Nuxt, mantendo separação interna de responsabilidades.

---

## ADRs e decisões relacionadas

| Decisão | Estado | Descrição |
|---|---|---|
| [ADR-001](./decisions/ADR-001-frontend-nuxt.md) | Substituída por ADR-003 | Frontend Nuxt 4 com API NestJS separada. |
| [ADR-002](./decisions/ADR-002-orm-and-persistence.md) | Proposta técnica pendente | Drizzle ORM sobre PostgreSQL, sujeita a aprovação independente. |
| [ADR-003](./decisions/ADR-003-nuxt-fullstack.md) | **Aceite** | Arquitetura full-stack Nuxt 4; substituição do NestJS por Nitro. |

## Princípio de domínio — Histórico universal por veículo

**Estado:** princípio de domínio aceite; detalhes técnicos por validar.

O veículo terá uma identidade persistente independente do proprietário e da oficina. Cada ordem de serviço pertence à oficina que a abriu. Quando concluída, a intervenção gera um registo histórico imutável (com correcções auditadas) associado ao veículo e à oficina de origem.

A consulta por QR Code será feita através de um token aleatório e não previsível. O token não deve conter matrícula, VIN, telefone ou outro dado pessoal.

## ADR-003 — PostgreSQL

**Estado:** aceite para desenvolvimento.

PostgreSQL será a base de dados relacional inicial. O isolamento multi-oficina será aplicado na camada de domínio e de acesso aos dados. Operações que consultem dados internos de uma oficina terão sempre o contexto da organização activo.

## Auditoria do estado actual

O repositório actual é um monorepo pnpm com `apps/web` e `apps/api`.

- `apps/web` é uma aplicação Nuxt 4 com páginas em `app/pages`, layouts, componentes, composables, plugin/API centralizado e `nuxt.config.ts`. Não existe actualmente uma pasta `apps/web/server/`.
- `apps/web` está configurado para chamar uma API externa em `NUXT_PUBLIC_API_BASE`, por omissão `http://localhost:3001/api/v1`.
- `apps/api` é NestJS: prefixo global `api`, URI versioning `v1`, CORS, `ValidationPipe`, Swagger em `/docs` e endpoint demonstrativo de saúde em `api/v1/health`.
- A raiz inicia API e web em paralelo e o workspace inclui `apps/*`.
- Docker Compose inicia apenas PostgreSQL local; não existe API ou aplicação Nuxt em Compose.
- Não existe ORM/schema/migration implementado nem ligação da API à base de dados.
- Esta etapa não altera o estado executável. NestJS continua presente até uma migração validada.

### Componentes NestJS exclusivos ou a substituir

| Componente actual | Persistir ou substituir no alvo |
|---|---|
| `NestFactory`, bootstrap e `main.ts` | Lifecycle Nitro gerado pelo Nuxt; configurar através de `nuxt.config.ts`, `nitro.config.ts` e middleware/hook handlers. |
| `AppModule`/módulos `@Module` | Módulos TypeScript puros em `server/modules/<domínio>`; composição explícita e dependências controladas. |
| `@nestjs/config` | `runtimeConfig` privado para segredos e validação/configuração de ambiente, nunca em `runtimeConfig.public`. |
| Prefixo global URI e URI versioning | Estrutura de rotas `server/api/v1/`; `/api/v1` deve ser preservado. |
| `ValidationPipe`, class-validator e class-transformer | Validação server-side por schemas e utilitário de parsing; uma solução OpenAPI/type-sharing pode reutilizar os mesmos schemas, sujeito à escolha das bibliotecas. |
| Swagger/OpenAPI | OpenAPI gerado por tooling ou documentação estática e versionada; validar o contrato em testes. |
| Controllers | Route handlers Nitro finos; não colocar persistência/regras complexas no ficheiro da rota. |
| CORS | Middleware/configuração Nitro para origins permitidas; same-origin pode reduzir CORS no alvo. |
| Filtros/exceções globais | Middleware global de erro Nitro e classe de erro HTTP consistente com envelope JSON. |
| HealthController | Route `server/api/v1/health.get.ts` ou equivalente no prefixo preservado. |

NestJS não deve ser removido nesta fase documental. Swagger nativo não tem equivalência directa no Nitro e não se assume a biblioteca de substituição sem aprovação e instalação.

## Estrutura do projecto (estado alvo)

```
carroemdia/
├── apps/
│   └── web/                # Nuxt 4 full-stack (frontend + backend Nitro)
│       ├── app/            # frontend: páginas, layouts, componentes, composables
│       ├── server/         # backend Nitro: api, modules, database, middleware, services, ...
│       ├── nitro.config.ts # configuração Nitro
│       └── nuxt.config.ts  # configuração Nuxt
├── docs/
│   ├── architecture.md
│   ├── vercel-deployment-architecture.md
│   ├── server-modules-architecture.md
│   ├── async-processing-architecture.md
│   ├── migration-plan.md
│   ├── decisions/ADR-003-nuxt-fullstack.md
│   └── ...
├── infrastructure/
│   └── docker-compose.yml  # PostgreSQL local para desenvolvimento
├── .env.example
├── package.json
└── pnpm-workspace.yaml
```

## Decisões ainda em aberto

- Estratégia de autenticação, sessões e recuperação de conta.
- Co-propriedade, verificação/transferência da propriedade e acesso do owner.
- Consulta pública via QR, acesso das oficinas ao histórico, scopes e duração dos grants.
- Aprovação parcial de estimates e fluxo de correcções históricas.
- Autoridade do cliente/representante, execução por quantidade e visibilidade enquanto PDFs são gerados.
- Papéis custom por oficina.
- Retenção, confidencialidade e acesso a documentos; assinatura/validade do relatório PDF.
- Aprovação do ORM Drizzle e da estratégia de migrations descrita como proposta em [ADR-002](./decisions/ADR-002-orm-and-persistence.md).
- Notificações por email, SMS ou WhatsApp.
- Estratégia de filas/workflows duráveis para processamento assínscrono ([async-processing-architecture.md](./async-processing-architecture.md)).

## Especificação de persistência v1.2 proposta

O modelo consolidado está em [data-model-v1.2.md](./data-model-v1.2.md), preservando o documento [v1.1](./data-model-v1.md). As regras de isolamento, autorização e testes estão em [multi-tenancy-and-vehicle-history.md](./multi-tenancy-and-vehicle-history.md), [access-control-model.md](./access-control-model.md) e [persistence-testing-strategy.md](./persistence-testing-strategy.md). O registo central das escolhas de produto pendentes está em [product-decisions-pending.md](./decisions/product-decisions-pending.md).

Estes documentos são propostas para aprovação; não representam migrations, implementação ou decisões comerciais/jurídicas já aprovadas.

Os detalhes da estrutura Nitro estão em [server-modules-architecture.md](./server-modules-architecture.md), o deploy Vercel em [vercel-deployment-architecture.md](./vercel-deployment-architecture.md), tarefas assíncronas em [async-processing-architecture.md](./async-processing-architecture.md) e a migração controlada em [migration-plan.md](./migration-plan.md).
