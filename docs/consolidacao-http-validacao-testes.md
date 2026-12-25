# Consolidação da camada HTTP, validação e testes

**Estado:** implementação experimental da infraestrutura HTTP; não implementa módulos de negócio.

## Dependências adicionadas

O workspace `apps/web` passou a incluir Zod e uma infraestrutura de testes baseada em Vitest, `@nuxt/test-utils`, happy-dom e `@vue/test-utils`. `@vitest/coverage-v8` fornece cobertura estável. Não foram instalados Drizzle, ORM ou dependências de base de dados.

## Organização de schemas e validação

- Schemas partilhados: `apps/web/shared/schemas/http.ts`.
- Utilitários server: `apps/web/server/utils/validation.ts`.
- O utility fornece entradas para body, query e route params e devolve dados normalizados por Zod.
- Novos módulos devem reutilizar schemas e revalidar no domínio quando o boundary exigir.
- Dados externos não devem ser enviados a services/repositories sem parsing.

Zod é a recomendação adotada para validation. Zod 4.6.7 foi validado com Nuxt 4.7.1/TypeScript no workspace.

## Contrato de erros

O handler centralizado usa o formato:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Os dados enviados são inválidos.",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

Mappings previstos: 400 `BAD_REQUEST`, 401 `UNAUTHORIZED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `CONFLICT`, 422 `VALIDATION_ERROR`, 429 `TOO_MANY_REQUESTS`, 500 `INTERNAL_SERVER_ERROR` e 503 `SERVICE_UNAVAILABLE`. Erros internos não incluem stack trace, SQL ou paths internos. Detalhes são incluídos apenas para `VALIDATION_ERROR`.

## Request ID

O middleware gera um UUID v4 seguro no servidor e coloca-o em `event.context.requestId` e `x-request-id`. Valores enviados pelo cliente não são aceites nesta fase, evitando controlar ou poluir logs. A propagação para logging depende dos loggers futuros consumirem `event.context.requestId`; o middleware está preparado para essa utilização.

## Testes

Scripts:

- `pnpm test`
- `pnpm test:watch`
- `pnpm test:coverage`

Vitest/`@nuxt/test-utils` executam testes HTTP e unitários. Foram testados health, JSON, request ID, 404, payload de erros, validação Zod e ocultação de detalhes internos. A suite passou com 15 testes.

## OpenAPI e Scalar

Nitro 2.14.0 suporta geração OpenAPI integrada. A configuração é controlada por `NUXT_OPENAPI_ENABLED=true`:

- Document JSON: `/api/v1/openapi.json`
- Scalar: `/api/v1/docs`
- Swagger UI: desativado.
- Metadata: `CarroEmDia API`, versão `1.0.0`.
- Produção: documentação não é ativada por `production: false`; ambiente e autenticação/restrição de produção continuam pendentes.

Quando ativada em desenvolvimento, `/api/v1/openapi.json` e `/api/v1/docs` foram validados com HTTP 200. A geração automática é limitada e não substitui contratos críticos documentados explicitamente.

## Health/readiness

`GET /api/v1/health` é liveness do processo. Não foi criado readiness com PostgreSQL. A separação conceptual deve ser mantida: readiness verifica dependências necessárias apenas quando existirem e não é presumida nesta fase.

## Execução

O ambiente disponível executa Node.js 26.14.0, enquanto o projecto recomenda Node.js 24.15.0 ou superior. O build/typecheck foi executado nesta versão. O ambiente não disponibiliza o CLI Vercel; o preset Nitro Vercel foi validado pelo build, não por deploy ou CLI.

Lint não está configurado no projecto.
