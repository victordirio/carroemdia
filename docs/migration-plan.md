# Plano de Migração — NestJS → Nuxt 4 Full-Stack

## Escopo desta tarefa

Este documento **prepara** a migração. Não executar ainda a migração do código. Não eliminar nada nesta tarefa. Não instalar dependências nem implementar migrations.

O objetivo é passar de `apps/web` (Nuxt 4) + `apps/api` (NestJS) para um único projecto Nuxt 4 full-stack (`apps/web` com Nitro), preservando as funcionalidades existentes e o prefixo `/api/v1`.

---

## Passo 1 — Transferir as funcionalidades existentes

Rever o conteúdo de `apps/api/src/` e portá-lo para `apps/web/server/`:

- `src/health/health.controller.ts` → `server/api/v1/health.get.ts` (endpoint de saúde).
- `src/app.module.ts` e `src/main.ts` → substituídos pela configuração Nitro (`nitro.config.ts`, `server/middleware/`).
- Futuros módulos de domínio (quando implementados) → `server/modules/<dominio>/`.

Critério de aceitação: o endpoint de saúde responde com o mesmo contrato (`service`, `status`, `timestamp`).

---

## Passo 2 — Preservar endpoints necessários

Manter todos os endpoints que o frontend ou terceiros já consomem:

- `GET /api/v1/health` — saúde da API (obrigatório).
- Quaisquer endpoints adicionais criados no NestJS antes da migração (validar contra `apps/api/src/` no momento da execução).

O prefixo `/api/v1` é preservado pela estrutura de pastas `server/api/v1/` no Nitro.

Critério de aceitação: `GET /api/v1/health` continua a funcionar na mesma URL relativa.

---

## Passo 3 — Reproduzir validações e tratamento de erros

Substituir os mecanismos NestJS pelos equivalentes Nitro/TypeScript:

| Funcionalidade NestJS | Substituição proposta |
|---|---|
| `ValidationPipe` (class-validator / class-transformer) | Zod (ou equivalente) + middleware de validação em `server/middleware/` ou `server/validators/` |
| Filtros de exceção globais | Middleware de erro global Nitro (`server/middleware/error.ts` ou `server/error/`) |
| CORS (configurado em `main.ts`) | `nitro.config.ts` (`devCORSAllowOrigin` / runtime config) + middleware CORS |
| `@nestjs/config` | `runtimeConfig` do Nuxt + `.env` + `config/schema.ts` |
| Swagger (`@nestjs/swagger`) | Geração OpenAPI a partir de schemas Zod (ex: `zod-to-openapi`) ou documentação estática |

Critério de aceitação: pedidos inválidos devolvem 400 com detalhe dos campos; erros inesperados devolvem 500 padronizado sem expor segredos; CORS permite a origem do frontend.

---

## Passo 4 — Preservar o prefixo `/api/v1`

Manter a estrutura de rotas sob `/api/v1`:

- Route handlers em `server/api/v1/` mapeiam diretamente para `/api/v1/*`.
- O cliente do frontend (`useApi()`, `runtimeConfig.public.apiBase`) continua a apontar para o mesmo prefixo.

Critério de aceitação: todos os endpoints estão acessíveis sob `/api/v1` e o frontend não requer alteração de `apiBase` além da mudança de porta/host (quando aplicável).

---

## Passo 5 — Actualizar scripts do monorepo

Actualizar `package.json` na raiz e `apps/web/package.json`:

- Remover ou desactivar scripts que iniciam o NestJS (`dev:api`, `start`, `start:prod` da api).
- Unificar o script `dev` para executar apenas `nuxt dev` (ou `pnpm --filter @carroemdia/web dev`).
- Manter `build`, `typecheck`, `db:up`, `db:down`, `db:logs`.

Exemplo de estrutura desejada para os scripts (a definir na execução):

```json
"scripts": {
  "dev": "pnpm --filter @carroemdia/web dev",
  "build": "pnpm --filter @carroemdia/web build",
  "typecheck": "pnpm --filter @carroemdia/web typecheck",
  "db:up": "docker compose -f infrastructure/docker-compose.yml up -d",
  "db:down": "docker compose -f infrastructure/docker-compose.yml down"
}
```

Critério de aceitação: `pnpm dev` inicia apenas o Nuxt (frontend + API Nitro) numa única porta.

---

## Passo 6 — Remover dependências exclusivas do NestJS

Identificar e remover (na execução da migração, não nesta tarefa) dependências que só existem por causa do NestJS:

- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/swagger`, `@nestjs/config`, `@nestjs/cli`, `@nestjs/schematics`, `@nestjs/testing`
- `class-transformer`, `class-validator`, `reflect-metadata`, `rxjs` (se não usado noutras partes)

Substituir por:

- `zod` (validação)
- `zod-to-openapi` ou similar (documentação OpenAPI, opcional)

Não remover dependências compartilhadas com o frontend (TypeScript, Vue, etc.).

Critério de aceitação: o projecto compila e faz typecheck sem dependências exclusivas do NestJS.

---

## Passo 7 — Remover `apps/api` apenas depois da migração validada

A pasta `apps/api/` permanece intocada até que:

1. Toda a funcionalidade do NestJS esteja transferida e a funcionar em `apps/web/server/`.
2. O endpoint de saúde e todos os endpoints necessários estejam a responder em `/api/v1`.
3. Validações, tratamento de erros, CORS e documentação da API estejam reproduzidos.
4. O build e o deploy na Vercel estejam validados (preview e/ou produção).
5. O frontend esteja a consumir a API Nitro sem erros.

Somente após validação completa, remover `apps/api/`, `nest-cli.json`, ficheiros de configuração NestJS e referências na documentação.

Critério de aceitação: `apps/api/` pode ser eliminada sem quebra de funcionalidade; o monorepo funciona com apenas `apps/web`.

---

## Passo 8 — Actualizar documentação e instruções de execução

Actualizar ou criar:

- `docs/architecture.md` — reflectir a nova arquitetura full-stack.
- `docs/decisions/ADR-003-nuxt-fullstack.md` — decisão oficial (já criada).
- `docs/vercel-deployment-architecture.md` — deploy na Vercel.
- `docs/server-modules-architecture.md` — estrutura do servidor Nitro.
- `docs/async-processing-architecture.md` — processamento assínscorro.
- `docs/migration-plan.md` — este documento.
- `README.md` — instruções de execução (`pnpm dev` com um único processo).
- `.env.example` — ajustar variáveis (remover `API_PORT` se não for mais necessário; manter `DATABASE_URL`, `NUXT_PUBLIC_API_BASE`, `WEB_ORIGIN`).

Critério de aceitação: um novo desenvolvedor consegue instalar e executar o projecto apenas com `pnpm install` + `pnpm dev`, sem levantar um servidor NestJS separado.

---

## Critérios gerais de validação

- [ ] `pnpm dev` inicia o Nuxt e expõe frontend + API na mesma porta.
- [ ] `GET /api/v1/health` responde `200` com `{ service, status, timestamp }`.
- [ ] Build na Vercel (`nuxt build`) funciona em preview e produção.
- [ ] Variáveis de servidor (`DATABASE_URL`) não são expostas ao cliente.
- [ ] Nenhuma dependência exclusiva do NestJS permanece no `package.json` depois do passo 6.
- [ ] `apps/api/` é removido apenas depois de todos os itens acima validados.
