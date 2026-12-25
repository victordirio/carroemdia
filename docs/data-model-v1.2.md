# Modelo conceptual e lógico v1.2

**Estado:** proposta para revisão; não é schema SQL nem migration. Drizzle e as decisões comerciais/jurídicas continuam pendentes de aprovação. O modelo v1.1 está preservado em [data-model-v1.md](./data-model-v1.md); esta versão torna explícitas as invariantes relacionais e transaccionais que faltavam.

Documentos de apoio: [decisões pendentes](./decisions/product-decisions-pending.md), [multi-tenancy e histórico](./multi-tenancy-and-vehicle-history.md) e [estratégia de testes](./persistence-testing-strategy.md).

## 1. Princípios e classes de estado

1. `Workshop` é o tenant dos dados administrativos e operacionais. `User`, `Customer`, `VehicleOwner` e `Vehicle` são identidades distintas.
2. `Vehicle` é global e duradouro. Uma ordem pertence à oficina que a abriu; uma intervenção publicada pertence ao veículo e preserva a oficina e a ordem de origem.
3. Factos, decisões, evidências emitidas, eventos de histórico e auditoria são append-only. Correcções acrescentam propostas/decisões; não reescrevem o original.
4. Projecções são reconstruíveis e nunca substituem o ledger. Uma revisão publicada é completa; readers não observam conjuntos parciais.
5. IDs são UUID; timestamps são `timestamptz` UTC; dinheiro usa decimal exacto e moeda; quantidades têm unidade explícita.
6. Todas as tabelas tenant-owned e respectivas associações incluem `workshop_id`. FKs compostas impedem relações cruzadas entre oficinas.
7. Colunas/tabelas tipadas guardam identidade, autorização e integridade. JSON versionado pode guardar snapshots/payloads, não substitui relações ou constraints.
8. Nenhuma entidade deste documento aprova automaticamente uma política comercial, jurídica, de retenção ou de acesso.
9. Actor fields são FKs tipadas (`user_id`, ou membership/staff composta no tenant), nunca `actor_type + actor_id` sem FK. Acções automatizadas usam identidade/código de serviço controlado e auditado, separado de actores humanos.

| Classe | Exemplos | Regra |
|---|---|---|
| Factos imutáveis | Claims e decisões de identificadores/especificações/propriedade; eventos de propriedade; approvals; execuções concluídas; intervenções e itens publicados; propostas/decisões de correcção; leituras de odómetro; versões de documentos; auditoria | Runtime não actualiza nem elimina. Uma correcção é um novo registo ligado ao original. |
| Projecções reconstruíveis | `VehicleIdentifierCurrent`, `VehicleSpecificationCurrent`, revisões/composição de titulares, autorização corrente por work scope, estado da ordem/correcção, estado de publicação do documento | Actualizam-se transaccionalmente ou por troca atómica de revisão; guardar watermark/hash de origem. |
| Processos mutáveis | Rascunhos, alocações de execução, `OutboxMessage`, `DocumentGenerationJob` | Estados limitados e auditados; leases podem expirar e ser retomadas. Nunca representam prova de trabalho executado. |

## 2. Diagrama consolidado

Os códigos `Rxx` identificam associações que são todas auditadas na matriz da secção 12. Associações adicionais a documentos são tipadas e enumeradas na secção 9.

