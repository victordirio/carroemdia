# ADR-003 — Arquitetura Full-Stack Nuxt 4

**Estado:** decisão oficial do projecto  
**Data:** 2026-12-25  
**Decisor:** equipa CarroEmDia  

## Contexto

O esqueleto inicial do CarroEmDia separa o frontend (`apps/web`, Nuxt 4 + Vue 3) da API de negócio (`apps/api`, NestJS), cada um com o seu próprio processo, porta e ciclo de vida de deploy. O frontend chama o NestJS através de `NUXT_PUBLIC_API_BASE` e do prefixo `api/v1`.

A equipa decidiu adoptar uma arquitectura full-stack baseada em Nuxt 4, com prioridade absoluta na simplicidade de desenvolvimento, manutenção e alojamento. O NestJS deixa de fazer parte da arquitectura de execução pretendida.

## Decisão

A aplicação passa a concentrar frontend e backend no mesmo projecto Nuxt (`apps/web`), mantendo separação interna de responsabilidades:

- **Nuxt 4** para frontend e backend.
- **Vue 3** para interfaces.
- **TypeScript** em toda a stack.
- **Nitro** para execução do servidor e APIs (camada de servidor principal, incluída no Nuxt).
- **PostgreSQL** como base de dados.
- **Vercel** como plataforma de alojamento da aplicação.

Não criar uma API paralela em NestJS. A aplicação web Nuxt servida por Nitro assume a API REST, autenticação, autorização, regras de negócio, validação, serviços de domínio, repositórios, transacções e integração com PostgreSQL.

## Responsabilidades

### Frontend (Nuxt 4 + Vue 3)

- Páginas e layouts baseados em ficheiros.
- Componentes reutilizáveis.
- Composables para lógica reativa e acesso à API.
- Gestão de estado do cliente.
- Formulários e validação no cliente.
- SEO e SSR.

### Backend (Nitro)

- API REST sob prefixo `/api/v1`.
- Autenticação e autorização.
- Regras de negócio.
- Validação de pedidos.
- Serviços de domínio.
- Repositórios.
- Transacções.
- Integração com PostgreSQL (Drizzle ORM, pendente aprovação).
- Processamento de documentos (PDF, fotografias, etc.).

O frontend **nunca** liga directamente à base de dados.

## Componentes NestJS a substituir ou eliminar

| Componente NestJS | Substituição equivalente no Nuxt/Nitro | Notas |
|---|---|---|
| `main.ts` / `NestFactory.create(AppModule)` | Ponto de entrada Nitro automático (`server/` ou `nitro.config.ts`) | Sem bootstrap manual de framework |
| `AppModule` + `@nestjs/common` | `server/modules/` + módulos TypeScript puros | Injeção de dependência não é nativa; dependências controladas manualmente |
| `@nestjs/config` | `runtimeConfig` do Nuxt + `.env` + `config/schema.ts` | Segredos nunca em `runtimeConfig.public` |
| Global prefixo `api` + versioning URI `v1` | Diretório `server/api/v1/` | Prefixo `/api/v1` preservado pela estrutura de ficheiros |
| `ValidationPipe` (class-validator / class-transformer) | Zod (ou equivalente) + middleware de validação | Sem decorators; validação explícita em service/handler |
| `@nestjs/swagger` | Geração OpenAPI a partir de schemas Zod (ex: `zod-to-openapi`) ou documentação estática | Documentação da API preservada |
| Controllers NestJS | Route handlers Nitro (`server/api/**/*.ts`) | Handlers finos; regras de negócio nos services |
| `HealthController` (`api/v1/health`) | `server/api/v1/health.get.ts` | Endpoint de saúde preservado |
| CORS (configurado em `main.ts`) | `nitro.config.ts` + middleware Nitro | CORS via configuração Nitro |
| Tratamento global de erros (filtros NestJS) | Middleware global Nitro / `server/error/` | Tratamento centralizado de erros |
| Módulos NestJS (`@Module`) | `server/modules/<dominio>/` (TS puros) | Fronteiras claras e dependências controladas |

## Consequências

### Positivas

- Um único projecto, um único build, um único deploy.
- Menor complexidade operacional: sem processo NestJS separado, sem porta extra, sem proxy de desenvolvimento entre web e API.
- Alojamento simplificado na Vercel (Nuxt + Nitro suportado nativamente).
- Partilha de tipos TypeScript entre frontend e backend (schemas de validação, DTOs).

### Negativas / riscos

- Perda do container de injeção de dependência do NestJS; a equipa deve definir manualmente as fronteiras de módulos e dependências.
- Sem Swagger nativo; requer solução alternativa para documentação OpenAPI.
- A lógica de negócio que antes vivia em controllers NestJS deve ser reencaminhada para services/repositórios Nitro; risco de colocar regras complexas directamente nos handlers HTTP.
- Necessidade de validar compatibilidade de Drizzle com o ambiente serverless da Vercel (pooling de ligações).
- Necessidade de estratégia de processamento assínscrono fora de memória (sem timers nem tarefas iniciadas após resposta HTTP).

## Aprovações em falta

- Aprovar Drizzle como ORM (pendente desde ADR-002).
- Aprovar estratégia de filas/workflows duráveis para processamento assínscrono ([async-processing-architecture.md](../async-processing-architecture.md)).
- Aprovar autenticação e sessões (decisão de produto em aberto).
- Aprovar arquitetura de deploy na Vercel ([vercel-deployment-architecture.md](../vercel-deployment-architecture.md)).

## Documentação relacionada

- [Arquitetura geral](../architecture.md)
- [Arquitetura de módulos Nitro](../server-modules-architecture.md)
- [Arquitetura de deployment Vercel](../vercel-deployment-architecture.md)
- [Processamento assíncrono](../async-processing-architecture.md)
- [Plano de migração](../migration-plan.md)
