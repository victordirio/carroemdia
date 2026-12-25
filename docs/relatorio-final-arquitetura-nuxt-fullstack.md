# Relatório Final — Reestruturação Arquitectural para Nuxt 4 Full-Stack

**Projecto:** CarroEmDia  
**Prompt:** 05 — Reestruturação arquitectural para Nuxt 4 Full-Stack  
**Data:** 2026-12-25  
**Estado:** Análise e documentação concluídas. Nenhuma migração de código executada.

---

## 1. Arquitectura pretendida

A aplicação passa a ser um único projecto Nuxt 4 (`apps/web`) que concentra frontend e backend, com separação interna de responsabilidades:

| Camada | Tecnologia | Responsabilidades |
|---|---|---|
| Frontend | Nuxt 4, Vue 3, TypeScript | Páginas, layouts, componentes, composables, estado, formulários, validação cliente, SEO/SSR |
| Backend | Nitro (incluído no Nuxt) | API REST, autenticação, autorização, regras de negócio, validação, serviços de domínio, repositórios, transacções, integração PostgreSQL, processamento de documentos |
| Base de dados | PostgreSQL | Persistência relacional, isolamento multi-oficina, RLS (proposto) |
| Alojamento | Vercel | Build com `nuxt build`, serverless functions Nitro, SSR, preview e produção |

O **NestJS deixa de fazer parte da arquitectura de execução**. O frontend **nunca** liga directamente à base de dados.

---

## 2. Diferenças em relação à arquitectura anterior

| Item | Antes (Nuxt + NestJS) | Depois (Nuxt 4 Full-Stack) |
|---|---|---|
| Projectos | `apps/web` + `apps/api` (dois processos) | Apenas `apps/web` (um processo) |
| Servidor backend | NestJS (`main.ts`, `AppModule`, porta 3001) | Nitro (`server/`, `nitro.config.ts`) |
| Prefixo API | `/api` + versioning URI `v1` (NestJS) | `/api/v1` via `server/api/v1/` (Nitro) |
| Validação | `ValidationPipe` (class-validator/transformer) | Zod (ou equivalente) + middleware Nitro |
| CORS | Configurado em `main.ts` | `nitro.config.ts` + middleware Nitro |
| Documentação API | Swagger (`@nestjs/swagger`) | OpenAPI a partir de Zod ou documentação estática |
| Tratamento de erros | Filtros globais NestJS | Middleware global Nitro / `server/error/` |
| Configuração | `@nestjs/config` | `runtimeConfig` do Nuxt + `.env` + `config/schema.ts` |
| Descoberta de rotas | Controllers NestJS | Route handlers Nitro (`server/api/**/*.ts`) |
| Deploy | Dois serviços a manter | Um único serviço na Vercel |

---

## 3. Componentes NestJS a substituir

| Componente NestJS | Substituição equivalente no Nuxt/Nitro | Observações |
|---|---|---|
| `main.ts` / `NestFactory.create` | Ponto de entrada Nitro automático | Sem bootstrap manual |
| `AppModule` + `@nestjs/common` | `server/modules/` + módulos TypeScript puros | Injeção de dependência gerida manualmente |
| `@nestjs/config` | `runtimeConfig` + `.env` + `config/schema.ts` | Segredos nunca em `public` |
| Prefixo `api` + versioning `v1` | `server/api/v1/` | Prefixo `/api/v1` preservado |
| `ValidationPipe` | Zod + middleware de validação | Sem decorators |
| `@nestjs/swagger` | `zod-to-openapi` ou documentação estática | Documentação preservada |
| Controllers | Route handlers Nitro | Handlers finos; regras nos services |
| `HealthController` | `server/api/v1/health.get.ts` | Endpoint de saúde preservado |
| CORS em `main.ts` | `nitro.config.ts` / middleware Nitro | — |
| Filtros de erro globais | Middleware de erro Nitro | Tratamento centralizado |
| Módulos `@Module` | `server/modules/<dominio>/` | Fronteiras e dependências controladas |

Não se assume substituição 1:1 para todos os componentes; a equipa propõe a implementação equivalente sempre que necessário (ex: injeção de dependência Nitro não é nativa, pelo que os módulos são TypeScript puros com fronteiras explícitas).

