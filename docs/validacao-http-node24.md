# Validação HTTP end-to-end e Node.js 24

## Testes HTTP reais

A suite Vitest usa `@nuxt/test-utils/e2e` com servidor real Nitro/H3. Os testes cobrem health e os contratos dos nove códigos 400, 401, 403, 404, 409, 422, 429, 500 e 503.

As rotas de teste são `server/api/test-errors/[code].get.ts` e só podem responder quando:

- `NODE_ENV !== production`;
- `NUXT_ENABLE_TEST_ERRORS === true`.

Em produção, são excluídas pelo padrão `api/test-errors/**` no Nitro. O valor não é público e não existe endpoint para escolher códigos arbitrários.

## Resultado

Execução: 5 ficheiros, 29 testes, todos aprovados.

O erro 500 devolve contrato JSON centralizado, request ID, header, e não inclui stack trace, segredos ou paths internos controlados pelo teste.

## Node.js 24

Node 24.15.0 foi disponibilizado isoladamente por `npm.cmd exec --yes --package=node@24.15.0 --package=pnpm@12.30.1 -- ...`, sem alterar o Node global.

Executado com sucesso:

- `pnpm install --frozen-lockfile`;
- typecheck;
- lint;
- testes;
- cobertura;
- build monorepo;
- build `NITRO_PRESET=vercel`.

O runtime global continua Node.js 26.14.0.

## Cobertura

Cobertura selecionada:

- Statements: 100%;
- Branches: 81.57%;
- Lines: 100%;
- Functions: 100%.

Esta percentagem não representa 100% de toda a aplicação.
