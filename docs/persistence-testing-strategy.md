# Estratégia de testes da persistência

**Estado:** especificação para a fase de implementação. O modelo relacional canónico é [data-model-v1.2.md](./data-model-v1.2.md); regras comerciais ainda pendentes estão em [product-decisions-pending.md](./decisions/product-decisions-pending.md).

## Princípios

- Mocks validam orchestration de service, mas não provam FKs, RLS, policies, locks, isolation level, pool hygiene ou migrations.
- Usar PostgreSQL da mesma major version suportada em CI e desenvolvimento (actualmente PostgreSQL 17 no Compose), em BD descartável e isolated.
- Executar testes de segurança com runtime role real: sem superuser, owner das tabelas, `BYPASSRLS` ou DDL.
- Migrations aplicam-se com role próprio; testes de aplicação correm com credenciais runtime separadas.
- Cada teste prepara/remove os próprios dados; não partilhar IDs fixos nem depender de ordem de execução.
- Nomes dos testes devem mapear regra/decision aprovada. Enquanto decisão estiver pendente, testar invariantes independentes e manter casos de política bloqueados/documentados, não escolher uma alternativa silenciosamente.

## Camadas

### Unitários de services

Mockar repositórios, clock e object storage para testar máquina de estados, aprovação por item, validação de grant, composição da projecção, outbox/retry e decisão de correction. Não considerar mocks como prova de integridade.

### Integração de schema, migrations e repositories

- BD vazia: aplicar migrations em ordem, conferir FKs, constraints, índices, policies, grants, triggers/views e versões.
- BD da versão anterior com fixtures: migrar sem perda e comparar invariantes; testar tempo/lock para mudanças grandes.
- Seeds idempotentes: repetir não duplica permissões nem substitui configuração/customização.
- Testar FK composta e CHECK de domínio com SQL directo como runtime, não apenas por API.
- Membership-role: rejeitar role de outra oficina; role template global não é atribuível directamente; membership inactiva torna atribuições ineficazes sem remover o histórico.
- FKs usam RESTRICT onde indicado; tentativa de apagar histórico, owner evidence ou source order dependente falha.
- VIN: uniqueness parcial global na projection corrente verificada; duas confirmações concorrentes resultam em apenas uma verificada e a outra em decisão `CONFLICT`, sem merge e sem erro de sucesso-shaped. Claims não verificados podem colidir. Matrículas têm jurisdição e validade, sem unique global.
- Vehicle identifier current: reconstruir projection a partir de claims/decisions com watermark; garantir decisão concorrente e projection actual são consistentes. Specification current escolhe no máximo um claim/vehicle e é reconstruível.
- `VehicleSpecification` claim novo não altera assertion anterior; projecção corrente pode ser reconstruída após corrigir source/decision.
- IDs e campos tenant/global mantêm consistência após migrations.

## Testes de tenant/RLS

1. Criar tenant A e B e dados equivalentes.
2. Contexto ausente não lê nem escreve rows tenant-owned.
3. Contexto A tenta GET/UPDATE/DELETE por UUID, número de order e FK de B; API não retorna conteúdo e DB não altera row.
4. FK composta rejeita Estimate/Customer/Branch/Staff/Document de B associado à order de A mesmo se aplicação apresentar ID válido.
5. Testar `USING` e `WITH CHECK`: actor A não lê B nem insere row com `workshop_id=B`.
6. Usar pool real: request A commit/rollback, depois consulta sem contexto e request B; nenhum tenant setting vaza.
7. Runtime role não consegue alterar schema, grants, policies, triggers ou dados imutáveis.
8. Testar tabela global separadamente: Vehicle/Event não ficam acessíveis só por ausência de tenant; user/grant e QR projection têm caminhos e DTO distintos.
9. Negar membership, permission ou grant revogado/expirado; teste distingue grant de workshop e grant individual.
10. Testar QR path com token revogado, inválido e válido; path público não consegue ler documentos privados nem colunas não allow-listed.

