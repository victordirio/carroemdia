# Fluxo operacional proposto de uma ordem de serviço

Este fluxo concretiza o [modelo conceptual v1.2](./data-model-v1.2.md). Co-propriedade, evidência/canais de aprovação e regras comerciais continuam pendentes em [product-decisions-pending.md](./decisions/product-decisions-pending.md).

## 1. Recepção

1. Funcionário autenticado resolve membership e permission na oficina activa.
2. Cria `WorkOrder` tenant-owned, associada a `Vehicle` global e opcionalmente a `Customer` e `WorkshopBranch` da mesma oficina.
3. Cria `WorkOrderParty` para identificar cliente, owner ou contacto externo, sem presumir que algum é pagador ou aprovador. `VehicleReception` guarda reclamação, estado de entrada e leitura de odómetro; leituras anteriores são preservadas.
4. Apêndice de `WorkOrderStatusHistory` regista transição, actor, razão, timestamp e request id na mesma transacção da mudança de estado.

## 2. Diagnóstico e proposta

1. `Diagnosis` guarda achados e recomendações.
2. Oficina cria `Estimate` versionado e `EstimateItem` com descrição, quantidades, valores, imposto e moeda como snapshot.
3. Rascunho pode ser alterado; versão emitida não. Alteração após emissão cria versão nova e marca anterior superseded/withdrawn segundo regra de processo.
4. Emissão regista versão/conteúdo exacto mostrado e, se necessário, `DocumentVersion` imutável.

## 3. Aprovação

1. `WorkOrderAuthorisedContact` explicita capability, validade e evidência da pessoa autorizada; customer, titular e pagador não ganham autoridade de aprovação implicitamente.
2. `EstimateApprovalBatch` guarda o actor/contacto autorizado, canal, evidence, digest do conteúdo exacto e versão. A authority tem de estar válida no instante da decisão.
3. `EstimateApproval` regista decisão e quantidade total autorizada por item/scope. Aprovação integral gera decisão explícita para cada item; parcial explicita item e quantidade. Ausência de decisão significa não autorizado.
4. Rejeição, retirada e decisão posterior acrescentam novos registos; não sobrescrevem approval/evidence anteriores. Nova versão exige novas decisões; aprovação antiga não se propaga. Retirada limita novo trabalho, sem invalidar factos executados nem ignorar reservas activas.

## 4. Execução

1. Só se inicia item com approval válida para o mesmo EstimateItem/version/order/scope/tenant.
2. Antes de começar, cria-se `WorkExecutionAllocation` sob lock/CAS da autorização corrente do scope; executado + allocations activas não excede quantidade total autorizada.
3. `WorkExecution` identifica sessão e branch; `WorkExecutionParticipant` liga cada mecânico/técnico a `WorkshopStaff`, independentemente de ter User/login.
4. `WorkExecutionItem` é facto imutável da quantidade realmente realizada e referencia allocation, scope e approval exactos. Execução parcial é permitida; conclusão converte reserva e grava factos na mesma transacção, libertando o não executado.
5. Fotografias, notas e evidências são Documents com association table explícita e classification; upload não torna conteúdo público.
6. Catálogos de WorkshopService/WorkshopPart e stock não são pressupostos: execução preserva snapshot. Inventário só deduz stock quando esse módulo for aprovado/implementado.

## 5. Inspecção, fecho e snapshot

1. `FinalInspection` regista resultado, actor, medições e evidence; falha exige estado/retrabalho aprovado pelo domínio.
2. Fecho verifica transitions, approvals efectivas, itens de execução, odómetro e inspecção.
3. A transacção grava estado actual e `WorkOrderStatusHistory`; em caso de falha, rollback integral.
4. Order rejeitada/cancelada ou sem trabalhos executados não gera manutenção concluída. Trabalhos executados parcialmente representam apenas itens efectivamente concluídos/autorizados.

## 6. Publicação no histórico universal

1. Em transacção tenant-scoped, validar origem e actor; gerar snapshot imutável a partir da execução real, não do orçamento.
2. Criar um `VehicleMaintenanceEvent` global e `MaintenanceEventItem`, com veículo, workshop, source order, actor, data, odómetro, diagnóstico, serviços, peças, valores e referências a evidências.
3. Unique (`origin_workshop_id`,`source_work_order_id`) torna publicação idempotente sob retries/concorrência. Segundo pedido devolve o mesmo event; conteúdo divergente vai para correction, não overwrite.
4. Inserir audit, `OutboxMessage` e `DocumentGenerationJob` na mesma transacção que event/itens. A unique source order torna retry idempotente.
5. Worker com lease processa outbox/job; `DocumentVersion` conserva bytes, hash, renderer/template e snapshot digest exactos. Falhas têm retry/backoff/dead-letter e não anunciam PDF pronto; publicação do evento não depende do storage. Se o produto exigir gate até PDF, aplica-se projection explícita conforme PD-16.
6. QR/histórico público consulta apenas projection allow-listed se a política e consentimento forem aprovados; não serializa event ou documento privado.

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> RECEIVED
  RECEIVED --> DIAGNOSIS
  DIAGNOSIS --> AWAITING_APPROVAL
  AWAITING_APPROVAL --> APPROVED: todos itens necessários aprovados
  AWAITING_APPROVAL --> IN_PROGRESS: aprovação parcial e itens autorizados
  APPROVED --> IN_PROGRESS
  IN_PROGRESS --> FINAL_CHECK
  FINAL_CHECK --> IN_PROGRESS: retrabalho registado
  FINAL_CHECK --> COMPLETED: validação aceite
  COMPLETED --> DELIVERED
  AWAITING_APPROVAL --> REJECTED
  DRAFT --> CANCELLED
  RECEIVED --> CANCELLED
  DIAGNOSIS --> CANCELLED
  IN_PROGRESS --> ON_HOLD
  ON_HOLD --> IN_PROGRESS
```

Estados representam a projecção corrente da order; cada mudança tem evento append-only em `WorkOrderStatusHistory`. A máquina precisa de transitions explicitamente autorizadas, regras de cancelamento após execução e representação de approvals parciais. O diagrama não constitui decisão final sobre esses casos.

## Separação documental/financeira

- **Estimate:** proposta de serviços/peças e valores; não prova pagamento nem é factura fiscal.
- **EstimateApproval:** decisão de autorização do cliente/representante sobre items de uma versão.
- **Payment:** futuro registo de cobrança/liquidação/reembolso, separado.
- **Invoice:** futuro documento fiscal, sujeito a jurisdição, numeração e retenção.
- **Technical report:** snapshot técnico imutável de work executado, não factura fiscal.
- **Evidence:** documentação/fotografia associada explicitamente a order, vehicle, inspection, execution ou history event com política própria.