```mermaid
erDiagram
  USER ||--o{ WORKSHOP_MEMBERSHIP : R01
  WORKSHOP ||--o{ WORKSHOP_MEMBERSHIP : R02
  WORKSHOP ||--o{ ROLE : R03
  ROLE_TEMPLATE ||--o{ ROLE : R74
  WORKSHOP_MEMBERSHIP ||--o{ WORKSHOP_MEMBERSHIP_ROLE : R04
  ROLE ||--o{ WORKSHOP_MEMBERSHIP_ROLE : R05
  WORKSHOP_MEMBERSHIP_ROLE ||--o{ WORKSHOP_MEMBERSHIP_ROLE_AUDIT : R96
  ROLE ||--o{ ROLE_PERMISSION : R06
  PERMISSION ||--o{ ROLE_PERMISSION : R07
  WORKSHOP ||--o{ CUSTOMER : R08
  CUSTOMER ||--o{ CUSTOMER_CONTACT : R09
  WORKSHOP ||--o{ WORKSHOP_STAFF : R10
  WORKSHOP_MEMBERSHIP o|--o| WORKSHOP_STAFF : R11
  WORKSHOP ||--o{ WORKSHOP_BRANCH : R94
  USER o|--o| VEHICLE_OWNER : R86

  VEHICLE ||--o{ VEHICLE_IDENTIFIER : R12
  VEHICLE_IDENTIFIER ||--o{ VEHICLE_IDENTIFIER_DECISION : R13
  VEHICLE ||--o{ VEHICLE_IDENTIFIER_CURRENT : R14
  VEHICLE_IDENTIFIER ||--o| VEHICLE_IDENTIFIER_CURRENT : R100
  VEHICLE_IDENTIFIER_DECISION o|--o| VEHICLE_IDENTIFIER_CURRENT : R101
  VEHICLE ||--o{ VEHICLE_SPECIFICATION : R15
  VEHICLE_SPECIFICATION ||--o{ VEHICLE_SPECIFICATION_DECISION : R16
  VEHICLE ||--o| VEHICLE_SPECIFICATION_CURRENT : R17
  VEHICLE_SPECIFICATION ||--o| VEHICLE_SPECIFICATION_CURRENT : R18
  VEHICLE_SPECIFICATION_DECISION o|--o| VEHICLE_SPECIFICATION_CURRENT : R102
  VEHICLE ||--o{ VEHICLE_OWNERSHIP_HISTORY : R19
  VEHICLE_OWNERSHIP_HISTORY ||--o{ VEHICLE_OWNERSHIP_DECISION : R20
  VEHICLE_OWNERSHIP_HISTORY ||--o{ VEHICLE_OWNERSHIP_EVENT_PARTY : R21
  VEHICLE_OWNER ||--o{ VEHICLE_OWNERSHIP_EVENT_PARTY : R22
  VEHICLE_OWNERSHIP_HISTORY ||--o{ VEHICLE_OWNERSHIP_CORRECTION : R23
  VEHICLE_OWNERSHIP_CORRECTION ||--o{ VEHICLE_OWNERSHIP_CORRECTION_DECISION : R24
  VEHICLE ||--o{ OWNERSHIP_PROJECTION_REVISION : R25
  OWNERSHIP_PROJECTION_REVISION ||--o{ VEHICLE_OWNERSHIP : R26
  VEHICLE_OWNER ||--o{ VEHICLE_OWNERSHIP : R27
  OWNERSHIP_PROJECTION_REVISION ||--o| OWNERSHIP_PROJECTION_CURRENT : R28
  VEHICLE ||--o| OWNERSHIP_PROJECTION_CURRENT : R29
  VEHICLE ||--o{ VEHICLE_ACCESS_GRANT : R30
  WORKSHOP o|--o{ VEHICLE_ACCESS_GRANT : R87
  USER o|--o{ VEHICLE_ACCESS_GRANT : R88
  VEHICLE_OWNER ||--o{ VEHICLE_ACCESS_GRANT : R89
  VEHICLE_ACCESS_GRANT ||--o{ VEHICLE_ACCESS_GRANT_AUDIT : R95
  VEHICLE_ACCESS_GRANT ||--o{ VEHICLE_ACCESS_GRANT_SCOPE : R31
  ACCESS_SCOPE ||--o{ VEHICLE_ACCESS_GRANT_SCOPE : R32

  WORKSHOP ||--o{ WORK_ORDER : R33
  WORKSHOP_BRANCH o|--o{ WORK_ORDER : R34
  VEHICLE ||--o{ WORK_ORDER : R35
  CUSTOMER o|--o{ WORK_ORDER : R77
  WORK_ORDER ||--|{ WORK_ORDER_STATUS_HISTORY : R36
  WORK_ORDER ||--o{ WORK_ORDER_PARTY : R37
  CUSTOMER o|--o{ WORK_ORDER_PARTY : R78
  CUSTOMER_CONTACT o|--o{ WORK_ORDER_PARTY : R79
  VEHICLE_OWNER o|--o{ WORK_ORDER_PARTY : R80
  WORK_ORDER_PARTY ||--o{ WORK_ORDER_AUTHORISED_CONTACT : R38
  WORK_ORDER_AUTHORISED_CONTACT ||--o{ WORK_ORDER_AUTHORISED_CONTACT_EVENT : R97
  WORK_ORDER_PARTY ||--o{ WORK_ORDER_AUTHORISED_CONTACT : R81
  WORK_ORDER ||--o{ ESTIMATE : R39
  WORK_ORDER ||--o| WORK_ORDER_ESTIMATE_CURRENT : R103
  ESTIMATE ||--o| WORK_ORDER_ESTIMATE_CURRENT : R104
  ESTIMATE_LIFECYCLE_EVENT ||--o| WORK_ORDER_ESTIMATE_CURRENT : R105
  ESTIMATE ||--o{ ESTIMATE_ITEM : R40
  WORK_ORDER_WORK_SCOPE ||--o{ ESTIMATE_ITEM : R41
  ESTIMATE ||--o{ ESTIMATE_APPROVAL_BATCH : R42
  WORK_ORDER_AUTHORISED_CONTACT ||--o{ ESTIMATE_APPROVAL_BATCH : R43
  ESTIMATE_APPROVAL_BATCH ||--|{ ESTIMATE_APPROVAL : R44
  DOCUMENT_VERSION o|--o{ ESTIMATE_APPROVAL_BATCH : R82
  ESTIMATE_ITEM ||--o{ ESTIMATE_APPROVAL : R45
  WORK_ORDER ||--o{ WORK_ORDER_WORK_SCOPE : R46
  WORK_ORDER_WORK_SCOPE ||--o| WORK_ORDER_SCOPE_AUTHORIZATION : R47
  ESTIMATE_APPROVAL o|--o| WORK_ORDER_SCOPE_AUTHORIZATION : R98
  WORK_ORDER ||--o{ WORK_EXECUTION : R48
  WORK_ORDER_SCOPE_AUTHORIZATION ||--o{ WORK_EXECUTION_ALLOCATION : R75
  ESTIMATE_APPROVAL ||--o{ WORK_EXECUTION_ALLOCATION : R76
  WORK_EXECUTION ||--o{ WORK_EXECUTION_ALLOCATION : R49
  WORK_EXECUTION_ALLOCATION ||--|{ WORK_EXECUTION_ALLOCATION_EVENT : R50
  WORK_EXECUTION_ALLOCATION ||--o{ WORK_EXECUTION_ITEM : R51
  ESTIMATE_APPROVAL ||--o{ WORK_EXECUTION_ITEM : R52
  WORK_EXECUTION ||--o{ WORK_EXECUTION_PARTICIPANT : R53
  WORKSHOP_STAFF ||--o{ WORK_EXECUTION_PARTICIPANT : R54

  VEHICLE ||--o{ VEHICLE_MAINTENANCE_EVENT : R55
  WORKSHOP ||--o{ VEHICLE_MAINTENANCE_EVENT : R83
  WORKSHOP_MEMBERSHIP ||--o{ VEHICLE_MAINTENANCE_EVENT : R84
  USER ||--o{ VEHICLE_MAINTENANCE_EVENT : R85
  WORK_ORDER ||--o| VEHICLE_MAINTENANCE_EVENT : R56
  VEHICLE_MAINTENANCE_EVENT ||--|{ MAINTENANCE_EVENT_ITEM : R57
  VEHICLE_MAINTENANCE_EVENT ||--|{ OUTBOX_MESSAGE : R58
  OUTBOX_MESSAGE ||--|| DOCUMENT_GENERATION_JOB : R59
  DOCUMENT ||--o{ DOCUMENT_GENERATION_JOB : R99
  DOCUMENT_GENERATION_JOB ||--o| DOCUMENT_VERSION : R60
  DOCUMENT_GENERATION_JOB ||--o{ DOCUMENT_GENERATION_ATTEMPT : R93
  VEHICLE_MAINTENANCE_EVENT ||--o{ MAINTENANCE_CORRECTION : R61
  MAINTENANCE_CORRECTION ||--o{ MAINTENANCE_CORRECTION_DECISION : R62
  VEHICLE ||--o{ VEHICLE_HISTORY_AUDIT : R63
  VEHICLE_MAINTENANCE_EVENT o|--o{ VEHICLE_HISTORY_AUDIT : R64

  DOCUMENT ||--o{ DOCUMENT_VERSION : R65
  DOCUMENT_VERSION ||--|| MEDIA_ASSET : R66
  DOCUMENT ||--o{ DOCUMENT_WORK_ORDER : R67
  DOCUMENT ||--o{ DOCUMENT_VEHICLE : R68
  DOCUMENT ||--o{ DOCUMENT_EXECUTION : R69
  DOCUMENT ||--o{ DOCUMENT_MAINTENANCE_EVENT : R70
  DOCUMENT ||--o{ DOCUMENT_CORRECTION : R71
  DOCUMENT ||--o{ DOCUMENT_APPROVAL_BATCH : R72
  WORKSHOP o|--o{ DOCUMENT : R90
  WORKSHOP o|--o{ DOCUMENT : R92
  VEHICLE_OWNER o|--o{ DOCUMENT : R91
  VEHICLE ||--o{ QR_ACCESS_TOKEN : R73
```

