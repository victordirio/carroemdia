# Arquitetura de Deploy na Vercel (Nuxt 4 Full-Stack)

## Visão geral

A aplicação CarroEmDia será construída com `nuxt build` (gerador Nitro) e implantada na Vercel como um único projecto full-stack. Não é necessário Render nem um servidor NestJS externo. O frontend (SSR/SPA) e o backend (API serverless) são servidos pela mesma Function Nitro.

## Build e saída

- Comando de build: `pnpm --filter @carroemdia/web build` → `nuxt build`.
- Saída: `.output/` (formato Nitro para serverless).
- O preset da Vercel deteta Nuxt automaticamente (zero-config quando o framework é reconhecido).
- Cada rota da API em `server/api/v1/` torna-se uma serverless function independente.
- Cada página de frontend em `app/pages/` torna-se uma function de renderização (SSR).

## SSR e Server API

- **SSR:** páginas renderizadas no servidor da Vercel por request (ou estáticas quando possível via `prerender`).
- **Server API:** handlers em `server/api/v1/*` expõem os endpoints REST sob o prefixo `/api/v1`.
- Os handlers são funções serverless: frios por invocation, sem estado de sessão partilhado em memória entre invocations.
- O frontend chama a API através do cliente `$fetch` (`useApi()`), usando `runtimeConfig.public.apiBase`. Em produção, este aponta para o próprio domínio da Vercel (mesma origem ou domínio configurado).

## Variáveis de ambiente

| Variável | Escopo | Observações |
|---|---|---|
| `DATABASE_URL` | Servidor (secreto) | Ligação ao PostgreSQL gerido; nunca exposta ao browser |
| `NUXT_PUBLIC_API_BASE` | Público | URL da API exposta ao cliente; sem segredos |
| `WEB_ORIGIN` | Servidor | Origem permitida para CORS |
| `NITRO_*` / `NUXT_*` | Servidor | Configuração interna do Nitro/Nuxt |
| Secrets de email/storage/PDF | Servidor | Credenciais de serviços terceiros |

Na Vercel, as variáveis de servidor são configuradas no painel do projecto (ou `vercel.json` / `.env` de preview) e estão disponíveis em `useRuntimeConfig()` apenas no lado do servidor. Variáveis públicas precisam do prefixo `NUXT_PUBLIC_` para serem acessíveis no cliente.

## Região da Function

- As functions serverless da Vercel podem ser atribuídas a uma região próxima do utilizador ou do banco de dados.
- O PostgreSQL gerido (ex: Neon, Supabase, RDS, etc.) deverá ficar na mesma região da Function sempre que possível para reduzir latência e custos de transferência de dados.
- A região é configurada nas definições do projecto na Vercel (ou `vercel.json`). Não depende do NestJS.

## Gestão de conexões PostgreSQL (serverless)

Num ambiente serverless cada invocation é um novo contexto; abrir uma conexão PostgreSQL por request esgota rapidamente o limite de conexões do banco.

Recomendações para o futuro (Drizzle ainda pendente aprovação):

1. **Usar um pooler de conexões:** PgBouncer, ou o driver/serverless do provedor PostgreSQL (ex: `@neondatabase/serverless`), para que muitas functions partilhem um pequeno conjunto de conexões físicas.
2. **Criar o cliente Drizzle uma vez por invocation** (topo do módulo/serverless), com pool limitado (ex: 2–4 conexões por function).
3. **Transacções curtas:** abrir, executar, fechar. Nunca manter conexão aberta entre requests.
4. **Contexto tenant por transacção:** `SET LOCAL app.tenant_id = ...` dentro da transacção (ver multi-tenancy.md). Nunca definir configuração de sessão que sobreviva ao retorno ao pool.
5. **Frontend nunca acede a `DATABASE_URL`:** só o servidor Nitro usa a credencial de runtime.

## Limites de execução (Vercel)

Os limites variam pelo plano (Hobby vs Pro) e devem ser confirmados no dashboard da Vercel. Itens a ter em conta:

- **Timeout da function:** tempo máximo de execução de um handler serverless (ex: 10s no Hobby, mais elevado no Pro). Tarefas longas (PDF, processamento de imagem) não podem correr dentro do ciclo HTTP.
- **Tamanho do corpo do request:** limite de upload (ex: ~4–10 MB). Ficheiros grandes (fotos, PDFs) devem subir direto para object storage (signed URLs).
- **Memória da function:** afeta o tamanho do pool de conexões e o processamento em memória.
- **Concorrência:** número simultâneo de function invocations.

## Tratamento de erros e timeouts

- Middleware de erro global em Nitro captura exceções não tratadas e devolve respostas JSON padronizadas.
- Handlers de API definem timeouts explícitos para chamadas externas (email, storage, PostgreSQL).
- Erros de validação (Zod) devolvem 400 com detalhe dos campos.
- Erros de autorização devolvem 401/403.
- Erros internos devolvem 500 sem expor stack traces nem segredos ao cliente.
- Logs de erro enviados para o sistema de logging da Vercel (ou provedor externo), sem logar PII nem tokens.

## Deploy preview e produção

- **Preview:** cada push para um branch de PR gera um preview deployment da Vercel com as variáveis de ambiente do preview. Útil para validar migrações e mudanças na API sem afetar produção.
- **Produção:** deploy a partir da branch principal (ex: `main`). Variáveis de ambiente de produção apontam para o PostgreSQL de produção.
- O banco de dados é gerido externamente; a aplicação não faz migrations automáticas no bootstrap. As migrations são aplicadas como passo separado de deploy, por identidade com privilégios de DDL.

## O que não é necessário nesta arquitetura

- Servidor NestJS externo.
- Plataforma Render ou outro host dedicado para a API.
- Proxy de desenvolvimento entre `apps/web` (porta 3000) e `apps/api` (porta 3001): em desenvolvimento local ambas vivem no mesmo projecto Nuxt.
