# Modelo conceptual e lógico v1.1

**Estado:** proposta para revisão e aprovação; não é schema SQL nem migration.

Esta versão consolida o modelo anterior e explicita os contratos que a implementação não deve inventar. Decisões de produto/jurídicas continuam pendentes e estão listadas em [product-decisions-pending.md](./decisions/product-decisions-pending.md). Os outros documentos definem em detalhe segurança, permissões e testes.

## 1. Princípios e convenções

1. `Workshop` é o tenant de dados administrativos e operacionais. `User`, `Customer` e `VehicleOwner` são identidades distintas.
2. `Vehicle` tem identidade interna global e duradoura. Não é propriedade de uma oficina nem identificada primariamente pela matrícula.
3. Ordem de serviço e documentos operacionais pertencem a uma oficina; intervenção publicada é global e conserva oficina, ordem e autoria de origem.
4. Eventos de propriedade, decisões, aprovações, auditoria, eventos publicados, propostas de correcção e versões de documentos são append-only. Representações correntes e estados de processo são projecções actualizáveis ou valores calculados.
5. IDs são UUIDs; timestamps são `timestamptz` em UTC. Valores monetários usam decimal exacto e moeda explícita. Quantidades mantêm unidade.
6. Entidades tenant-owned levam `workshop_id`; relações entre elas incluem o valor nas foreign keys. O `tenant_id` do request nunca é autoridade sem membership e permission válidas.
7. Dados essenciais usam colunas/tabelas tipadas. JSONB é reservado a snapshot versionado ou payload imutável, não substitui relações, autorização nem constraints.
8. Nenhuma entidade abaixo implica autenticação, ownership legal ou política comercial já aprovada.

### Dados imutáveis, projecções e estados

| Classe | Exemplos | Regra |
|---|---|---|
| Factos/eventos imutáveis | Ownership history/decisions/corrections, vehicle identifier/specification claims e decisions, estimate approval batches/decisions, work execution facts, maintenance event/items, correction proposals/decisions, odometer observations, audit events, document versions | Insert-only para runtime roles; correcção cria novo evento/proposta e mantém conteúdo anterior. |
| Projecções actualizáveis/reconstruíveis | Titulares actuais, specification escolhida, estado actual da order/estimate, estado efectivo da correction, grants actualmente válidos, history projection | Derivadas de factos; actualizadas na mesma transacção do evento/decisão e reconstruíveis. Não constituem prova histórica independente. |
| Rascunhos/processos | WorkOrder/Estimate ainda em draft, uploads pendentes, tarefas outbox | Podem ter estado mutável limitado; publicar/emitir/finalizar sela snapshot e grava histórico append-only. Transições são autorizadas e auditadas. |

## 2. Diagrama consolidado

