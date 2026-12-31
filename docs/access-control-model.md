# Modelo de identidade, propriedade e acesso ao histórico

**Estado:** recomendação de segurança; políticas comerciais/jurídicas pendentes. Ver [decisões pendentes](./decisions/product-decisions-pending.md).

## Identidades distintas

- **User:** identidade autenticável; pode ter várias memberships.
- **Workshop/Tenant:** organização e fronteira dos dados administrativos.
- **WorkshopMembership:** relação User–Workshop com estado. Roles são ligações explícitas `WorkshopMembershipRole` a instâncias `Role` da mesma oficina; só membership activa, role/permission válida e scope necessário autorizam operação.
- **Customer:** cadastro administrativo privado da oficina; não recebe login nem prova de titularidade.
- **VehicleOwner:** perfil privado de pessoa/organização que pode não ter conta; ligação a User exige verificação.
- **Vehicle:** identidade técnica global, independente de workshop e owner.
- **VehicleOwnershipHistory / Decision:** ledger imutável de claims, transfers, disputas e decisões.
- **VehicleOwnership:** projecção actualizável de um ou mais titulares actuais; é reconstruída do ledger e das decisões. Pode representar titularidade conjunta; não presume quota legal.
- **VehicleAccessGrant:** concessão explícita, scoped, temporal e revogável; não decorre automaticamente de propriedade antiga nem da criação de uma ordem.

Detalhes de campos, cardinalidades e regras de projecção ficam no [modelo v1.2](./data-model-v1.2.md), evitando duplicar a definição canónica de entidades.

Na ordem, Customer, VehicleOwner, responsável pelo pagamento e pessoa autorizada a aprovar são papéis distintos. `WorkOrderAuthorisedContact` precisa de capability e validade explícitas; nenhuma identidade ganha autoridade de approval por estar associada à ordem.

## Matriz recomendada de acesso

| Actor | Dados internos da oficina | Histórico global | Dados privados do owner |
|---|---|---|---|
| Membro da oficina | Só tenant da membership e permissions activas. | Apenas conteúdo permitido pela política/grant; trabalhar no veículo não revela automaticamente o histórico todo. | Sem acesso implícito. |
| Owner actualmente verificado | Nenhum acesso a customers/orders internos só por ser owner. | Conforme ownership verificada, grants e política aprovada. | Próprio perfil, ownership e grants permitidos. |
| Antigo owner | Nenhum acesso administrativo. | Sem acesso privado automaticamente após transferência; obrigações legais são tratadas em processo próprio. | Sem controlo do perfil do novo owner. |
| Oficina receptora | Apenas os próprios dados da oficina. | Grant válido e scoped; sem grant, apenas eventual resumo público aprovado. | Não recebe contactos do owner sem scope/base legal apropriados. |
| Visitante com QR | Nenhum. | Só projection pública allow-listed se aprovada e consentida conforme política. | Nunca. |
| Suporte/admin da plataforma | Sem acesso rotineiro. | Acesso excepcional, justificado, mínimo e auditado. | Sem acesso por defeito. |

## VehicleAccessGrant e scopes normalizados

`VehicleAccessGrant` escolhe **um** destinatário: `WORKSHOP` com `grantee_workshop_id`, ou `USER` com `grantee_user_id`. Um CHECK garante exactamente um target; constraints/relations garantem que destinatário e actor existem. O envelope imutável inclui veículo, concedente autorizado, `starts_at` e `expires_at`. Revogação é um evento append-only em `VehicleAccessGrantAudit`; não se actualiza `revoked_at` no envelope. O estado válido é calculado a partir do envelope e dos eventos de ciclo de vida.

Scopes ficam em catálogo (`AccessScope`) e tabela N:N (`VehicleAccessGrantScope`), não em array nem JSON. A tabela de junção tem unique (`grant_id`,`scope_id`); início/fim por scope só se forem necessários e aprovados. Os identificadores de scope são capabilities explícitas, versionadas e allow-listed; exemplos conceptuais:

- `vehicle:history:read_summary`
- `vehicle:history:read_restricted`
- `vehicle:documents:read:<class>` (usar classes/catálogo concreto em vez de string livre na implementação)
- `vehicle:history:contribute` (não substitui autorização de order nem aprovação de execução)

Cada operação verifica:

1. Identidade e estado da sessão.
2. Se actor é user grant recipient, grant válido e scope permitido; ou, se actua em nome de oficina, grant de workshop válido.
3. Para contexto de oficina, membership activa naquele workshop e permission do funcionário para a operação concreta.
4. Propriedade/decisão/grant aplicável ao recurso e janela temporal (`starts_at <= now < expires_at`, sem revogação). Ausência de `expires_at` só pode ser aceite se política aprovar grants sem expiração.
5. Classificação do documento e acesso ao recurso relacionado.