`WORKSHOP_BRANCH` may be absent from an order, but an order's branch must belong to its workshop. `WORKSHOP_STAFF` can exist without a login; if linked to a membership, that membership must be for the same workshop. In an ER diagram, optional endpoints express zero-or-one/zero-or-many; exact composite keys, optionality and delete policy are defined below.

## 3. Identidade, papéis e fronteiras tenant

| Entidade | Responsabilidade e integridade |
|---|---|
| `User` | Identidade de login; não é Customer nem prova de ownership. |
| `Workshop` | Organização/tenant e raiz dos dados operacionais. Desactivar, não apagar, após utilização. |
| `WorkshopMembership` | (`workshop_id`,`user_id`) unique; estado, convite/activação/revogação e datas. O estado activo é condição necessária, nunca permissão suficiente. |
| `RoleTemplate` | Catálogo global versionado de roles base; não é atribuível a membership. |
| `Role` | Instância sempre tenant-owned: unique (`workshop_id`,`id`), nome/código scoped à oficina, estado e FK opcional a `RoleTemplate`. Roles base vêm de templates globais copiados; roles custom não têm template se essa opção for aprovada. |
| `Permission` | Catálogo global imutável de capabilities. |
| `RolePermission` | Associação da role da oficina a permission global, unique (`workshop_id`,`role_id`,`permission_id`). Não permite role elevar permissões acima das capabilities do actor que a administra. |
| `WorkshopMembershipRole` | Associação N:N membership-role, tenant-safe. Tem `assigned_at`, `assigned_by_membership_id`, validade e revogação auditável. Uma membership pode ter várias roles; revogação/inactividade da membership torna todas ineficazes sem apagar atribuições. Duplicados activos são proibidos. |
| `WorkshopMembershipRoleAudit` | Ledger append-only de atribuição, alteração e revogação; actor, instante, motivo e request id. A linha de associação é estado corrente, nunca prova histórica isolada. |
| `Customer`, `CustomerContact` | Dados administrativos privados da oficina; FKs compostas por `workshop_id`. Não criam `VehicleOwner`, login ou autoridade para aprovar automaticamente. |
| `WorkshopBranch` | Local tenant-owned, código/nome unique por oficina; arquivar, não apagar quando referenciado. |
| `WorkshopStaff` | Pessoa operacional, podendo não ter User; FK opcional a `WorkshopMembership` da mesma oficina, no máximo um perfil ligado a cada membership e vice-versa. Execuções históricas preservam o perfil mesmo após desligamento. |

**Regra tenant-safe comum:** tabelas tenant-owned têm PK (ou candidate key) `(workshop_id,id)`. Toda FK entre elas inclui `workshop_id`. Atribuições de role, permission e staff nunca usam apenas UUID. Role templates e permissions são globais de leitura controlada; cópias/customizações de roles são sempre da oficina.

## 4. Veículo, identificadores e especificação

### Identificadores

`VehicleIdentifier` é um claim imutável com `vehicle_id`, tipo, valor original, valor normalizado, jurisdição, fonte, actor, validade efectiva e instante de registo. `VehicleIdentifierDecision` é append-only e identifica claim, `decision_sequence` monotónico por claim (unique), outcome (`VERIFIED`, `REJECTED`, `CONFLICT`, `REVOKED`), actor/reviewer, razão, evidência, timestamp e decisão precedente quando aplicável.

`VehicleIdentifierCurrent` é uma projecção substituível, uma linha por claim e veículo, com o estado corrente, decisão final aplicada opcional (um claim ainda não decidido pode permanecer declarado), intervalo efectivo e watermark/revision do stream. É reconstruída deterministamente a partir de claims e decisões ordenadas por sequência persistida; `effective_at` define validade de negócio, não substitui a ordem de registo/decisão. Decisão concorrente serializa por chave canónica do identificador. Conflitos mantêm claims e decisões; nunca fazem merge automático de veículos.

- VIN/chassis preserva valor original. Para VIN standard, validação/formato e normalização são determinísticos; valores antigos/não standard podem permanecer `UNVERIFIED`.
- A projecção tem índice unique parcial global para VIN normalizado cuja decisão efectiva é `VERIFIED` e estado é corrente. Há no máximo um VIN verificado corrente por valor. Também se recomenda no máximo um VIN verificado corrente por veículo; excepções exigem decisão explícita.
- Se dois veículos tentarem confirmar o mesmo VIN, a constraint final impede o segundo estado verificado. A transacção regista `CONFLICT` no claim concorrente e mantém o primeiro sem alteração; o caso não pode terminar como erro oculto nem criar associação automática. A verificação consulta/serializa a chave normalizada e usa a constraint como última defesa contra corrida.
- Matrícula é temporal e scoped por jurisdição. Não há unique global nem unicidade histórica; normalização e eventual unique por jurisdição/intervalo dependem de política local. Reutilização não funde veículos.

### Especificação técnica

`VehicleSpecification` é claim imutável de marca, modelo, versão/trim, ano, motorização/código, cilindrada e unidade, combustível, transmissão, categoria, carroçaria, potência/unidade, mercado, fonte, declarante, confiança e `valid_from`/`recorded_at`. `VehicleSpecificationDecision` acrescenta `decision_sequence` unique por claim, verificação/rejeição/correcção com actor, razão, evidence e referência ao claim substituído. Valores declarados não são promovidos a verificados por edição.

`VehicleSpecificationCurrent` tem no máximo uma linha por veículo, selecciona claim e decisão válidos (decision pode ser nula para claim ainda declarado), guarda revisão/watermark e actualiza-se na mesma transacção da decisão. FKs compostas incluem claim e, quando presente, a decisão escolhida e garantem que pertencem ao mesmo veículo. Um rebuild escolhe pelo reducer versionado e determinístico; claim sem decisão aceite não substitui especificação verificada. Catálogos locais de marca/modelo/alias são opcionais e nunca pré-requisito; texto declarado mantém-se mesmo sem match externo.

## 5. Ledger e projecção de propriedade

