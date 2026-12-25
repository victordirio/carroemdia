# Hardening da infraestrutura HTTP e segurança

## Contrato de erros

Todos os erros HTTP usam o envelope JSON:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Os dados enviados são inválidos.",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

Mappings: 400 BAD_REQUEST, 401 UNAUTHORIZED, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT, 422 VALIDATION_ERROR, 429 TOO_MANY_REQUESTS, 500 INTERNAL_SERVER_ERROR e 503 SERVICE_UNAVAILABLE.

Erros 500 nunca incluem stack trace, SQL, paths internos ou secrets. Detalhes adicionais são permitidos apenas em erros de validação.

## Logs

Os logs estruturados preservam request ID, método e um pathname sanitizado. Não devem incluir headers/cookies, Authorization, query string, passwords, QR tokens ou parâmetros secretos.

Rotas públicas dinâmicas têm segmentos sensíveis redactados. UUIDs e segmentos opacos também são tratados como `[redacted]` em posições operacionais sensíveis. A implementação não registra a query string.

## OpenAPI

Documentação exige `NUXT_OPENAPI_ENABLED=true` e é bloqueada sempre que `NODE_ENV=production`, mesmo com a flag ativa. Este é um double gate.

Validated:

- desenvolvimento com documentação ativada: JSON e Scalar HTTP 200;
- configuração policy em unidade: produção com flag ativa é desativada;
- default sem opt-in desativa.

O teste de produção completo depende de executar um build/runtime production e não foi feito por um deploy. A configuração não expõe documentação em produção por padrão.

## Node

O ambiente disponível executa Node.js 26.14.0. O runtime Node 24.15+ não estava instalado nem exposto por nvm/fnm neste ambiente. Portanto, a validação Node 24 não foi aprovada nesta fase.

## Testes e lint

- 20 testes passaram após hardening.
- ESLint passou.
- Typecheck raiz passou.
- Build monorepo passou.
- Build Vercel preset passou.

O CLI Vercel não está disponível e não houve deploy real.