```mermaid
erDiagram
  USER ||--o{ WORKSHOP_MEMBERSHIP : pertence
  USER o|--o| VEHICLE_OWNER : conta_verificada
  WORKSHOP ||--o{ WORKSHOP_MEMBERSHIP : inclui
  WORKSHOP ||--o{ WORKSHOP_BRANCH : localiza
  WORKSHOP ||--o{ WORKSHOP_STAFF : emprega
  USER o|--o{ WORKSHOP_STAFF : liga_conta
  ROLE ||--o{ ROLE_PERMISSION : concede
  PERMISSION ||--o{ ROLE_PERMISSION : compoe
  WORKSHOP ||--o{ CUSTOMER : administra
  CUSTOMER ||--o{ CUSTOMER_CONTACT : tem

  VEHICLE ||--o{ VEHICLE_IDENTIFIER : identificado_por
  VEHICLE_IDENTIFIER ||--o{ VEHICLE_IDENTIFIER_DECISION : valida
  VEHICLE ||--o{ VEHICLE_SPECIFICATION : recebe_claims
  VEHICLE_SPECIFICATION ||--o{ VEHICLE_SPECIFICATION_DECISION : valida
  VEHICLE_SPECIFICATION ||--o| VEHICLE_SPECIFICATION_CURRENT : seleccionado
  VEHICLE ||--o| VEHICLE_SPECIFICATION_CURRENT : projeta
  VEHICLE ||--o{ VEHICLE_OWNERSHIP_HISTORY : regista_eventos
  VEHICLE_OWNERSHIP_HISTORY ||--o{ VEHICLE_OWNERSHIP_DECISION : recebe_decisao
  VEHICLE_OWNERSHIP_HISTORY ||--o{ VEHICLE_OWNERSHIP_EVENT_PARTY : envolve
  VEHICLE_OWNERSHIP_HISTORY ||--o{ VEHICLE_OWNERSHIP_CORRECTION : pode_corrigir
  VEHICLE_OWNERSHIP_CORRECTION ||--o{ VEHICLE_OWNERSHIP_CORRECTION_DECISION : decide
  VEHICLE_OWNER ||--o{ VEHICLE_OWNERSHIP_EVENT_PARTY : actor_ou_titular
  VEHICLE ||--o{ VEHICLE_OWNERSHIP : projeta_titulares
  VEHICLE_OWNER ||--o{ VEHICLE_OWNERSHIP : titular_actual
  VEHICLE ||--o{ VEHICLE_ACCESS_GRANT : autoriza
  VEHICLE_ACCESS_GRANT ||--o{ VEHICLE_ACCESS_GRANT_SCOPE : limita
  ACCESS_SCOPE ||--o{ VEHICLE_ACCESS_GRANT_SCOPE : catalogo

  WORKSHOP ||--o{ WORK_ORDER : abre
  WORKSHOP_BRANCH o|--o{ WORK_ORDER : executa_em
  VEHICLE ||--o{ WORK_ORDER : recebe
  WORK_ORDER ||--o{ WORK_ORDER_STATUS_HISTORY : transita
  WORK_ORDER ||--o| VEHICLE_RECEPTION : recebe
  WORK_ORDER ||--o{ DIAGNOSIS : diagnostica
  WORK_ORDER ||--o{ ESTIMATE : versiona
  ESTIMATE ||--|{ ESTIMATE_ITEM : propoe
  ESTIMATE ||--o{ ESTIMATE_LIFECYCLE_EVENT : estado
  ESTIMATE ||--o{ ESTIMATE_APPROVAL_BATCH : recebe_decisao
  ESTIMATE_APPROVAL_BATCH ||--|{ ESTIMATE_APPROVAL : decide_itens
  ESTIMATE_ITEM ||--o{ ESTIMATE_APPROVAL : alvo
  DOCUMENT_VERSION o|--o{ ESTIMATE_APPROVAL_BATCH : evidencia
  WORK_ORDER ||--o{ WORK_EXECUTION : executa
  WORK_EXECUTION ||--|{ WORK_EXECUTION_ITEM : realiza
  WORK_EXECUTION ||--o{ WORK_EXECUTION_PARTICIPANT : envolve
  WORKSHOP_STAFF ||--o{ WORK_EXECUTION_PARTICIPANT : participa
  ESTIMATE_APPROVAL ||--o{ WORK_EXECUTION_ITEM : autoriza
  WORK_ORDER ||--o{ FINAL_INSPECTION : verifica

  VEHICLE ||--o{ VEHICLE_MAINTENANCE_EVENT : historico_global
  WORK_ORDER ||--o| VEHICLE_MAINTENANCE_EVENT : publica_uma_vez
  VEHICLE_MAINTENANCE_EVENT ||--|{ MAINTENANCE_EVENT_ITEM : snapshot
  VEHICLE_MAINTENANCE_EVENT ||--o{ MAINTENANCE_CORRECTION : proposta
  MAINTENANCE_CORRECTION ||--o{ MAINTENANCE_CORRECTION_DECISION : decide
  VEHICLE ||--o{ ODOMETER_READING : quilometragem
  VEHICLE ||--o{ VEHICLE_HISTORY_AUDIT : audita
  VEHICLE_MAINTENANCE_EVENT o|--o{ VEHICLE_HISTORY_AUDIT : audita_evento

  DOCUMENT ||--o{ DOCUMENT_VERSION : versiona
  DOCUMENT_VERSION ||--|| MEDIA_ASSET : binario
  DOCUMENT ||--o{ DOCUMENT_WORK_ORDER : ligado
  DOCUMENT ||--o{ DOCUMENT_VEHICLE : ligado
  DOCUMENT ||--o{ DOCUMENT_RECEPTION : ligado
  DOCUMENT ||--o{ DOCUMENT_FINAL_INSPECTION : ligado
  DOCUMENT ||--o{ DOCUMENT_EXECUTION : ligado
  DOCUMENT ||--o{ DOCUMENT_MAINTENANCE_EVENT : ligado
  DOCUMENT ||--o{ DOCUMENT_CORRECTION : ligado
  VEHICLE ||--o{ QR_ACCESS_TOKEN : endereca
```