`VehicleOwner` é perfil privado de pessoa/organização. A ligação opcional a `User` requer verificação. `VehicleOwnershipHistory` é ledger append-only: claim, início/fim, transferência, co-propriedade, disputa, resolução, recuperação ou correcção; inclui `vehicle_sequence` monotónico, `recorded_at`, `effective_at`, actor, request/idempotency key e evidência/referência. Cada evento tem parties em `VehicleOwnershipEventParty` (claimant, titular, transferor, transferee, co-owner, disputed party ou representative), com FKs reais para VehicleOwner.

`VehicleOwnershipDecision` é append-only e referencia evento e revisão anterior; `decision_sequence` é monotónico/unique por evento. Outcome, actor, razão, timestamp e evidência são preservados. `VehicleOwnershipCorrection` guarda evento alvo, conteúdo anterior exacto/referência/hash, proposta correctiva, proponente e razão. `VehicleOwnershipCorrectionDecision` guarda cada decisão separada, sequência unique por proposta, actor, razão e instante. Apenas decisão aceite entra no reducer; o evento/correcção original permanece.

| Projecção | Campos/chaves | Semântica |
|---|---|---|
| `OwnershipProjectionRevision` | `(vehicle_id, revision_no)`, `input_vehicle_sequence`, `effective_as_of`, `composition_state`, quantidade de titulares, hash do input/output e `created_at` | Uma revisão pronta representa **a composição completa** àquele corte. `composition_state` distingue estado sem titular reconhecido, válido, pendente ou disputado. Revisões prontas são imutáveis. |
| `VehicleOwnership` | `(vehicle_id, revision_no, vehicle_owner_id)`, modalidade, base de quota, valor exacto opcional, `valid_from`, evento/decisão de origem | Conjunto completo dos titulares reconhecidos naquela revisão; não é uma linha delta. N titulares simultâneos são permitidos. |
| `OwnershipProjectionCurrent` | PK `vehicle_id`, FK `(vehicle_id,revision_no)` para revisão pronta, `updated_at` | Ponteiro único para a revisão actualmente servida. |

### Construção e invariantes transaccionais

1. Mutação de ledger e decisão bloqueia a raiz `Vehicle` (ou mecanismo serializável equivalente), atribui `vehicle_sequence` e calcula a revisão sobre um corte consistente. Ordenação do reducer é total e documentada: `effective_at`, sequência do evento, sequência da decisão e ID estável como desempate. Backdating recalcula desde o primeiro instante afectado; conflito não aceite não entra na composição.
2. O comando constrói **todas** as linhas de uma nova composição; valida actor, decisões, datas, proprietários distintos e regras de quotas; guarda header, composição e troca do ponteiro na mesma transacção. Falha/rollback não altera o ponteiro anterior. Em rebuild assíncrono, qualquer composição staged permanece invisível até validação e compare-and-swap do watermark; se o ledger avançou, descarta/recalcula.
3. Leitores fazem join ao `OwnershipProjectionCurrent` e à revisão apontada; nunca consultam linhas de revisões staged. FKs compostas garantem que revision, veículo e owner correspondem.
4. Para quota percentual, todas as linhas da composição usam a mesma base, cada quota é positiva e a soma é exactamente 100% na escala decimal fixa aprovada; não usar ponto flutuante nem tolerância implícita. Precisão/escala, arredondamento e se quota é obrigatória continuam pendentes. Sem quota, todas as linhas usam modalidade não repartida e quota nula; mistura de bases é inválida.
5. Alterações à composição completa são uma única revisão; constraint trigger diferido ou comando transaccional validado impede publicação de conjunto vazio/parcial ou soma inconsistente. Não impor um único titular simultâneo. Regras de períodos efectivos e de copropriedade ainda requerem aprovação.

Períodos efectivos são semiabertos e `valid_to > valid_from`. Um mesmo titular não pode ter períodos efectivos aceites sobrepostos no mesmo veículo; períodos de titulares diferentes podem sobrepor-se quando representam copropriedade. Conflitos/disputas não são convertidos em titularidade efectiva até decisão. O período histórico é derivado do ledger e das decisões; a revisão actual contém apenas a composição do seu `effective_as_of`.

## 6. Grants de acesso ao veículo

`VehicleAccessGrant` é envelope imutável com exactamente um destinatário (`grantee_workshop_id` ou `grantee_user_id`), concedente verificado, `starts_at`, expiração opcional e criação. `AccessScope` é catálogo versionado; `VehicleAccessGrantScope` normaliza scopes e tem unique (`grant_id`,`scope_id`), intervalos `[starts_at, expires_at)` se aprovados. Revogação/uso sensível são eventos append-only de `VehicleAccessGrantAudit`; estado efectivo deriva dos eventos e do relógio.

Um grant para oficina continua a exigir membership activa e permission do funcionário em **cada operação**. Inactividade/revogação da membership bloqueia o actor em contexto da oficina, sem apagar grant ou histórico. Grant individual não dá permissões administrativas. Transferência não revoga silenciosamente: efeitos por concedente/co-owner dependem de PD-05. FK ao veículo usa RESTRICT; scopes grants e auditoria não são apagados em cascata.

## 7. Ordem, autoridade comercial, orçamento e execução

### Partes e autorização

`WorkOrder` é tenant-owned e aponta para `Vehicle` global, Customer opcional e Branch opcional do mesmo workshop. `WorkOrderParty` associa à ordem uma parte tipada (`CUSTOMER`, `CUSTOMER_CONTACT`, `VEHICLE_OWNER` ou `EXTERNAL`), com exactly-one FK para identidade aplicável; `EXTERNAL` guarda apenas snapshot mínimo de contacto, sem identidade reutilizável implícita. FKs compostas garantem que Customer/Contact pertencem à oficina e que o owner é global. A mesma pessoa pode ter mais de uma função, mas cada vínculo é explícito.

`WorkOrderAuthorisedContact` referencia a parte autorizada (`subject_work_order_party_id`) e a parte que concede a authority (`granted_by_work_order_party_id`); ambas são `WorkOrderParty` da mesma ordem e podem ser a mesma parte quando aplicável. Define capability (`APPROVE_ESTIMATE`, `RESPONSIBLE_FOR_PAYMENT`, `RECEIVE_UPDATES`, `RECEIVE_VEHICLE`), validade `[valid_from, valid_to)`, estado/revogação e evidência. `WorkOrderAuthorisedContactEvent` guarda concessão/alteração/revogação append-only, actor User tipado e membership opcional quando registado por funcionário; estado efectivo deriva do envelope e dos eventos. Proprietário, cliente, pagador e aprovador são papéis independentes; nenhuma dessas identidades herda as demais. A validade e authority são verificadas no instante da aprovação, não apenas ao criar a ordem.