Grant a **workshop** não substitui verificação individual: membership revogada bloqueia imediatamente o funcionário mesmo que a oficina mantenha o grant. Grant a **User** permite apenas a capacidade individual concedida; para agir como funcionário/alterar order, continua a precisar de membership e permission. Revogar membership não apaga grants nem ledger, mas impede operações do utilizador no contexto daquele workshop. Decidir se o grant individual permanece utilizável para leitura pessoal depois da saída é política pendente.

Concessão, expiração, revogação e uso sensível geram `VehicleAccessGrantAudit`. Revogação invalida operações futuras; não pode retirar cópias que já tenham sido legalmente descarregadas. Transferência encerra grants emitidos pelo antigo owner conforme regra aprovada; não revogar silenciosamente grants de co-owners ou de outra origem.

## Fluxos

### Owner autenticado

Validar ligação verificada de User a VehicleOwner e ownership vigente/decision aprovada; resolver scopes; devolver apenas DTO allow-listed. Ownership em disputa pode suspender operações de gestão e concessão, segundo política aprovada, sem apagar ledger ou eventos técnicos.

### QR público

QR contém URL com token aleatório imprevisível (recomendação: pelo menos 256 bits); DB guarda digest, nunca token bruto. Token é bearer credential, revogável e rotacionável. Não logar token, VIN, matrícula ou PII. Endpoint público nunca serializa entidade ORM: lê apenas projection pública com campos explicitamente allow-listed.

Default recomendado: sem PII, VIN/matrícula, PDF, diagnóstico detalhado ou histórico completo. Conteúdo técnico público exige opt-in/política aprovada e pode ser revogado. Rate-limit, cache compatível com revogação e política de indexação são necessários. A QR pública não expõe API interna.

### Oficina receptora

Oficina cria a própria order; grant apenas autoriza scopes de leitura/contribuição de histórico e não dá acesso a dados administrativos da oficina de origem. Todas as requests com grant de workshop ainda verificam membership e permission individuais. Contribuição exige order elegível, execução verificada e publicação idempotente.

### Transferência, disputa e perda de conta

Transferência é sequência verificada de eventos e decisões, não update destrutivo. A projecção actualiza titulares em transacção; histórico técnico permanece ligado a Vehicle. Claims em conflito não se auto-resolvem. Recuperação de conta não altera ownership sem verificação independente. A evidência aceitável, períodos de disputa e efeitos em coproprietários dependem de aprovação.

## Limites de segurança

Conhecer UUID, VIN, matrícula, order number ou QR físico não é autorização. RBAC de workshop e grants de veículo são decisões distintas. RLS complementa a aplicação, mas não substitui autenticação, autorização por membership/scope, queries parametrizadas, privilégios mínimos ou logs auditáveis. O detalhe de threat model/pooling está em [multi-tenancy-and-vehicle-history.md](./multi-tenancy-and-vehicle-history.md).

## Fundação actual de identidade e tenant

Na fundação implementada, `carroemdia_runtime` tem apenas SELECT nas tabelas `users`, `workshops` e `workshop_memberships`. Não recebe INSERT, UPDATE ou DELETE nestas tabelas.

`users` é legível apenas para a identidade correspondente a `app.user_id`. `workshops` é legível apenas para a oficina correspondente a `app.tenant_id`. `workshop_memberships` é legível apenas para memberships cujo `user_id` corresponde a `app.user_id`, permitindo validar a membership antes de definir o tenant.

`withTenantTransaction` valida o UUID do utilizador e da oficina, define `app.user_id`, consulta uma membership ACTIVE sem `revoked_at` e sem bloqueio de linha, e só depois define `app.tenant_id`. O tenant recebido é selector; a membership é a prova de autorização.

A validação usa SELECT normal porque `FOR UPDATE` exigiria privilégio UPDATE e uma política UPDATE, introduzindo permissões administrativas que não estão aprovadas. Uma revogação concurrente após a validação inicial não é automaticamente interrompida por esta estratégia. Uma nova transacção não será autorizada se a membership já estiver revogada. A semântica de revogação estritamente imediata para transacções já autorizadas permanece uma decisão técnica/produto pendente.

## Aprovação necessária

Co-propriedade/verificação, consulta pública via QR, leitura por oficina, scopes/duração/transferência de grants, recuperação e acesso excepcional de suporte estão registados como questões abertas em [product-decisions-pending.md](./decisions/product-decisions-pending.md). Nenhuma regra comercial é considerada aprovada por este documento.