O diagrama é conceptual; secções seguintes definem semântica, cardinalidade e integridade. Ligações de documentos são tabelas explícitas (não uma FK polimórfica sem integridade).

## 3. Identidade e operação da oficina

| Entidade | Responsabilidade e campos principais |
|---|---|
| `User` | Identidade de login, email normalizado, estado e timestamps. Não é cliente nem prova de propriedade. |
| `Workshop` / `Tenant` | Organização, estado, dados legais/comerciais e país. Raiz de tenant. |
| `WorkshopMembership` | `workshop_id`, `user_id`, estado, datas de convite/activação/revogação e role(s). Unique (`workshop_id`,`user_id`). Papel só produz efeito com membership activa. |
| `Role`, `Permission`, `RolePermission` | Catálogo de capacidades e associação N:N; role pode ser de sistema ou custom scoped à oficina se essa opção for aprovada. |
| `WorkshopBranch` | Local físico da oficina: `id`, `workshop_id`, nome, endereço operacional, estado e zona horária. Unique nome/código dentro da oficina. Preparar suporte a múltiplos locais sem obrigar inventário na primeira entrega. |
| `WorkshopStaff` | Perfil operacional do técnico/mecânico: `id`, `workshop_id`, nome de apresentação, estado, datas e `user_id` opcional ligado a membership da mesma oficina. Unique (`workshop_id`,`user_id`) quando existe conta. Um técnico pode não ter conta. Não usar apenas `User` para autoria de trabalho. |
| `Customer` | Cadastro privado da oficina, pessoa/organização e estado. Não recebe login nem se torna automaticamente `VehicleOwner`. |
| `CustomerContact` | Contactos minimizados, preferência e estado de verificação, sempre ligados ao customer e tenant da mesma oficina. |

Para papéis custom, FK de `WorkshopMembership` a `Role` inclui o mesmo `workshop_id`; role global de sistema é explicitamente distinguido. Relação `WorkshopStaff.user_id` para conta de plataforma exige a mesma oficina através da membership; remoção da membership não apaga registos de execução.

## 4. Veículo, especificação, identificadores e propriedade

### 4.1 Identidade e características técnicas

| Entidade | Responsabilidade e campos principais |
|---|---|
| `Vehicle` | UUID global permanente, classe de veículo, estado e timestamps. Sem owner actual como fonte única e sem matrícula como PK. |
| `VehicleSpecification` | Claim versionado e imutável de características: `vehicle_id`, marca, modelo, versão/trim, ano de fabrico, motorização/código, cilindrada em cc, combustível, transmissão, categoria, carroçaria, potência/unidade, mercado/região, fonte, declarante, nível/estado de verificação, `valid_from`, `recorded_at`, `supersedes_id` e razão de correcção. Campos desconhecidos podem ser nulos; uma alteração cria claim novo, não reescreve o anterior. |
| `VehicleSpecificationDecision` | Decisões append-only sobre um claim (`VERIFIED`, `REJECTED`, `NEEDS_REVIEW`, `SUPERSEDED`), reviewer/actor, razão, evidence, momento e claim substituto. Verificação posterior não altera o claim declarado original. |
| `VehicleSpecificationCurrent` | Projecção de selecção por veículo: `vehicle_id`, `selected_specification_id`, revisão e `updated_at`. Aponta para o claim escolhido; pode ser reconstruída dos claims/decisões. |
| `VehicleMake`, `VehicleModel` *(catálogo opcional)* | Catálogo interno curado com aliases e relações. A especificação pode conter texto declarado mesmo sem correspondência; nenhuma identificação depende de API externa. |
| `VehicleIdentifier` | Claim imutável de VIN/chassis, matrícula ou identificador aprovado; valor bruto, forma normalizada, tipo, jurisdição/país, intervalo de validade, fonte, actor e timestamps. Cada valor pode ter múltiplas claims para conflitos. |
| `VehicleIdentifierDecision` | Decisões append-only sobre a claim (`VERIFIED`, `REJECTED`, `CONFLICT`, `REVOKED`), reviewer, razão, evidence e instante. Alterar verificação não reescreve o valor originalmente declarado. |