### Fundação mínima actualmente implementada

- Testar SELECT por comando para `users`, `workshops` e `workshop_memberships`.
- Confirmar que runtime não possui INSERT/UPDATE/DELETE/TRUNCATE nas três tabelas.
- Confirmar que `users` só é legível com `app.user_id` correspondente.
- Confirmar que `workshops` só é legível com `app.tenant_id` correspondente.
- Confirmar que memberships próprias são legíveis com `app.user_id`, sem `app.tenant_id`.
- Confirmar que membership suspensa/revogada não autoriza nova tenant transaction.
- Confirmar que a validação inicial da membership usa SELECT normal e não depende de UPDATE/FOR UPDATE.
- Confirmar que contexto ausente não revela rows.
- Confirmar commit, rollback e reutilização da pool sem fuga de GUC.
- Confirmar que runtime não consegue CREATE/ALTER/DROP/TRUNCATE, alterar policies ou SET ROLE para migrator.

Os testes PostgreSQL reais exigem PostgreSQL 17 e credenciais reais de `carroemdia_runtime`. Mocks, SQLite e PGlite não substituem estes testes.

## Estado actual da validação

O Prompt 10.4 não foi executado. PostgreSQL 17.12 está disponível, mas `carroemdia_dev` e `carroemdia_test` estão vazias, os roles runtime/migrator não existem e nenhuma migration foi aplicada.

Consequentemente, os testes reais de RLS, roles, isolamento cross-tenant, rollback e pool reuse permanecem bloqueados. A validação estática/unitária não prova estas propriedades.

## Evidência real Prompt 10.4

PostgreSQL 17.12 real foi validado em 127.0.0.1:55432:

- Migrations 0000/0001/0002 aplicadas em carroemdia_test.
- Migrations aplicadas em carroemdia_dev.
- Runtime/migrator criados e separados.
- RLS flags true/FORCE true.
- Policies finais verificadas.
- Identity/membership cross-user denied.
- Tenant A/B isolation verified.
- SUSPENDED/REVOKED denied.
- Runtime DDL/TRUNCATE/SET ROLE/policy denied.
- Commit/rollback verified.
- Sequential pool reuse verified.
- 20 concurrent transactions verified without context leakage.

Threat test documenta o limite: com execução arbitrária de SQL no mesmo role de runtime, actor pode tentar redefinir `app.tenant_id` e `app.user_id`; teste/prova deve mostrar que RLS via custom GUC não é isolamento contra esse comprometimento. Ver controlos complementares em [multi-tenancy-and-vehicle-history.md](./multi-tenancy-and-vehicle-history.md).

## Ownership e vehicle specification

- Múltiplas linhas de owner podem coexistir na projection se permitido; testar percentagens apenas após PD-01/PD-17 aprovados.
- Claims, verifications, transfers, disputes, recoveries e decisions são append-only; não se altera conteúdo anterior.
- Correcção de ownership liga-se ao evento original, conserva conteúdo prévio/proposto e tem decisões append-only; replay do ledger + decisions recompõe os titulares actuais sem apagar o evento de origem.
- Event/decision stream reproduz projection idêntica numa reconstrução, incluindo ordenação determinística e backdating.
- Cada `OwnershipProjectionRevision` inclui composição completa, hash/watermark e estado; falha antes da troca do ponteiro mantém revisão anterior. Readers nunca vêem rows de revisão parcial; uma revisão stale após avanço do ledger é rejeitada/recalculada.
- Duas transferências/alterações concorrentes para mesmo vehicle serializam por sequência/revision; uma versão obsoleta falha de forma explícita.
- Uma disputa não apaga propriedade/eventos e bloqueia apenas acções definidas na policy aprovada.
- Quotas percentuais exactas e validade temporal testadas com decimal, composição integral, não mistura de bases e regra aprovada; quota desconhecida não inventa valor. Sem tolerância de ponto flutuante.
- `VehicleSpecification` preserve fonte, estado declared/verified, effective time e supersedes; selecção corrente é projection e não altera as claims passadas.
- Decisão de verificação/correcção da specification cria evento de decisão; claim declarado e valor anterior continuam consultáveis a roles autorizados.
- Um VIN verified conflitante abre conflito e bloqueia association/merge automático; matrícula repetida em país/época distintos não funde veículos.

