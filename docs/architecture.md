# Decisões iniciais de arquitectura

## ADR-001 — Aplicação web Nuxt e API NestJS separadas

**Estado:** aceite para o esqueleto inicial.

A interface web é construída em Nuxt 4, Vue 3 e TypeScript. O Nitro executa o servidor web/SSR e não implementa uma API de negócio paralela. A API REST de negócio e a persistência pertencem ao NestJS. Esta separação permite evoluir o painel da oficina, o portal público do proprietário e futuras aplicações móveis sem duplicar as regras de negócio. A decisão detalhada está em [ADR-001-frontend-nuxt.md](./decisions/ADR-001-frontend-nuxt.md).

## Princípio de domínio — Histórico universal por veículo

**Estado:** princípio de domínio aceite; detalhes técnicos por validar.

O veículo terá uma identidade persistente independente do proprietário e da oficina. Cada ordem de serviço pertence à oficina que a abriu. Quando concluída, a intervenção gera um registo histórico imutável (com correcções auditadas) associado ao veículo e à oficina de origem.

A consulta por QR Code será feita através de um token aleatório e não previsível. O token não deve conter matrícula, VIN, telefone ou outro dado pessoal.

## ADR-003 — PostgreSQL

**Estado:** aceite para desenvolvimento.

PostgreSQL será a base de dados relacional inicial. O isolamento multi-oficina será aplicado na camada de domínio e de acesso aos dados. Operações que consultem dados internos de uma oficina terão sempre o contexto da organização activo.

## Decisões ainda em aberto

- Estratégia de autenticação, sessões e recuperação de conta.
- Co-propriedade, verificação/transferência da propriedade e acesso do owner.
- Consulta pública via QR, acesso das oficinas ao histórico, scopes e duração dos grants.
- Aprovação parcial de estimates e fluxo de correcções históricas.
- Autoridade do cliente/representante, execução por quantidade e visibilidade enquanto PDFs são gerados.
- Papéis custom por oficina.
- Retenção, confidencialidade e acesso a documentos; assinatura/validade do relatório PDF.
- Aprovação do ORM Drizzle e da estratégia de migrations descrita como proposta em [ADR-002-orm-and-persistence.md](./decisions/ADR-002-orm-and-persistence.md).
- Notificações por email, SMS ou WhatsApp.

## Especificação de persistência v1.2 proposta

O modelo consolidado está em [data-model-v1.2.md](./data-model-v1.2.md), preservando o documento [v1.1](./data-model-v1.md). As regras de isolamento, autorização e testes estão em [multi-tenancy-and-vehicle-history.md](./multi-tenancy-and-vehicle-history.md), [access-control-model.md](./access-control-model.md) e [persistence-testing-strategy.md](./persistence-testing-strategy.md). O registo central das escolhas de produto pendentes está em [product-decisions-pending.md](./decisions/product-decisions-pending.md).

Estes documentos são propostas para aprovação; não representam migrations, implementação ou decisões comerciais/jurídicas já aprovadas.