**Normalização e unicidade:**

- VIN é texto de identificação, não PK. Preservar original e gerar normalizado de forma determinística (trim e uppercase segundo regra aprovada); não remover caracteres significativos indiscriminadamente.
- Para VIN standard, validar formato conhecido (17 caracteres e letras excluídas conforme standard aplicável), mas suportar chassis antigos/importados e valores não standard como `UNVERIFIED`; não rejeitar automaticamente veículo por falta de VIN.
- Unicidade global pode ser constraint parcial apenas para identificadores VIN marcados verificados e não revogados. Colisão bloqueia associação/merge automático e abre resolução de identidade.
- Matrícula é temporal e scoped por jurisdição. Normalização depende do país; não há unique global nem garantia de unicidade ao longo do tempo. Colisões ou reatribuição criam claims/conflicts, não fusão.
- Não usar lookup externo como requisito para criar veículo. Catálogo local é auxiliar, não fonte obrigatória de identidade.

### 4.2 Ownership: ledger, decisões e projecção

`VehicleOwner` é perfil de pessoa/organização identificável privadamente, distinto de Customer. `user_id` é ligação opcional a User e só se estabelece após verificação de identidade aprovada.

| Entidade | Tipo de dado | Conteúdo |
|---|---|---|
| `VehicleOwnershipHistory` | **Ledger imutável** | Evento append-only por veículo: claim, co-owner adicionado/removido, transferência proposta/confirmada, período iniciado/terminado, disputa aberta/resolvida, recuperação e correcção. Contém actor, `recorded_at`, `effective_at` (se conhecido), evidência/referência, razão, predecessor/supersedes e request id. Facto original não é editado nem apagado. |
| `VehicleOwnershipEventParty` | **Relação imutável** | Associa pessoas (`VehicleOwner`) afectadas a um evento, com papel (`CLAIMANT`, `TRANSFEROR`, `TRANSFEREE`, `CO_OWNER`, `DISPUTED_PARTY`, `REPRESENTATIVE`). Permite transferência/co-propriedade multi-parte sem limitar o evento a um único owner. |
| `VehicleOwnershipDecision` | **Decisão imutável** | Resultado de revisão de claim/transfer/disputa: `PENDING_INFO`, `VERIFIED`, `REJECTED`, `DISPUTED`, `RESOLVED`, `REVOKED` ou estado aprovado equivalente; actor/reviewer, timestamp, razão e evidência. Decisões são append-only e mantêm histórico de reavaliação. |
| `VehicleOwnershipCorrection` | **Proposta imutável** | Evento de ownership alvo, conteúdo anterior exacto/referência e hash, conteúdo correctivo proposto, motivo, proponente, timestamp e evidência. Não edita o evento alvo. |
| `VehicleOwnershipCorrectionDecision` | **Decisão imutável** | Proposta, outcome, decision-maker, razão, timestamp e evidência. A ownership projection aplica apenas correcções aceites; a decisão não apaga ledger original. |
| `VehicleOwnership` | **Projecção corrente actualizável** | Uma linha por titular actualmente reconhecido: `vehicle_id`, `vehicle_owner_id`, `ownership_mode`, `share_basis`, `share_percentage` opcional, `valid_from`, source event/decision e revision. Múltiplas linhas activas para o mesmo veículo são permitidas. Encerramento/remove-se da projecção apenas numa transacção que acrescente o evento/decisão correspondente. |
| `VehicleOwnershipProjection` | **Cursor/revisão da projecção** | `vehicle_id`, revision, `as_of`, último event aplicado e timestamps. Usado para serializar/reconstruir; não substitui o ledger. Pode ser reconstruído integralmente. |