## Grants e memberships

- Grants de oficina e de user têm exactly-one-recipient constraint; scope rows estão em catálogo/junção e duplicados falham.
- `starts_at`, expiry, revocation boundary e clock são testados em limites inclusivos/exclusivos acordados.
- Grant de workshop não permite operação por user sem membership activa e permission; revogar membership bloqueia as operações de oficina, embora grant permaneça para auditoria.
- Grant individual não concede acesso a dados administrativos da oficina.
- Scopes duplicados ou não pertencentes ao catálogo falham; grant com destinatário workshop e user simultaneamente (ou sem destinatário) falha a constraint.
- Transferência aplica regra de revogação apenas após PD-05 aprovada; manter teste parametrizado para owner/co-owner e actor concedente.

## Estimate, approvals e execution

- Cada Estimate version emitida é imutável; alteração cria versão nova e approvals anteriores não autorizam nova versão.
- Aprovação integral gera decisão explícita para cada item; aprovação parcial só autoriza os items enumerados.
- Customer, VehicleOwner, pagador e aprovador não se tornam equivalentes; approval sem `WorkOrderAuthorisedContact` válido/capability `APPROVE_ESTIMATE` no instante é rejeitada.
- Batch/approval/execution item com estimate version, item, order, scope, authority ou tenant cruzados é rejeitado por integridade relacional.
- Item sem approval decision APPROVED nunca inicia execução, mesmo constando num orçamento.
- Rejeição e re-submission guardam decisão anterior/evidência; actor, conteúdo exacto mostrado, versão, canal e timestamps são preservados.
- Trabalho adicional não tem `EstimateApproval` válida e falha; comportamento emergencial só é testado após decisão formal.
- `WorkExecutionItem` não pode referenciar approval de outro estimate, order, tenant, scope ou item.
- Execução parcial é permitida; unidade incompatível, quantity <= 0 e soma executada superior ao limite autorizado falham.
- Corridas com allocations/execuções concorrentes no mesmo scope serializam sob lock/CAS; executado + reserva activa nunca excede limite. A conclusão converte reserva e insere factos atomicamente.
- Reduzir/retirar autorização abaixo do executado + reservado falha; uma nova versão autorizada aumenta o limite total sem reiniciar consumo. Retries com idempotency key não duplicam alocação nem factos.
- `WorkExecutionParticipant` liga staff da mesma oficina; staff sem conta User ainda pode ser identificado. Desactivar membership não remove prova da execução passada.
- Evidence da aprovação referencia DocumentVersion com hash; falha de armazenamento não produz approval com evidência inexistente quando evidência é obrigatória.

## Histórico, corrections, documentos e publicação