`EstimateApprovalBatch` guarda versão exacta do estimate, digest do conteúdo exibido, canal, instante, evidência/`DocumentVersion`, comando idempotente e `WorkOrderAuthorisedContact` com authority de aprovação. `recorded_by_membership_id` identifica o funcionário que registou; se a acção for digital, o actor autenticado também fica ligado. Batch não prova por si identidade legal fora do mecanismo aprovado. Decisões por item são append-only em `EstimateApproval`; ausência de decisão é não autorizado. Documenta-se separadamente autoridade do pagador e consentimento do aprovador.

### Quantidade e execução

| Entidade | Papel / regras |
|---|---|
| `Estimate` / `EstimateItem` | Versão emitida imutável, moeda, totais, descrição/preço/quantidade/unidade e linhas. `EstimateItem` aponta a `WorkOrderWorkScope` estável para comparar versões do mesmo trabalho; mudar unidade requer conversão explícita ou novo scope. |
| `WorkOrderEstimateCurrent` | No máximo uma linha por ordem; aponta ao estimate emitido activo e ao último `EstimateLifecycleEvent` aplicado. Actualizado atomicamente em emissão/substituição/retirada; sem ponteiro activo, nenhum item pode receber autorização nova. |
| `EstimateApproval` | Decisão imutável para item exacto, outcome e `authorised_total_quantity` (0 para rejeição; no máximo a quantidade proposta), batch e timestamp. Aprovação parcial por quantidade é explícita. Novo estimate não herda approval. |
| `WorkOrderScopeAuthorization` | Projecção corrente por scope: limite total autorizado na unidade do scope, aprovação/batch efectivos, revisão e watermark. Limite é total para a ordem, não incremento por versão. Rebuild percorre decisões efectivas apenas da versão apontada por `WorkOrderEstimateCurrent`; retirar trabalho limita futuras alocações, sem apagar quantidades já executadas. |
| `WorkExecution` | Sessão de execução, order, branch, períodos e responsável/supervisor. |
| `WorkExecutionAllocation` | Reserva processual antes de iniciar trabalho, quantidade/unidade, scope, execution, approval exacta, estado e idempotency key. Criação bloqueia a linha de autorização do scope; soma executada + reservas activas não pode exceder limite. Libertar reserva só com transição auditada; iniciar não cria ainda facto de execução concluída. |
| `WorkExecutionAllocationEvent` | Histórico append-only de reserva, início, conclusão, libertação e falha; actor, instante, quantidade e razão. Estado corrente da allocation é projecção actualizável. |
| `WorkExecutionItem` | Facto imutável do trabalho/quantidade realmente executada, allocation, scope, approval exacta, unidade, instante, valor e actor. Execução parcial cria factos parciais; soma executada não pode exceder reserva nem autorização total. |
| `WorkExecutionParticipant` | Associação execution–`WorkshopStaff`, papel e intervalo/participação, actor que registou. Pode não haver conta User; FK tenant-safe. |

**Serialização e trabalho adicional:** todo o caminho de reserva, conclusão e alteração de autorização bloqueia a mesma linha `WorkOrderScopeAuthorization` (ou usa compare-and-swap com retry explícito) dentro da transacção. Recalcula `SUM(WorkExecutionItem.quantity)` e reservas activas; valida unidade e `completed + reserved + requested <= authorised_total_quantity`. Concluir converte reserva em factos executados atomicamente; quantidades não realizadas são libertadas. Redução/revogação do limite abaixo de concluído + reservado é recusada; primeiro é necessário resolver reservas em curso. Um novo trabalho exige scope e estimate/version com decisão válida antes da reserva. Ao emitir uma versão que substitui a anterior, scopes nela não aprovados passam a ter limite disponível igual apenas ao que já foi executado; não herdam permissão para trabalho futuro. Reaprovar uma versão pode aumentar o limite total; nunca reinicia quantidade já consumida. Merge/split de scope após execução iniciada requer reconciliação explícita e não pode zerar o consumo.

`WorkOrderStatusHistory`, `EstimateLifecycleEvent` e estados de processos são auditados; os estados correntes são projecções. Branch, customer, staff, scope, estimate, approval, execution, allocations e parties ficam no tenant da mesma ordem. FKs tenant-safe, juntamente com FK composta à combinação `(workshop_id,order_id,vehicle_id)`, impedem misturar ordem, veículo ou oficina.

Um Estimate draft pode ter zero items; transição para `ISSUED` valida que tem pelo menos um item e sela conteúdo/hash. A transição grava `EstimateLifecycleEvent` e troca `WorkOrderEstimateCurrent` na mesma transacção. Só approvals para a versão corrente podem autorizar trabalho. Emissão de versão substituta invalida autorização futura de scopes não reaprovados; a operação falha se isso reduzir algum limite abaixo do executado + reservado. Toda WorkOrder grava o status inicial na criação. Toda allocation grava o evento de criação na mesma transacção; nenhuma linha processual depende de um histórico que só será criado depois.

## 8. Publicação, outbox e geração de PDF

`VehicleMaintenanceEvent` e `MaintenanceEventItem` são snapshot imutável da execução real, não do orçamento. Unique (`origin_workshop_id`,`source_work_order_id`) garante no máximo uma publicação lógica. O commit PostgreSQL que publica grava, na **mesma transacção**, evento/itens, auditoria, shell de `Document`, `OutboxMessage` e `DocumentGenerationJob`; não há chamada a object storage dentro dessa transacção.

| Entidade | Campos/processamento |
|---|---|
| `OutboxMessage` | FK concreta para evento, tipo/versão de mensagem, payload imutável ou referência/hash, chave idempotente unique, estado (`PENDING`, `LEASED`, `RETRY_WAIT`, `DONE`, `DEAD`), tentativas, `available_at`, lease/heartbeat, erro técnico sanitizado e timestamps. Unique por evento+tipo+versão evita job duplicado. |
| `DocumentGenerationJob` | FK unique para mensagem, evento e documento alvo; hash do snapshot, template/renderer version, idempotency key, estado (`QUEUED`, `RUNNING`, `RETRY_WAIT`, `SUCCEEDED`, `DEAD`, `CANCELLED`), tentativas, lease, próxima tentativa, resultado/checksum e versão gerada. |
| `DocumentGenerationAttempt` | Registo append-only por tentativa: início/fim, outcome (`STARTED`, `SUCCEEDED`, `RETRYABLE_FAILURE`, `DEAD`, `ABANDONED`), error code não sensível, object key opaca e checksum quando concluída. Lease expirado pode terminar como `ABANDONED`; tentativa nunca é reescrita. |
| `DocumentVersion` | Imutável; versão exacta do PDF, `MediaAsset`, SHA-256, MIME/tamanho, snapshot digest, renderer/template version, emissor/instante. FK unique opcional ao job gerador. Uma reemissão é outra versão/job, nunca overwrite. |