`ownership_mode` distingue titularidade individual e conjunta. `share_basis` distingue percentagem conhecida de quota não especificada; `share_percentage` só é preenchida no modo percentual. Não impor um único titular simultâneo. Se a política aprovar quotas percentuais, as quotas efectivas da mesma revisão devem totalizar 100% (tolerância decimal explicitamente definida); se não forem conhecidas, guardar nulo e não inventar repartição. Não misturar quota percentual e quota desconhecida na mesma composição sem regra aprovada.

**Derivação:** comando de domínio valida actor, evidência, conflito e revisão; insere eventos/decisão imutáveis e actualiza `VehicleOwnership`/cursor na mesma transacção, serializando por `vehicle_id` (lock optimista por revision ou lock de linha). Uma rotina de rebuild ordena eventos por `effective_at` e `recorded_at`, aplica apenas decisões válidas e reproduz a projecção. Backdating, sequência efectiva e resolução de conflitos precisam de política de produto; projecção nunca é autoridade histórica independente.

Disputas suspendem ou limitam acesso privado segundo política aprovada, mas não apagam titularidade nem eventos de manutenção. Transferência encerra períodos conforme decisão verificada e cria novos períodos; consentimento de todos os co-owners, evidência aceitável, recuperação de ownership e efeitos legais permanecem pendentes.

## 5. Grants de acesso ao veículo

| Entidade | Responsabilidade |
|---|---|
| `VehicleAccessGrant` | Envelope imutável de concessão: `id`, `vehicle_id`, `grantee_type` (`WORKSHOP`/`USER`), `grantee_workshop_id` ou `grantee_user_id` (exactamente um), concedente verificado, `starts_at`, `expires_at` e criação. Revogação não altera envelope. |
| `AccessScope` | Catálogo de scopes estáveis e versionados (ex.: ler resumo técnico, ler relatório autorizado, contribuir através de ordem); não representa permissão de negócio da oficina. |
| `VehicleAccessGrantScope` | Relação N:N grant–scope, unique (`grant_id`,`scope_id`), com início/fim opcional se scopes tiverem ciclos independentes aprovados. Evita arrays/JSON de scopes. |
| `VehicleAccessGrantAudit` | Eventos append-only de criação, uso sensível, expiração, revogação, transferência e alteração de contexto. A validade corrente é calculada de início/fim e eventos de revogação. Não guarda token/segredo. |

Grant para **oficina** autoriza a oficina como destinatário; cada operação continua a exigir membership activa do funcionário naquela oficina, permission correspondente, tenant context correcto e scope do grant. Grant para **utilizador** é individual e não dá acesso a dados administrativos da oficina; para actuar em ordem/oficina, esse User ainda precisa membership e permission activas. Revogar membership bloqueia de imediato acções feitas no contexto dessa oficina mesmo havendo grant de oficina; grant individual só permanece utilizável em contexto pessoal permitido pelo scope e enquanto não expirar/revogar.

Na transferência, grants concedidos pelo owner anterior são revogados por default recomendado; grants de outros titulares/receptores exigem avaliação de quem concedeu e da política. Não revogar nem manter grants silenciosamente: decisão e efeito são eventos auditados. Scopes e efeitos exactos estão pendentes em [product-decisions-pending.md](./decisions/product-decisions-pending.md).

## 6. Ordem de serviço, orçamento e execução

Dados desta secção são tenant-owned e usam FKs compostas por `workshop_id`.