---

## 4. Estrutura proposta do Nuxt Full-Stack

Dentro de `apps/web/server/`:

```
server/
├── api/                  # Route handlers Nitro (camada HTTP)
│   └── v1/
│       ├── health.get.ts
│       └── <modulo>/
├── modules/              # Módulos de negócio (contextos delimitados)
│   └── <dominio>/
│       ├── index.ts, service.ts, repository.ts, validators.ts, types.ts
├── database/             # Integração PostgreSQL (Drizzle, pendente aprovação)
│   ├── client.ts, schema/, migrations/, tenant.ts
├── middleware/           # Autenticação, tenant, CORS, erros
├── services/             # Serviços de domínio transversais (email, storage, PDF)
├── repositories/         # Repositórios partilhados (opcional)
├── validators/           # Schemas Zod partilhados
├── utils/
└── jobs/                 # Handlers de tarefas assínscronas (consumidor outbox)
```

Regras centrais:
- Handlers em `server/api/` são finos: autenticam, validam, chamam serviço, devolvem resposta.
- Regras de negócio complexas ficam em `services/` ou `modules/<dominio>/service.ts`, nunca directamente nos handlers HTTP.
- Cada módulo de negócio tem fronteiras claras e dependências controladas; não há dependências cíclicas.
- O frontend acede ao backend apenas através de `useApi()` / `$fetch`; não conhece `DATABASE_URL`.

---

## 5. Plano de migração

Consulte `docs/migration-plan.md`. Resumo dos 8 passos:

1. Transferir funcionalidades existentes de `apps/api/src/` para `apps/web/server/`.
2. Preservar endpoints necessários, começando por `GET /api/v1/health`.
3. Reproduzir validações (Zod) e tratamento de erros (middleware Nitro).
4. Preservar o prefixo `/api/v1` pela estrutura de pastas Nitro.
5. Actualizar scripts do monorepo (unificar em `dev`/`build`/`typecheck` do Nuxt).
6. Remover dependências exclusivas do NestJS (`@nestjs/*`, `class-validator`, etc.).
7. Remover `apps/api/` **apenas depois** da migração validada.
8. Actualizar documentação e instruções de execução.

**Nesta tarefa não se elimina nada.** A validação completa (build, deploy preview, saúde, consumo pelo frontend) é pré-requisito para remover `apps/api/`.

---

## 6. Compatibilidade com Vercel

Consulte `docs/vercel-deployment-architecture.md`. Pontos-chave:

- Build com `nuxt build` (saída `.output/`, formato Nitro serverless).
- SSR e Server API servidos pelas próprias functions Nitro; não é necessário servidor NestJS nem Render.
- Variáveis de ambiente: segredos (`DATABASE_URL`) em variáveis de servidor da Vercel; público (`NUXT_PUBLIC_API_BASE`) com prefixo `NUXT_PUBLIC_`.
- Região da Function configurável na Vercel; recomendação de ficar na mesma região do PostgreSQL gerido.
- Gestão de conexões PostgreSQL em serverless: pooler (PgBouncer ou driver serverless do provedor), cliente Drizzle por invocation, transacções curtas, contexto tenant local à transacção.
- Limites de execução (timeout, memória, tamanho do body) variam pelo plano da Vercel; tarefas longas (PDF, imagens) não correm no ciclo HTTP.
- Tratamento de erros e timeouts com middleware global Nitro; logs sem PII nem tokens.
- Deploy preview (por branch/PR) e produção (a partir da branch principal) suportados nativamente.

---

## 7. Estratégia PostgreSQL

Consulte `docs/server-modules-architecture.md` e `docs/async-processing-architecture.md`.

- PostgreSQL permanece a base de dados oficial.
- **Drizzle ORM** permanece como proposta técnica, sujeita a aprovação independente (ADR-002). Nenhuma dependência, migration ou tabela é criada nesta tarefa.
- Integração futura no runtime Nitro: cliente Drizzle criado no servidor (server-only), uma vez por invocation serverless, com pool limitado.
- Avaliados: gestão de ligações, pooling (essencial em serverless), transacções, RLS, contexto tenant por transacção (`SET LOCAL app.tenant_id`), compatibilidade com serverless e ligação segura a PostgreSQL gerido.
- O frontend nunca liga directamente à base de dados; todo o acesso passa pelo Nitro.