Worker reclama mensagens por lease (p.ex. `FOR UPDATE SKIP LOCKED`), executa handler idempotente, confirma sucesso em transacção e reprocessa leases expiradas. Retry tem backoff limitado; esgotado o limite fica `DEAD` com alerta/reprocessamento manual auditável, nunca sucesso falso. Uma chave determinística baseada no evento/snapshot/template e verificação de checksum tornam seguro o crash depois do upload e antes do commit. Objectos órfãos são reconciliados/limpos por processo separado, sem apagar versões referenciadas.

O evento e a mensagem existem atomicamente após o commit PostgreSQL; PDF tem ciclo de vida independente e só aparece como disponível quando `DocumentVersion`, hash e associação foram confirmados. Uma falha de storage não duplica evento nem altera snapshot. Se o produto exigir que o evento só fique visível após PDF pronto, deve aplicar-se uma projection de publicação/gate explícita; esse comportamento permanece pendente em PD-16. Não se promete atomicidade distribuída entre PostgreSQL e storage.

## 9. Correcções, documentos, QR e identidade histórica

`MaintenanceCorrection` é proposta append-only que guarda evento alvo, sequência, conteúdo anterior/hash, conteúdo correctivo, razão, proponente e evidência. `MaintenanceCorrectionDecision` é tabela separada com `decision_sequence` monotónico por proposta, cada decisão, actor, motivo, estado e instante. `MaintenanceCorrectionProjection` é um read model reconstruído por proposal e sequência de decisão; por defeito calcula-se na leitura. Se materializado, tem unique por proposal, FK à proposta/última decisão e watermark, troca-se atomicamente e reconstrói-se do ledger. Decisão aceite gera overlay/versionamento auditável, sem mudar evento ou PDF original.

`VehicleHistoryAudit` é append-only, ligado sempre a Vehicle e opcionalmente a evento, com actor, acção e instante. Não guarda tokens nem PII desnecessária.

`Document` tem exactamente um proprietário (`owner_workshop_id`, `owner_vehicle_owner_id` ou `platform_owned=true`, validado por CHECK), origem opcional, classificação (`WORKSHOP_INTERNAL`, `OWNER_PRIVATE`, `HISTORY_RESTRICTED`, `PUBLIC_APPROVED`) e estado. Resource ownership e acesso não são a mesma coisa. `DocumentVersion` e bytes são imutáveis. `MediaAsset` guarda provider/key opaca, hash, tamanho, MIME e estado de scan; não guarda URL pública permanente.

Associações são tabelas concretas, não `entity_type + entity_id`: `DocumentWorkOrder`, `DocumentVehicle`, `DocumentReception`, `DocumentFinalInspection`, `DocumentExecution`, `DocumentMaintenanceEvent`, `DocumentCorrection` e `DocumentApprovalBatch`. Cada uma tem FK real ao documento e target, role do documento e regras tenant/source compatíveis. Uma associação a uma ordem/inspecção não confere autorização de acesso. PDF emitido continua ligado ao `DocumentVersion` exacto e snapshot digest exacto.

`QRAccessToken` armazena digest unique, veículo, actor/criação e expiração; emissão, revogação e rotação são eventos auditáveis append-only. A validade corrente é calculada do envelope e eventos, não de um `revoked_at` sobrescrito; token raw só é entregue uma vez. Uma projection pública allow-listed, se aprovada, não consulta documentos privados e não transforma UUID/QR em autorização geral. Por defeito é DTO calculado a partir de eventos elegíveis/corrections aprovadas; cache materializada, se usada, guarda consent/watermark e invalida-se atomicamente perante alteração relevante.

## 10. Âmbito funcional e documentos distintos

| Entidade/módulo | Previsão |
|---|---|
| `WorkshopBranch`, `WorkshopStaff`, `WorkExecutionParticipant` | Prever desde o núcleo; branch opcional, staff pode não ter login, participação preserva autoria. |
| `WorkshopService`, `WorkshopPart` | Catálogos futuros; a ordem mantém snapshot de descrição/unidade/preço. |
| `Inventory`, `StockMovement` | Futuro ledger de stock/reservas/custos; não inferir stock de execução. |
| `Payment` | Futuro pagamento/reembolso/reconciliação; não inferir pagamento de approval. |
| `Invoice` | Futuro documento fiscal por jurisdição; jamais substituir por Estimate, recibo ou relatório. |

Estimate, aprovação, execução, relatório técnico, comprovativo de pagamento e factura fiscal são conceitos/documentos separados.

## 11. Constraints globais, temporalidade e eliminação

- IDs e candidate keys permitem FKs compostas por tenant e por agregado. Child rows incluem as chaves do pai; validação de domínio não substitui constraints PostgreSQL.
- Intervalos são semiabertos `[valid_from, valid_to)`; quando ambos existem exigir `valid_to > valid_from`. Eventos registam `recorded_at` server-side; tempo efectivo pode ser retroactivo apenas por decisão e rebuild explícitos.
- Histórico, claims, decisões, eventos, approvals, audit, versões e tentativas são `INSERT`-only para runtime. `ON DELETE CASCADE` é proibido nestas relações.
- `RESTRICT` é padrão para dependências históricas/documentais e IDs de origem. Utilizadores, workshops, roles, scopes, owners, vehicles e documentos são desactivados/arquivados, não eliminados após referência. Cascata só pode ser considerada para staging não publicado e não auditável, com especificação explícita.
- Unicidade de membership (`workshop_id,user_id`), roles/permissions/atribuições activas, número de ordem por oficina, sequência por veículo, chave de idempotência e publicação por source order é real, não apenas validação de service.
- VIN: unique parcial global apenas na projecção de claims verificados correntes. Claim não verificado ou conflito pode repetir sem merge. Matrícula é temporal/jurisdicional; não se presume unicidade global ou histórica.
- Quotas: validação transaccional de composição completa e precisão exacta; nunca soma aproximada/ponto flutuante. Escala e arredondamento aguardam PD-01.
- Execution: checks de `quantity > 0`, unidade compatível, limite aprovado, sum de execução/reservas e idempotência são verificados sob lock/serialização do scope. FK aponta para a approval exacta, item/estimate/work order/tenant.
- Approval: `WorkOrderAuthorisedContact` deve ter authority activa de aprovação no instante; `EstimateApprovalBatch` guarda digest/conteúdo e evidência aceites. Cliente/owner/pagador não são intercambiáveis por default.
- Outbox/job: chaves idempotentes únicas; lease e estado com checks; única versão gerada por job; retry não duplica publicação nem substitui PDF anterior.
- Erros de conflito, falha de geração e versões obsoletas devem ser explícitos, auditáveis e retryáveis quando seguro. Não usar fallback que reporte sucesso com artefacto ausente.