| Entidade | Responsabilidade e invariantes |
|---|---|
| `WorkOrder` | Oficina, veículo global, Customer opcional da oficina, branch opcional, número único por oficina, estado, actor de abertura/fecho e timestamps. Unique (`workshop_id`,`id`,`vehicle_id`) permite FK histórica que comprova a tripla origem. |
| `WorkOrderStatusHistory` | Transições append-only: estado anterior/novo, actor, razão, instante e request id. Estado corrente da order é projecção actualizável, alterada na mesma transacção da transição. |
| `VehicleReception` | Dados de entrada, queixa/condição, instante e odómetro observado; pertence à order/vehicle daquela order. |
| `Diagnosis` | Problema, causa provável, recomendação, author e timestamps; revisão posterior preserva versão/actor. |
| `Estimate` | Cabeçalho versionado da proposta por ordem: número de versão, moeda, totais e validade. Conteúdo e itens emitidos são imutáveis. |
| `EstimateItem` | Linha de uma versão exacta: tipo (serviço/peça/outro), descrição snapshot, qty/unidade, preço, imposto, total e opcional referência de catálogo futura. Edição cria nova versão. |
| `EstimateLifecycleEvent` | Transição append-only (`DRAFT`, `ISSUED`, `SUPERSEDED`, `WITHDRAWN`, `EXPIRED`), actor, timestamp, razão e versão precedente. Estado corrente é projection derivada; não altera conteúdo do estimate. |
| `EstimateApprovalBatch` | Envelope de uma acção sobre versão exacta: actor com capacidade para aprovar, canal, momento, evidência (DocumentVersion ou referência verificável), digest/ID do conteúdo apresentado, modo (`FULL`, `PARTIAL` ou `WITHDRAWAL`), razão e command ID. |
| `EstimateApproval` | Decisão append-only de um item exacto da versão: `APPROVED`, `REJECTED` ou `WITHDRAWN`, apontando para batch e EstimateItem. Aprovação integral gera decisões explícitas para cada item; parcial gera apenas decisões para itens escolhidos. Ausência de decisão significa **não autorizado**. Mudança/retirada de decisão gera batch/decisão posterior, sem sobrescrever evidência anterior. Efeito da revogação depois de começar o trabalho requer regra de produto. |
| `WorkExecution` | Sessão de execução de uma order, branch, períodos, supervisor/responsável e observações. |
| `WorkExecutionItem` | Trabalho realmente feito, quantidades, peça/material, valor final, conclusão e FK obrigatória para decisão `APPROVED` do item exacto que o autoriza. Trabalho adicional exige novo item/versão de orçamento e aprovação antes da execução, salvo política emergencial ainda por aprovar. |
| `WorkExecutionParticipant` | Associação N:N entre execution e `WorkshopStaff`, com papel (mecânico, técnico, supervisor), período/participação e actor que registou. Identifica profissionais sem exigir conta User. |
| `FinalInspection` | Resultado, medições, actor, instante, evidências e decisão de validação. Uma ou mais inspecções podem existir; a regra de fecho exige resultado aceite. |

`EstimateApproval` não equivale a pagamento, factura ou prova de identidade do cliente. Assinatura/canal, representação de menor/empresa e validade jurídica da aprovação requerem decisão específica. A ordem só transita para execução se os itens efectivamente iniciados tiverem aprovação válida; mera inclusão no estimate não autoriza. A associação execution item → approval item → exact estimate item permite auditar autorização e execução real.

Conteúdo emitido de cada `Estimate` version é imutável. Estado corrente (rascunho, emitido, substituído, retirado, expirado) é projecção de `EstimateLifecycleEvent` append-only ou histórico equivalente, não uma alteração ao conteúdo aprovado. Uma execução iniciada regista qual approval era válida no instante da autorização; withdrawal posterior não reescreve trabalho já executado.

## 7. Histórico universal, odómetro e correções

