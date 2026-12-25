# Decisões de produto pendentes — dados v1.2

Este registo separa recomendações técnicas de decisões comerciais/jurídicas. **Todos os itens abaixo aguardam aprovação**; nenhuma alternativa é tratada como decisão já tomada. A implementação deve usar a opção marcada como recomendação apenas após autorização explícita. A especificação relacional de referência é [data-model-v1.2.md](../data-model-v1.2.md).

## PD-01 — Co-propriedade e quotas

1. **Pergunta:** um veículo pode ter vários titulares simultâneos? Devem ser exigidas percentagens que totalizem 100%, ou podem existir titulares conjuntos sem quotas declaradas?
2. **Alternativas:** (a) um titular activo; (b) vários titulares com percentagem obrigatória; (c) vários titulares com percentagem opcional e modalidade conjunta; (d) claims concorrentes até verificação.
3. **Consequências técnicas:** exclusão/unique por veículo simplifica projecção, mas impede copropriedade; quotas exigem validação transaccional da composição completa. A proposta v1.2 usa valor decimal exacto, soma exacta de 100% e nunca tolerância implícita; precisão e regra de arredondamento precisam de aprovação. Modalidade não especificada evita inventar direitos legais, mas não permite calcular shares.
4. **Recomendação:** suportar múltiplos titulares na estrutura; guardar percentagem opcional e distinção explícita entre quota percentual e titularidade conjunta não repartida. Não permitir simultaneamente claims incompatíveis como ownership verificada.
5. **Estado:** aguardando aprovação do responsável de produto/jurídico.

## PD-02 — Verificação, transferência, disputa e recuperação de ownership

1. **Pergunta:** que evidência comprova titularidade, que actores aprovam claims/transferências, e como proceder a disputa, co-owner discordante ou recuperação após perda de acesso?
2. **Alternativas:** (a) só documentos oficiais/manual review; (b) validação por códigos no veículo/documento e revisão; (c) combinação escalonada por risco; (d) ownership auto-declarada sem poderes privados até verificação.
3. **Consequências técnicas:** define estados de claim/decision, provas privadas, retenção, auditoria, prazos, suporte e se o owner pode conceder grants. Transferência precisa definir término de períodos, consentimentos de coproprietários e grants existentes. O ledger usa sequência por veículo e uma projection completa por revisão; backdating ou disputa pode exigir rebuild.
4. **Recomendação:** separar declaração de ownership verificada; permitir registar claim pendente, mas não conceder grants privados nem direitos de owner até cumprir verificação aprovada. Disputa suspende alterações sensíveis sem apagar o ledger.
5. **Estado:** aguardando aprovação e revisão jurídica.

## PD-03 — Consulta pública via QR Code

1. **Pergunta:** qual conteúdo fica disponível sem autenticação e quem escolhe a visibilidade?
2. **Alternativas:** (a) só existência de página/histórico; (b) resumo técnico sem dados pessoais; (c) eventos selecionados pelo owner; (d) histórico completo; (e) QR abre sempre login.
3. **Consequências técnicas:** determina se existe projection pública, consentimento por evento, cache, indexação, risco de enumeração e quais documentos/odómetro podem ser expostos. Token QR é bearer credential e pode ser fotografado/copied.
4. **Recomendação:** default de menor privilégio: apenas página neutra sem PII, sem VIN/matrícula, PDF ou diagnóstico; qualquer conteúdo técnico exige opt-in explícito/revogável e allow-list. O token deve ser aleatório, armazenado por digest e revogável.
5. **Estado:** aguardando aprovação do responsável de produto e revisão de privacidade.

## PD-04 — Acesso de oficinas ao histórico anterior

1. **Pergunta:** uma oficina que recebe o veículo pode ver eventos publicados por outras oficinas, e quais campos?
2. **Alternativas:** (a) nenhum histórico anterior sem consentimento; (b) resumo público; (c) owner concede grant temporário; (d) oficina pode ler história técnica completa ao abrir order; (e) modelo híbrido por categoria/campo.
3. **Consequências técnicas:** controla leakage entre organizações, query projection, RLS/grants, auditoria de consultas e conteúdo PDF/anexos. A oficina pode contribuir para histórico sem ganhar acesso retroactivo.
4. **Recomendação:** contribution e read são capabilities separadas; sem grant, apenas eventual resumo público aprovado. Grant não expõe customer/contactos ou dados administrativos da oficina de origem.
5. **Estado:** aguardando aprovação.

