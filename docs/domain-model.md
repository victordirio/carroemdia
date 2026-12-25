# Modelo de domínio CarroEmDia

Este ficheiro é um resumo de navegação. A especificação canónica da fase de dados é o [modelo conceptual e lógico v1.2](./data-model-v1.2.md); a implementação permanece pendente de aprovação.

## Agregados e identidades

- **Plataforma:** `User`, `Workshop`, `WorkshopMembership`, `WorkshopMembershipRole`, roles tenant-scoped e permissions globais.
- **Operação de oficina (tenant):** `Customer`/`CustomerContact`, `WorkOrderParty`, `WorkOrderAuthorisedContact`, branch/staff, estimate versionado, aprovação por quantity, work scope e alocações de execução.
- **Identidade global de veículo:** `Vehicle`, claims/decisões temporais de identificadores, `VehicleIdentifierCurrent`, claims de especificação e catálogos internos opcionais.
- **Propriedade:** perfil privado `VehicleOwner`, ledger imutável `VehicleOwnershipHistory`, decisões append-only e revisões completas via `OwnershipProjectionRevision`/`VehicleOwnership`. Suporta múltiplos co-owners; percentagens não são presumidas.
- **Acesso:** `VehicleAccessGrant` com destinatário user/workshop, scopes normalizados, tempo/revogação e auditoria; membership e permissions individuais continuam obrigatórias para actuar em nome de oficina.
- **Histórico global:** `VehicleMaintenanceEvent` e itens-snapshot imutáveis, com proveniência de oficina/order/actor e publicação PostgreSQL coordenada com `OutboxMessage`/`DocumentGenerationJob`.
- **Documentos:** documentos com versions binárias imutáveis, associations explicitamente tipadas e classificação de confidencialidade. PDF, estimate, approval, comprovativo de pagamento e factura fiscal são conceitos separados.

## Invariantes

1. Customer não é User nem VehicleOwner; associação administrativa a veículo não prova ownership.
2. Matrícula é identificador temporal por jurisdição, nunca chave permanente; VIN pode não existir ou estar em conflito.
3. Dados administrativos e operacionais da oficina são tenant-scoped; constraints compostas e RLS complementam autorização Nest.
4. Ownership/decision, Estimate approvals, maintenance history e correction decisions são append-only; projecções correntes são reconstruíveis e não expõem revisões parciais.
5. Estimate não autoriza por si só: cada alocação/WorkExecutionItem referencia authority e aprovação exactas; quantidades executadas + reservadas não excedem o limite.
6. Order só publica snapshot de trabalho realmente executado; uma source order cria no máximo um event idempotente.
7. Correction cria proposta e decisions separadas; não altera conteúdo original publicado.
8. Grant de workshop nunca elimina necessidade de membership/permission individual.
9. Public QR usa token digest revogável e só pode mostrar projection allow-listed se política for aprovada.

O fluxo operacional está em [workflow.md](./workflow.md); as propostas de acesso e multi-tenancy em [access-control-model.md](./access-control-model.md) e [multi-tenancy-and-vehicle-history.md](./multi-tenancy-and-vehicle-history.md). Decisões em aberto constam em [product-decisions-pending.md](./decisions/product-decisions-pending.md).
