# Arquitetura de Módulos do Servidor (Nitro)

## Visão geral

Todo o backend do CarroEmDia reside em `apps/web/server/` dentro do mesmo projecto Nuxt. O Nitro é a camada de servidor principal e expõe a API REST sob o prefixo `/api/v1`. Não existe processo NestJS separado.

## Estrutura proposta dentro de `apps/web/server/`

```
server/
├── api/                  # Route handlers Nitro (camada de transporte HTTP)
│   └── v1/
│       ├── health.get.ts          # endpoint de saúde (GET /api/v1/health)
│       └── <modulo>/
│           ├── index.get.ts       # listar
│           ├── [id].get.ts        # obter por ID
│           ├── index.post.ts      # criar
│           └── [id].patch.ts      # actualizar
├── modules/              # Módulos de negócio (contextos delimitados)
│   └── <dominio>/
│       ├── index.ts        # exports públicos do módulo (fronteira)
│       ├── service.ts      # regras de negócio / casos de uso
│       ├── repository.ts   # acesso a dados (Drizzle)
│       ├── validators.ts   # schemas Zod de validação
│       └── types.ts        # tipos do domínio
├── database/             # Integração PostgreSQL (Drizzle ORM, pendente aprovação)
│   ├── client.ts         # Fábrica de cliente Drizzle (server-only, por invocation)
│   ├── schema/           # Schemas Drizzle (tabelas, colunas, FKs, índices)
│   ├── migrations/       # Referências a migrations SQL versionadas
│   └── tenant.ts         # Contexto tenant por transacção (set_config local)
├── middleware/           # Middleware Nitro (autenticação, tenant, CORS, erros)
│   ├── auth.ts
│   ├── tenant.ts
│   ├── cors.ts
│   └── error.ts
├── services/             # Serviços de domínio transversais
│   ├── email.ts
│   ├── storage.ts        # Object storage (fotos, PDFs)
│   ├── pdf.ts            # Geração de PDFs
│   └── notifications.ts
├── repositories/         # Repositórios partilhados / genéricos (opcional)
├── validators/           # Schemas Zod de validação de pedidos (partilhados)
├── utils/                # Utilitários puros
└── jobs/                 # Handlers de tarefas assínscronas (consumidor outbox, etc.)
```

Ficheiros de configuração ao nível do projecto:

```
apps/web/
├── nuxt.config.ts        # Configuração Nuxt
└── nitro.config.ts       # Configuração Nitro (CORS, handlers, pré-renderização, etc.)
```

## Regras de organização

1. **Handlers finos:** os ficheiros em `server/api/v1/` apenas autenticam, validam o pedido (Zod), chamam o serviço de domínio e devolvem a resposta. Não contêm regras de negócio complexas.
2. **Regras de negócio nos services:** toda a lógica de domínio fica em `modules/<dominio>/service.ts` ou em `services/`.
3. **Acesso a dados nos repositórios:** queries SQL/Drizzle ficam encapsuladas em `repository.ts`; controllers/handlers não acedem ao cliente Drizzle directamente.
4. **Validação com Zod:** schemas de pedido, resposta e parâmetros em `validators.ts` dentro de cada módulo.
5. **Fronteiras de módulo:** cada módulo expõe apenas o necessário via `index.ts`. Dependências entre módulos são explícitas e controladas; não há dependências cíclicas.
6. **Nenhuma regra complexa directamente nos handlers HTTP:** se um handler exceder poucas linhas, a lógica pertence a um service.

## Exemplo de módulo de negócio

```
server/modules/work-orders/
├── index.ts              # export { WorkOrderService, createWorkOrderValidator, ... }
├── service.ts            # criarOrdemServico, listarOrdensServico
├── repository.ts         # queries Drizzle (WorkOrderRepository)
├── validators.ts         # z.object({ ... }) para criar/actualizar
└── types.ts              # WorkOrder, WorkOrderCreateInput, etc.
```

## Integração com o frontend

- O frontend (`app/`) acede ao backend apenas através do cliente `$fetch` (`useApi()`), configurado com `apiBase`.
- O frontend nunca importa ficheiros de `server/database/` nem tem conhecimento de `DATABASE_URL`.
- Tipos partilhados entre frontend e backend podem ser exportados de `server/` e importados no frontend quando apropriado (schemas Zod, DTOs).