- Order rejeitada/cancelada ou sem aprovação, execução efectiva e final inspection não gera event publicado.
- Snapshot do evento inclui dados executados (não só estimate), veículo, oficina, source order, actor, data e odómetro no momento exacto.
- Alterar Estimate/order depois de publicar não altera items/snapshot/PDF.
- Duas chamadas concorrentes de publicação da mesma order: apenas um event por unique key; retry recebe mesmo event; conteúdo divergente cria caminho de correction.
- Runtime não consegue UPDATE/DELETE a event/items/history audit.
- `MaintenanceCorrection` proposal e `MaintenanceCorrectionDecision` são separados e append-only. Várias decisions mantêm sequência/actor/reason/time; projection effective é reconstruível e não sobrescreve original.
- Correcção proposta, NEEDS_INFO, approve/reject, resubmission e eventual disputa respeitam policy aprovada e separação de duties.
- Document associations têm FKs reais por target (order, vehicle, reception, inspection, execution, event, correction); owner, source workshop e confidentiality class são preservados.
- PDF version guarda exact object bytes, SHA-256, snapshot digest, renderer/template version e `issued_at`; nova emissão cria nova DocumentVersion.
- Estimate, report técnico, invoice fiscal e payment receipt mantêm tipos e relações distintas; nenhum tipo é usado como substituto de outro.
- Evento, itens, audit, `OutboxMessage` e `DocumentGenerationJob` são commitados atomicamente no PostgreSQL; falha antes do commit não deixa publicação parcial.
- Outbox e generation job têm idempotency keys, lease expirável, estados definidos, retry/backoff, tentativas append-only e dead-letter/reprocessamento auditável.
- Crash depois do upload e antes do commit do PDF pode ser repetido com a mesma chave determinística; checksum evita overwrite/versão duplicada. Object orphaned pode ser reconciliado sem apagar versão referenciada.
- Falha de object storage mantém evento e job retryable/dead conforme política; não duplica event nem anuncia PDF pronto. Testar se a visibilidade do evento segue a decisão pendente PD-16.
- Upload/document classification impede acesso não autorizado; signed URL não pode sobreviver além da expiração definida/revogação suportada.
- Token QR bruto não persiste nem aparece nos logs; digest válido encontra somente projection pública allow-listed.

## Concorrência e transacções

- Erro em criação de order e filhos reverte tudo.
- Falha em audit/event no fecho não deixa order inconsistentemente publicada.
- Compare-and-swap/version ou lock impede transições concorrentes incompatíveis.
- Concorrência em ownership modifica projection apenas através de ledger + decision + revisão completa na mesma transacção; leitores vêem ponteiro antigo ou nova revisão pronta, nunca composição parcial.
- Concorrência ao confirmar VIN normalizado permite no máximo um estado verified corrente; o perdedor persiste como conflito explícito.
- Falha/retry do worker após cada fronteira (lease, render, upload, persistência da versão, ack outbox) converge para um job/artefacto idempotente ou estado DEAD explícito.
- Rollback devolve connection ao pool sem tenant/user settings residuais.
- Escritas de oficinas diferentes no mesmo vehicle preservam provenance independente; conflicts de identifiers/propriedade serializam, não sobrescrevem.

## Critérios de aceitação prioritários

1. **Cross-tenant:** order/customer/estimate de B não aparece nem muda em contexto A por qualquer endpoint ou SQL tenant-scoped.
2. **RLS limite conhecido:** contexto ausente bloqueia; demonstração documental deixa explícito que arbitrary SQL no runtime role pode redefinir custom GUC.
3. **Approval:** party sem authority não aprova; parcial aprova apenas quantity/item designado; não aprovado não executa; nova version requer nova decision.
4. **Ownership:** ledger imutável produz revisão completa/canónica com múltiplos owners permitidos; concorrência, conflitos e shares seguem decisão aprovada.
5. **Correction:** original continua byte-for-byte/row immutable; proposal + decision produzem apenas overlay aprovado.
6. **Publication:** corrida em dois requests cria exactamente um event, outbox e job para source order; itens e auditoria consistentes.
7. **Document/PDF:** object hash corresponde a versão exacta emitida; nova emissão não altera anterior.
8. **QR/grant:** member sem permission e grant revogado/expirado falham; rota pública não expõe PII/privado.
9. **Migration:** BD vazia e fixture anterior alcançam schema/policies iguais sem perda.

CI deve fornecer PostgreSQL descartável pinado, migration credentials e runtime role distintos. Não se declarou nenhum destes testes implementado; actualmente API não tem camada de persistência nem migrations.