## PD-05 — Destinatários, scopes e duração dos grants

1. **Pergunta:** quais scopes existem, quem pode concedê-los e qual validade/revogação se aplica a grants para oficina ou utilizador?
2. **Alternativas:** (a) grants apenas a oficinas; (b) apenas users; (c) ambos; (d) duração fixa curta; (e) validade vinculada à order, com scopes separados para consulta e documentos.
3. **Consequências técnicas:** define schema de `AccessScope` e `VehicleAccessGrantScope`, auditoria, expiração, cache/revogação e política no desligamento do staff. Grant oficina exige em cada request membership activa e permission do funcionário; grant User não substitui membership para operar em nome da oficina.
4. **Recomendação:** suportar os dois tipos no modelo; início/fim/revogação por grant e scopes em tabela normalizada. Revogar membership bloqueia o funcionário em contexto da oficina mesmo com grant concedido à oficina; transferir owner invalida grants concedidos pelo antigo titular salvo regra expressa em contrário.
5. **Estado:** aguardando aprovação de scopes, duração e efeitos da transferência.

## PD-06 — Aprovação integral/parcial, evidência e trabalhos adicionais

1. **Pergunta:** podem EstimateItems ser aprovados parcialmente? Que canais/provas são válidos e como autorizar trabalho não previsto após aprovação?
2. **Alternativas:** (a) aprovação/rejeição só integral; (b) por item; (c) por grupo de itens; (d) aprovação digital, presencial com assinatura, verbal registada, ou combinação; (e) bloquear sempre adicional até nova aprovação.
3. **Consequências técnicas:** determina autorização por item/quantidade, evidência e immutable approvals, validade por versão e ligação `WorkExecutionItem → WorkOrderWorkScope → EstimateApproval`. Uma quantidade parcial aprovada é expressa na unidade do scope. Aprovar uma versão não autoriza itens de versão posterior; alterações exigem nova decisão. Retirada durante execução não pode apagar trabalho executado nem ignorar reservas activas.
4. **Recomendação:** modelar decisão explícita por item e quantidade, com batch que preserve versão/conteúdo exacto mostrado. Item sem decision APPROVED não é autorizado. Trabalho adicional requer nova proposta/aprovação antes de alocar/iniciar; eventual excepção emergencial deve ser definida e auditada separadamente.
5. **Estado:** aguardando aprovação comercial e jurídica.

## PD-07 — Correcções do histórico técnico

1. **Pergunta:** quem pode propor, decidir e aplicar uma correcção; requer aprovação independente, do owner ou da oficina de origem?
2. **Alternativas:** (a) oficina de origem propõe e aprova; (b) origem propõe, reviewer separado decide; (c) owner pode contestar, platform resolve; (d) dupla aprovação para categorias sensíveis.
3. **Consequências técnicas:** define transitions de `MaintenanceCorrectionDecision`, separação de duties, SLA/disputa, overlay público e se correcção aceita altera páginas anteriores ou só apresentação actual. Facto original não pode ser sobrescrito.
4. **Recomendação:** proposal e decisions append-only separados; aceitar apenas overlay/versionamento auditável após decisão. Não auto-aprovar por omissão; ocultação/rectificação legal tem fluxo específico.
5. **Estado:** aguardando aprovação e revisão jurídica.

## PD-08 — Papéis personalizados por oficina

1. **Pergunta:** cada oficina pode criar roles/permissions ou escolhe apenas papéis fixos de sistema?
2. **Alternativas:** (a) catálogo fixo; (b) roles custom compostos de permissions; (c) papéis fixos mais extensões limitadas.
3. **Consequências técnicas:** roles custom acrescentam tenant-scoped Role, `WorkshopMembershipRole` com FKs compostas, editor/admin, migração de permissions e risco de privilege escalation; roles fixos simplificam suporte/auditoria. A proposta v1.2 mantém templates globais não atribuíveis directamente e cria instâncias de role dentro de cada oficina.
4. **Recomendação:** começar com catálogo fixo granular e documentado; manter modelagem capaz de customizar apenas se produto justificar. Nunca permitir que um role conceda permissions acima do próprio actor.
5. **Estado:** aguardando aprovação.

## PD-09 — Retenção, privacidade e confidencialidade de documentos