---

## 8. Estratégia de processamento assínscorro

Consulte `docs/async-processing-architecture.md`.

- **Restrição serverless:** sem processos em memória, sem timers, sem tarefas iniciadas após resposta HTTP (a function pode ser interrompida).
- **Padrão Outbox preservado:** `OutboxMessage` / `DocumentGenerationJob` já previstos no modelo de domínio; dados de negócio + outbox + job gravados na mesma transacção PostgreSQL.
- **Mecanismo durável:** outbox consumido por mecanismo independente do ciclo HTTP (Vercel Cron + serverless functions, worker dedicado, ou fila gerenciada — a escolher após aprovação).
- **Tarefas futuras:** PDFs, fotografias, notificações, emails, documentos, actualizações do histórico, manutenção preventiva.
- **Propriedades:** idempotência, retries com backoff, dead-letter, estado auditável, transacção única.
- Alternativas avaliadas sem impor dependência comercial antes de aprovação (BullMQ/Redis, Upstash, Inngest, Trigger.dev, cron nativo).

---

## 9. Riscos técnicos

| Risco | Impacto | Mitigação |
|---|---|---|
| Perda do container de injeção de dependência do NestJS | Complexidade manual de dependências | Definir fronteiras de módulo e dependências explícitas em `server/modules/` |
| Sem Swagger nativo | Documentação OpenAPI requer alternativa | Adotar `zod-to-openapi` ou similar; documentação estática |
| Regras de negócio nos handlers HTTP | Violação de separação de responsabilidades | Impor regra: handlers finos; lógica em services/repositórios |
| Drizzle em serverless (Vercel) | Esgotamento de conexões PostgreSQL | Usar pooler; cliente por invocation; transacções curtas |
| Processamento assínscorro interrompido | Perda de tarefas (PDF, emails) | Padrão Outbox + consumidor durável fora do ciclo HTTP |
| Tempo de espera (timeout) nas functions | Falhas em operações longas | Chunking de tarefas; object storage com signed URLs para ficheiros grandes |
| Segredos expostos ao cliente | Vazamento de credenciais | `DATABASE_URL` só em `runtimeConfig` de servidor; nunca em `public` |
| Remoção prematura de `apps/api/` | Quebra de funcionalidade | Remover apenas após validação completa (saúde, build, deploy, consumo frontend) |

---

## 10. Próximas tarefas de implementação

1. Aprovar Drizzle como ORM (ADR-002 ainda pendente).
2. Aprovar estratégia de filas/workflows duráveis para processamento assínscorro.
3. Aprovar autenticação e sessões (decisão de produto em aberto).
4. Aprovar arquitetura de deploy na Vercel.
5. Executar a migração conforme `docs/migration-plan.md`:
   - Criar `server/api/v1/health.get.ts`.
   - Portar validações, CORS, tratamento de erros para Nitro.
   - Actualizar scripts do monorepo e `.env.example`.
   - Validar build na Vercel (preview e produção).
   - Validar consumo do frontend via `useApi()`.
   - Só então remover `apps/api/` e dependências exclusivas do NestJS.
6. Definir schema Drizzle e migrations (quando aprovado).
7. Implementar consumidor outbox e serviços de processamento assínscorro (PDF, fotos, emails, etc.).
8. Actualizar `README.md` com novas instruções de execução.

---

**Documentos criados/actualizados nesta tarefa:**

- `docs/architecture.md` — arquitectura Nuxt 4 full-stack (actualizada).
- `docs/decisions/ADR-003-nuxt-fullstack.md` — decisão oficial (nova).
- `docs/vercel-deployment-architecture.md` — deploy na Vercel (nova).
- `docs/server-modules-architecture.md` — estrutura do servidor Nitro (nova).
- `docs/async-processing-architecture.md` — processamento assínscorro (nova).
- `docs/migration-plan.md` — plano de migração NestJS → Nuxt (nova).
- `docs/relatorio-final-arquitetura-nuxt-fullstack.md` — este relatório (nova).

**Não foram alterados ficheiros de código (`apps/web/`, `apps/api/`, `infrastructure/`, `.env`) nesta tarefa.**
