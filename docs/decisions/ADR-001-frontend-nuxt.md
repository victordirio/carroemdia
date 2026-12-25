# ADR-001 — Frontend Nuxt 4

**Estado:** aceite  
**Data:** 2026-12-24

Nuxt 4.7 requer Node.js 24.15.0 ou superior na linha 24; `.nvmrc` selecciona a linha 24 e o `engines` do monorepo declara a versão mínima compatível.

## Contexto

O frontend inicial foi criado em Next.js/React. A stack oficial do CarroEmDia passou a definir Nuxt 4, Vue 3 e TypeScript, mantendo o monorepo pnpm, a API NestJS e PostgreSQL.

## Decisão

Substituir Next.js/React por Nuxt 4/Vue 3 em `apps/web`, usando a estrutura Nuxt 4 baseada em `app/`, Vite para desenvolvimento e compilação e Nitro para servir a aplicação e renderizar páginas no servidor.

## Responsabilidades e comunicação

- **Nuxt/Vue:** interface, layouts, páginas e navegação do frontend.
- **Vite:** servidor de desenvolvimento e pipeline de compilação do frontend.
- **Nitro:** SSR e servidor de produção da aplicação web. Não implementa uma API de negócio paralela.
- **NestJS:** API REST, validação, autorização e regras de negócio.
- **PostgreSQL:** persistência, acedida pelo backend; o frontend não liga directamente à base de dados.
- **Cliente HTTP do frontend:** `useApi()` fornece um cliente `$fetch` centralizado, configurado via `NUXT_PUBLIC_API_BASE`, com timeout e erros tipados. O cliente suporta SSR e browser; credenciais e segredos não são colocados na configuração pública.

## Consequências

Nuxt fornece routing baseado em ficheiros, SSR e integração Vue/TypeScript sem alterar a separação entre frontend e backend. A migração mantém as páginas demonstrativas de início, painel e histórico do veículo.

O SSR exige atenção à origem das chamadas e à propagação futura de credenciais; a URL pública da API é configuração exposta ao browser e nunca deve conter segredos. Autenticação, autorização, cache e políticas de acesso ficam fora desta decisão e deverão ser implementadas antes de apresentar dados privados.