| Entidade | Tipo e responsabilidade |
|---|---|
| `VehicleMaintenanceEvent` | **Facto publicado imutável.** Global, `vehicle_id`, `origin_workshop_id`, `source_work_order_id`, `recorded_by_user_id`, `recorded_by_membership_id` da mesma oficina, data do serviço, moeda/totais, versão/hash do snapshot e referência ao PDF emitido. Unique (`origin_workshop_id`,`source_work_order_id`). `WorkExecutionParticipant` identifica quem executou; membership/user identifica quem autorizou a publicação. |
| `MaintenanceEventItem` | **Snapshot imutável.** Serviços, peças, quantidades, valores e descrições dos trabalhos executados; não consulta valores mutáveis de estimate para mostrar o passado. |
| `OdometerReading` | **Observação imutável.** Valor, unidade, instante observado/recorded, origem, actor, confiança e relação a reception/event. Um valor menor gera observação/alerta; correcção adiciona leitura/revisão, não reescreve facto. |
| `MaintenanceCorrection` | **Proposta imutável.** Event alvo, sequência, snapshot/referência exacta do conteúdo anterior e hash, conteúdo/patch correctivo proposto, razão, actor proponente, timestamp, evidências e idempotency key. Não inclui estado mutable. |
| `MaintenanceCorrectionDecision` | **Decisão imutável.** Proposta, decisão (`NEEDS_INFO`, `APPROVED`, `REJECTED`, `WITHDRAWN` ou estados aprovados), actor/reviewer, razão, instante e versão alvo. Várias decisões formam histórico; auto-aprovação só se permitida por decisão pendente. |
| `MaintenanceCorrectionProjection` | **Estado de processo/projected view**, opcional/materializada. Último estado e sequência aplicada. Reconstruível pelas decisões. Não é a autoridade nem altera evento original. |
| `VehicleHistoryAudit` | Ledger append-only de publicação, leitura sensível, proposta/decisão de correção, exposição/revogação e actor. Minimiza dados pessoais/log secrets. |

Após publicação, correcção aceite é uma camada de overlay/versionamento para a apresentação efectiva; o snapshot original e a decisão permanecem acessíveis a roles autorizados. Rejeição não muda o evento. Se a lei exigir rectificação/ocultação, executar política jurídica separada sem apagar prova da alteração.

**Fluxo do fim da ordem até histórico:**

```mermaid
sequenceDiagram
  participant T as Técnico
  participant API as NestJS
  participant DB as PostgreSQL
  participant Store as Object Storage
  T->>API: Fechar ordem / solicitar publicação
  API->>DB: Transacção + tenant context
  API->>DB: Validar estado, decisões por item, execução e inspecção
  API->>DB: Criar snapshot/event (unique por origem), itens, audit e outbox
  DB-->>API: Commit / event idempotente
  API->>Store: Gerar e guardar PDF da versão exacta (worker/outbox)
  Store-->>API: URI opaca + checksum
  API->>DB: Anexar DocumentVersion ao event, marcar artefacto READY
  API-->>T: Resultado publicado e estado do relatório
```

PDF/object storage não participa na transacção PostgreSQL. Outbox/worker é idempotente e estados `PENDING/READY/FAILED` são explícitos; event só é apresentado como PDF disponível quando checksum e versão foram persistidos. Unique por ordem impede dupla publicação. Retry retorna mesma publicação e nunca sobrescreve snapshot incompatível.

## 8. Documentos, evidências e QR

| Entidade | Responsabilidade |
|---|---|
| `Document` | Metadata e ownership/classificação: um target FK concreto (`owner_workshop_id`, `owner_vehicle_owner_id` ou owner de plataforma) com CHECK que exige exactamente um, `origin_workshop_id` opcional, actor de upload, classe de confidencialidade (`WORKSHOP_INTERNAL`, `OWNER_PRIVATE`, `HISTORY_RESTRICTED`, `PUBLIC_APPROVED`), estado e timestamps. Um documento pode ter várias ligações explícitas a recursos. |
| `DocumentVersion` | Imutável: número, MediaAsset, MIME detectado, tamanho, SHA-256, instante de emissão, emissor, template/render version, hash/snapshot da fonte e status de validação. Nova emissão cria versão nova; nunca substitui bytes da versão enviada. |
| `MediaAsset` | Object storage provider, bucket/key opaca, hash, tamanho, MIME, estado scan/validação e timestamps. Bytes ficam fora de PostgreSQL, por interface `ObjectStorage` com futuro adapter S3-compatible. |
| `DocumentWorkOrder`, `DocumentVehicle`, `DocumentReception`, `DocumentFinalInspection`, `DocumentExecution`, `DocumentMaintenanceEvent`, `DocumentCorrection` | Association tables tipadas, FKs reais e metadado de papel (e.g. photo evidence, report, approval evidence). Validam que recurso e documento têm tenant/origem compatíveis. Não usar `entity_type + entity_id` sem FK. |
| `QRAccessToken` | Veículo, digest do token aleatório, created/expires/revoked/rotated, actor e audit. Token raw só é entregue na criação; nunca fica em claro ou contém PII. |
| `VehiclePublicHistoryProjection` *(projecção, se aprovada)* | DTO/tabela materializada allow-listed para conteúdo explicitamente público. Não é cópia irrestrita do evento nem substitui grant. |