## 12. Auditoria de cardinalidades e FKs do diagrama

Todas as associações do diagrama têm FK real (composta quando indicado). `RESTRICT/soft archive` é a política default; as excepções de junções operacionais não apagam factos auditáveis. Cardinalidades são do lado do modelo, não garantem que uma linha de processo esteja completa antes de transição.

| ID | Relação/cardinalidade | FK, unicidade e temporalidade | Eliminação |
|---|---|---|---|
| R01–R02 | User 1:N memberships; Workshop 1:N memberships | `membership.user_id` e `(workshop_id,user_id)`; unique workshop/user | RESTRICT; revogar membership |
| R03 | Workshop 1:N Role | `(workshop_id,role_id)` | RESTRICT; arquivar role |
| R04–R05 | Membership N:N Role via atribuição | FKs `(workshop_id,membership_id)` e `(workshop_id,role_id)`; unique atribuição activa; actor/validade auditados | RESTRICT; revogar atribuição, sem cascade |
| R06–R07 | Role N:N Permission via RolePermission | role tenant-scoped + permission global; unique `(workshop_id,role_id,permission_id)` | RESTRICT; mudança auditada |
| R08–R09 | Workshop 1:N Customer; Customer 1:N Contacts | FKs tenant-safe; customer/contact IDs compostos | RESTRICT; anonimizar/arquivar |
| R10–R11 | Workshop 1:N Staff; Membership 0..1:0..1 Staff | FK workshop composta; membership opcional da mesma oficina; unique ligação dos dois lados | RESTRICT; preservar staff histórico |
| R12–R14 | Vehicle 1:N claims; Claim 1:N decisions; Vehicle 1:N current rows | `vehicle_id`; decision FK ao claim; projection inclui claim/decision/vehicle; unique claim no projection; unique parcial VIN normalizado verificado+corrente | RESTRICT; claims/decisions append-only; projection rebuild |
| R100–R101 | Claim 0..1 current row; Decision 0..1 current row | FK composta à mesma claim/vehicle; decisão seleccionada opcional e limitada à claim; unique por claim no cursor | RESTRICT; projection rebuild |
| R102 | Decision 0..1 current spec row | Decision opcional com FK composta à claim/vehicle seleccionada | RESTRICT; projection rebuild |
| R15–R16 | Vehicle 1:N specification claims; Claim 1:N decisions | FK vehicle e claim; decisão sequenciada | RESTRICT; append-only |
| R17–R18 | Vehicle 0..1 current spec; Claim 0..1 current row | PK `vehicle_id`; FK composta `(vehicle_id,specification_id)`; no máximo uma selecção | RESTRICT; projection rebuild |
| R19–R22 | Vehicle 1:N ownership events; Event 1:N decisions e parties; Owner 1:N event parties | FKs vehicle/event/owner; `vehicle_sequence` unique; tabelas party com role e target FK tipado | RESTRICT; ledger imutável |
| R23–R24 | Event 1:N correction proposals; Proposal 1:N decisions | FK para evento alvo; sequência/idempotency únicos; decisões append-only | RESTRICT; sem cascade |
| R25–R27 | Vehicle 1:N revisions; Revision 1:N titulares; Owner 1:N revisões | `(vehicle_id,revision_no)` unique; composição unique por owner; FK owner real; quota/validade validada antes de READY | RESTRICT; revisões preservadas |
| R28–R29 | Revision 0..1 current pointer; Vehicle 0..1 pointer | uma linha current por vehicle; FK composta à revisão do mesmo vehicle, só revision validada | RESTRICT; trocar ponteiro atomicamente |
| R30–R32 | Vehicle 1:N grants; Grant N:N scopes | destinatário exactly-one; FKs grant/scope; unique `(grant_id,scope_id)`; validade semiaberta e audit de revogação | RESTRICT; revogar, nunca cascade histórico |
| R33–R35 | Workshop 1:N Orders; Branch 0..1:N; Vehicle 1:N | order tem workshop/vehicle; FK branch composto; `UNIQUE(workshop_id,id,vehicle_id)` | RESTRICT; order arquivada |
| R36–R38 | Order 1:N status/parties; Subject Party 1:N authorised contacts | Cada Order começa com pelo menos um status event; FKs compostas à order; party tem exactly-one identity target; authority tem intervalo e capability | RESTRICT; preservar audit |
| R39–R41 | Order 1:N Estimates; Estimate 0..N Items; WorkScope 1:N versioned Items | FKs composta a order; unique estimate version; draft pode estar vazio, emissão exige pelo menos um item; scope mesma order/tenant e unidade comparável | RESTRICT; versões emitidas imutáveis |
| R42–R45 | Estimate 1:N approval batches; Contact 1:N batches; Batch 1:N decisions; Item 1:N decisions | composite FKs garantem mesmo tenant/order/version/item/contact; idempotency command unique; authority válida no instante | RESTRICT; append-only |
| R46–R47 | Order 1:N scopes; Scope 0..1 current authorization | scope unique por order/código; authorization PK/FK scope; revisão/watermark | RESTRICT; projection rebuild |
| R48–R50 | Order 1:N executions; Execution 1:N allocations; Allocation 1:N events | FKs composta; idempotency unique; cada allocation tem evento inicial na mesma transacção; intervalo válido; eventos append-only | RESTRICT; manter audit |
| R51–R52 | Allocation 1:N execution facts; Approval 1:N facts | FKs incluem scope/order/tenant e approval exacta; quantities positivas e soma sob lock | RESTRICT; facts imutáveis |
| R53–R54 | Execution N:N Staff via Participant | FKs `(workshop_id,execution_id)` e `(workshop_id,staff_id)`; unique participação/role conforme regra; intervalo válido | RESTRICT; preservar autoria |
| R55–R57 | Vehicle 1:N Maintenance events; Order 0..1 event; Event 1:N items | FK composta origin workshop/order/vehicle; unique source order; item FK event | RESTRICT; append-only |
| R58–R60 | Event 1:N outbox; Message 1:1 Job; Job 0..1 output version | FK concreta a event; pelo menos PDF job/outbox na publicação; unique idempotency e event/type/version; version/job unique e exigida em SUCCEEDED | RESTRICT; estados retryáveis; bytes imutáveis |
| R61–R62 | Event 1:N corrections; Proposal 1:N decisions | FKs a evento e proposta; decisions append-only | RESTRICT |
| R63–R64 | Vehicle 1:N audit; Event 0..1:N audit | audit sempre vehicle-scoped; event opcional com FK composta ao mesmo vehicle | RESTRICT; append-only |
| R65–R66 | Document 1:N versions; Version 1:1 MediaAsset | version number unique por document; asset unique por version; hash/tamanho/MIME validados | RESTRICT; bytes não substituídos |
| R67–R72 | Document liga a Order, Vehicle, Execution, Event, Correction e ApprovalBatch | tabela de associação separada por target, FKs reais e roles; composição tenant-safe em targets privados; sem FK polimórfica | RESTRICT; associação auditável |
| R73 | Vehicle 1:N QR tokens | FK vehicle; digest unique; validade/revogação; token raw nunca persistido | RESTRICT; revogar/rotacionar |
| R74 | RoleTemplate 0..1:N Role instances | FK opcional ao template/version global; custom role sem template somente se aprovado | RESTRICT; template versionado e arquivado |
| R75–R76 | Scope authorization 1:N allocations; Approval 1:N allocations | Allocation tem FKs tenant/order/scope/auth e à approval exacta; lock/CAS da autorização e idempotency unique | RESTRICT; allocations terminadas permanecem auditáveis |
| R77 | Customer 0..1:N Orders | FK composta (`workshop_id`,`customer_id`); Customer da mesma oficina | RESTRICT; arquivar Customer |
| R78–R80 | Customer, CustomerContact ou VehicleOwner 0..N WorkOrderParties | exactly-one target FK conforme `party_kind`; Customer/Contact da mesma oficina; Contact também FK ao Customer pai | RESTRICT; snapshot externo não é identidade global |
| R81 | Granting Party 1:N concessões de authority | FK composta à parte concessora da mesma WorkOrder; pode ser a mesma parte que recebe authority | RESTRICT; authority expira/revoga, sem cascade |
| R82 | DocumentVersion 0..N approval batches | FK opcional a versão exacta; batch guarda digest e ordem/estimate correspondentes | RESTRICT; versão imutável |
| R83–R85 | Workshop, Membership e User 1:N events de manutenção | Event guarda workshop de origem e actor; membership/user/workshop têm de corresponder à source order; idempotency source order unique | RESTRICT; provenance imutável |
| R86 | User 0..1 VehicleOwner | FK opcional verificada e unique; owner pode não ter conta; identidade não se presume de email | RESTRICT; desligar associação não apaga ledger |
| R87–R89 | Workshop/User como destinatário; VehicleOwner como concedente de grants | Exactly-one entre workshop/user recipient; grantor FK a owner verificado; veículo e concessor auditados | RESTRICT; grant revogado, não eliminado |
| R90–R91 | Workshop/VehicleOwner como owner de Document | CHECK exactly-one entre workshop, owner e `platform_owned`; FKs tipadas e classificação obrigatória | RESTRICT; anonimizar/arquivar conforme política |
| R92 | Workshop 0..N Documents de origem | FK opcional `origin_workshop_id`, distinta de owner; source preservada mesmo se owner for plataforma/owner | RESTRICT; metadata retida |
| R93 | DocumentGenerationJob 1:N tentativas | `DocumentGenerationAttempt` FK composta `(job_id,attempt_no)`, unique attempt number, outcome/instantes append-only | RESTRICT; tentativas preservadas |
| R94 | Workshop 1:N branches | FK composta workshop; código/nome unique por oficina; branch arquivada quando referenciada | RESTRICT; arquivar branch |
| R95 | Grant 1:N grant audit events | FK ao grant; audit event append-only com actor, acção e timestamp | RESTRICT; não apagar |
| R96 | MembershipRole 1:N audit events | FK composta à atribuição; event actor da mesma oficina, sequência/request id únicos | RESTRICT; não apagar |
| R97 | AuthorisedContact 1:N lifecycle events | FK composta ao contacto/ordem; concessão/revogação append-only e actor auditado | RESTRICT; não apagar |
| R98 | Approval 0..1 current scope authorization | FK composta ao scope/order/tenant e approval corrente exacta; decisão substituída permanece no ledger | RESTRICT; projection rebuild |
| R99 | Document 1:N generation jobs | FK concreta ao documento de saída antes de renderizar; document/job/event/snapshot do mesmo propósito | RESTRICT; job e versões preservados |
| R103–R104 | Order 0..1 estimate current; Estimate 0..1 pointer | unique por order e estimate; FK composta exige que estimate pertença à order; só lifecycle activo pode ser apontado | RESTRICT; ponteiro troca atomicamente |
| R105 | Lifecycle event 0..1 current estimate pointer | FK composta à estimate/order do evento; ponteiro guarda evento actual e watermark | RESTRICT; projection rebuild |