1. **Pergunta:** quanto tempo guardar fotos, dados de contacto, PDFs, aprovações e evidências; quais documentos são visíveis a owner, oficina receptora ou público?
2. **Alternativas:** (a) política única por categoria; (b) períodos por finalidade/jurisdição; (c) owner controla visibilidade onde legalmente permitido; (d) retenção legal fixa com acesso restrito.
3. **Consequências técnicas:** object storage lifecycle, legal hold, backups, cifragem, malware scan, eliminação/anonymização, signed URL, classificação e associação explícita ao recurso. Reverter URL não recupera download já efectuado.
4. **Recomendação:** classificar cada documento como `WORKSHOP_INTERNAL`, `OWNER_PRIVATE`, `HISTORY_RESTRICTED` ou `PUBLIC_APPROVED`; negar público por default. Aprovar prazos por jurisdição antes de dados reais.
5. **Estado:** aguardando aprovação de produto, privacidade e jurídico.

## PD-10 — Identificadores e catálogo de especificações do veículo

1. **Pergunta:** que formas de VIN/chassis e regras de normalização são aceites, quem valida conflitos, e haverá catálogo interno de marcas/modelos?
2. **Alternativas:** (a) validação estrita do VIN standard; (b) standard mais valores não standard pendentes; (c) integrar serviço externo; catálogo interno obrigatório/opcional.
3. **Consequências técnicas:** uniqueness parcial global para VIN verificado corrente, tratamento de importados/clássicos, UX/resolução de conflitos, normalização por jurisdição e manutenção de catálogo. Uma colisão não faz merge: a nova verificação fica em conflito e exige resolução explícita. API externa introduz custo, dependência, privacidade e disponibilidade.
4. **Recomendação:** identidade interna independente; validar VIN standard quando aplicável, permitir claim não verificada para casos não standard; catálogo local opcional com aliases, sem dependência de serviço externo.
5. **Estado:** aguardando aprovação.

## PD-11 — Catálogo, filiais e staff

1. **Pergunta:** multi-filial e perfis de staff são necessários no primeiro release? Serviço/peças são catálogo gerido ou texto snapshot?
2. **Alternativas:** (a) uma filial e staff ligados só a User; (b) branches e WorkshopStaff desde já; (c) catálogo de serviços/peças central ou por oficina.
3. **Consequências técnicas:** Branch adiciona FK opcional a orders; staff separado permite atribuir execução a pessoas sem login. Catálogo requer versionamento de preço/descrição e snapshot em estimate/execution.
4. **Recomendação:** prever `WorkshopBranch` mínimo e `WorkshopStaff`/`WorkExecutionParticipant` no núcleo; diferir catálogo `WorkshopService`/`WorkshopPart`, preservando snapshot de descrição/preço nas linhas.
5. **Estado:** aguardando priorização de produto.

## PD-12 — Inventory, pagamentos e facturação fiscal

1. **Pergunta:** quais jurisdições/obrigações e integrações serão suportadas para stock, pagamento e factura fiscal?
2. **Alternativas:** (a) adiar estes domínios; (b) registar apenas comprovativos externos; (c) criar ledgers e integração fiscal por jurisdição.
3. **Consequências técnicas:** inventory requer unidades/reservas/movements/custos e reconciliação; payments requer idempotência, refunds, gateway e estados; Invoice requer sequência fiscal, imutabilidade, retenção e compliance. Não são extensões triviais do Estimate.
4. **Recomendação:** separar módulos e documentos. Adiar `Inventory`, `StockMovement`, `Payment` e `Invoice` até requisitos de negócio e jurídicos definidos; nunca representar pagamento/factura usando Estimate ou relatório técnico.
5. **Estado:** aguardando roadmap e avaliação jurídica/financeira.

## PD-13 — RLS, roles PostgreSQL e ameaça de SQL arbitrário

1. **Pergunta:** aprovar RLS com contexto tenant-local por transacção como defesa complementar, e a postura face a comprometimento de SQL no role de runtime?
2. **Alternativas:** (a) filtros da aplicação apenas; (b) filtros + RLS com custom GUC; (c) roles/credenciais segregadas por tenant; (d) databases separadas para tenants de maior risco.
3. **Consequências técnicas:** custom GUC evita fuga acidental entre transacções/pool, mas o mesmo role pode chamar `set_config` se conseguir executar SQL arbitrário; não constitui fronteira contra SQL injection/RCE na aplicação. Segregação forte aumenta conexões, gestão de secrets e operação.
4. **Recomendação:** shared schema + RLS + role de runtime mínimo, transacções e queries parametrizadas; declarar explicitamente que isto não defende contra SQL arbitrário pelo mesmo role. Avaliar isolamento físico/credentials por tenant para requisitos de assurance maiores.
5. **Estado:** aguardando aprovação técnica e de risco.