Acesso a documento exige autorização do recurso **e** classificação; assinatura temporária de URL é curta, gerada após autorização e não dispensa revogação/controlo. Relatório PDF é artefacto imutável ligado à versão/snapshot exactos da intervenção; novo template/retificação produz nova versão e não altera ficheiro emitido anteriormente. Retenção, cifragem, malware scan, região e quais evidências podem ser públicas aguardam decisão.

## 9. Módulos operacionais e fronteira de v1

| Entidade/módulo | Fase proposta | Razão |
|---|---|---|
| `WorkshopBranch` | Incluir no modelo inicial, implementação mínima | A order pode ocorrer num local específico; fica tenant-scoped e não obriga inventário. |
| `WorkshopStaff`, `WorkExecutionParticipant` | Prever e incluir no núcleo de execução | Identifica quem fez/verificou o trabalho mesmo sem conta; essencial à proveniência do histórico. |
| `WorkshopService`, `WorkshopPart` | Catálogos futuros; não bloquear v1 | Estimate/execution guardam descrição, preço e dados snapshot. Catálogo será tenant-owned e referenciado por versão quando houver módulo de catálogo. |
| `Inventory`, `StockMovement` | Fase futura | Stock é ledger separado e transaccional; só introduzir quando houver reserva/consumo, unidades e política de custo. Não inferir stock por WorkExecutionItem. |
| `Payment` | Fase financeira futura | Transacções monetárias, estado, gateway, reconciliação e reembolsos são distintos da aprovação de estimate. |
| `Invoice` | Fase fiscal futura, após requisito por jurisdição | Documento fiscal exige regras legais, sequências, conservação e integrações específicas. Nunca tratar estimate ou report PDF como factura. |

Relatório técnico, estimate, approval, comprovativo de pagamento e factura fiscal são tipos/documentos e semânticas distintas. Este modelo não declara todos os módulos da tabela como implementados ou aprovados.

## 10. Constraints e consistência obrigatórias

- PK UUID; unique membership e role-permission; número de order único por oficina.
- FKs tenant-safe com (`workshop_id`, `id`); branch/staff/customer/estimate/execution sempre mesmo tenant.
- `WorkOrder` fornece `UNIQUE (workshop_id,id,vehicle_id)`; event aponta para origem com FK composta (`origin_workshop_id`,`source_work_order_id`,`vehicle_id`).
- `WorkExecutionItem` referencia EstimateItem e a decisão APPROVED correspondente; constraints impedem item aprovado de outra revisão/order/tenant.
- Approval batch e approval item incluem `workshop_id`, `estimate_id` e `estimate_item_id` nas chaves candidatas/FKs; execution item referencia a approval e item exactos, impedindo autorização cruzada de revisão ou order.
- `VehicleSpecificationCurrent (vehicle_id, selected_specification_id)` tem FK composta para claim da mesma Vehicle; escolher nova projecção não apaga claims anteriores.
- Unique event por (`origin_workshop_id`,`source_work_order_id`) resolve concorrência idempotente.
- Percentagens ownership válidas dentro de uma projection revision; soma a 100% apenas se share basis percentual tiver sido escolhida/aprovada. Co-ownership sem percentagem fica explícita, não inventada.
- Constraints/transactions impedem períodos simultâneos incompatíveis somente após regra de co-ownership e effective time ser aprovada; não criar unique de um owner actual por veículo.
- VIN unique parcial apenas conforme estado/jurisdição aprovados; placa é temporal/jurisdicional e não unique global.
- Quantidades/totais/moeda com checks e precisão definida; nada de floating point para dinheiro.
- FKs de histórico/documento usam RESTRICT; sem cascade delete para ownership ledger, evento, correções, approvals e auditoria.
- RLS, roles e transacções complementam, mas não substituem, autorização application-level. Ver [multi-tenancy-and-vehicle-history.md](./multi-tenancy-and-vehicle-history.md).