### Associações documentais e relações não desenhadas como cardinalidade de ownership

`DocumentReception` e `DocumentFinalInspection` seguem o mesmo padrão FK explícito de `DocumentExecution`; `DocumentMaintenanceEvent` e `DocumentApprovalBatch` estão representadas por R70 e R72. Cada associação preserva `document_id`, target ID composto, `association_role`, actor/instante e tenant/origem quando aplicável. Nenhuma delas concede acesso.

Relações a `Customer`, `VehicleOwner`, `WorkshopMembership`, `DocumentGenerationAttempt`, `VehicleSpecificationCurrent`/decisão seleccionada e evidence de ownership também usam FKs tipadas compostas descritas nas secções correspondentes; não há associações polimórficas sem integridade. O estado dos processos de ordem, estimate, grant, correction, allocation, outbox e PDF é projection/event stream explícito; estado corrente não fica implícito em colunas sem origem/reconstrução.

## 13. Pontos de produto ainda bloqueantes

Co-propriedade e precisão das quotas; verificação/disputa/recuperação de propriedade; regras de VIN/chassis e matrícula por jurisdição; consulta QR e acesso anterior por oficinas; scopes/duração/transferência dos grants; autoridade e canais válidos de aprovação; tratamento de revogação durante execução; política de alteração/split de work scope; papéis customizados; retenção/classificação e visibilidade documental; se PDF é pré-requisito de visibilidade do evento. Todos permanecem abertos em [product-decisions-pending.md](./decisions/product-decisions-pending.md).

O diagrama/matriz são uma especificação proposta, não prova de schema já existente. Drizzle permanece sujeito a aprovação explícita em [ADR-002](./decisions/ADR-002-orm-and-persistence.md). Não criar schema, migrations ou módulos até aprovação.