## PD-14 — ORM e processo de migrations

1. **Pergunta:** aprovar Drizzle e gestão de migrations SQL revista, separada do processo de runtime?
2. **Alternativas:** (a) Drizzle; (b) Prisma com SQL custom; (c) TypeORM; migrations automáticas vs passo de deploy controlado.
3. **Consequências técnicas:** muda autoria de schema, geração, revisão de SQL, integração Nest e tooling. Nenhuma escolha altera a exigência de constraints reais PostgreSQL e testes RLS com roles reais.
4. **Recomendação:** Drizzle permanece recomendado por transparência SQL e controle PostgreSQL; executar migrations por role dedicado em deploy, não por request/bootstrap da API.
5. **Estado:** proposta do ADR-002, aguardando autorização explícita do responsável pelo projecto.

## PD-15 — Partes da ordem e autoridade para aprovar

1. **Pergunta:** quem pode ser cliente, titular do veículo, responsável pelo pagamento e pessoa autorizada a aprovar; que prova e canais tornam a autorização válida?
2. **Alternativas:** (a) Customer aprova por defeito; (b) owner verificado aprova por defeito; (c) qualquer pessoa indicada pela oficina; (d) uma authority explícita por ordem, concedida por actor elegível e com evidência/canal aprovados.
3. **Consequências técnicas:** estas identidades não são equivalentes. A proposta v1.2 separa `WorkOrderParty` e `WorkOrderAuthorisedContact`, guarda capabilities, intervalo de validade, evidência e actor que registou; cada approval valida autoridade no instante e o digest da versão apresentada. Definir representante de empresa/menor, autorização presencial/verbal/digital, revogação e conflito entre pagador e aprovador.
4. **Recomendação:** authority explícita e scoped à ordem; Customer/VehicleOwner/pagador não recebem implicitamente `APPROVE_ESTIMATE`. Guardar evidência immutable e identidade do funcionário registador; limitar PII ao necessário.
5. **Estado:** aguardando aprovação de produto e revisão jurídica.

## PD-16 — Visibilidade do histórico enquanto o PDF é gerado

1. **Pergunta:** pode um evento de manutenção ficar visível no histórico logo após o commit PostgreSQL, mesmo se o PDF continuar pendente/falhar, ou a geração do PDF é pré-requisito de publicação/visibilidade?
2. **Alternativas:** (a) publicar evento atomicamente e disponibilizar PDF quando pronto; (b) manter evento oculto até `DocumentGenerationJob` concluir; (c) evento visível apenas a actores autorizados enquanto documento está pendente.
3. **Consequências técnicas:** PostgreSQL e object storage não partilham transacção distribuída. A proposta v1.2 grava evento, itens, audit, outbox e job na mesma transacção; retries são idempotentes, e PDF só é anunciado após persistência da versão/hash. A alternativa (b) exige projection/gate de publicação e política de falha/retentativa, sem apagar evento nem duplicar a source order.
4. **Recomendação:** separar existência/publicação do facto técnico da disponibilidade do artefacto PDF; expor estado explícito e nunca criar link até versão pronta. Se requisito jurídico/comercial exigir PDF antes de visibilidade, adoptar gate explícito.
5. **Estado:** aguardando aprovação do responsável de produto e revisão jurídica.

## PD-17 — Granularidade das quotas de copropriedade

1. **Pergunta:** qual precisão e regra de arredondamento devem ser aceites quando quotas percentuais têm fracções não terminantes (por exemplo, divisão em partes iguais)?
2. **Alternativas:** (a) escala decimal fixa com soma exacta de 100%; (b) quotas racionais numerator/denominator; (c) shares sem percentagem legal e sem cálculo percentual.
3. **Consequências técnicas:** escala fixa simplifica constraint transaccional, mas requer distribuir resíduos; racionais complicam somas/índices e apresentação; shares não repartidas não permitem cálculo automático. A composição publicada deve ser completa e internamente consistente.
4. **Recomendação:** começar com escala decimal exacta aprovada pelo produto/jurídico, soma exacta e sem tolerância silenciosa; qualquer residual fica explícito no fluxo de atribuição, não é ajustado automaticamente.
5. **Estado:** aguardando aprovação de produto/jurídico; depende de PD-01.
