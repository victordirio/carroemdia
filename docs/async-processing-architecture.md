# Arquitetura de Processamento Assínscrono

## Contexto e restrições

O CarroEmDia será alojado num ambiente serverless (Vercel + Nitro). Nas functions serverless:

- Não há processos residentes em memória entre invocations.
- Não é seguro usar timers (`setInterval`, `setTimeout`) para tarefas de fundo.
- Não é seguro iniciar tarefas após o envio de uma resposta HTTP: a function pode ser interrompida a qualquer momento.
- Não deve haver dependência de workers in-process no mesmo runtime que serve a API.

Portanto, todo o processamento assínscrono deve ser **durável**: persistido num meio externo (base de dados ou fila) e consumido por um mecanismo independente do ciclo HTTP.

## Tarefas futuras previstas

- Geração de PDFs (relatórios de intervenção, orçamentos, facturas).
- Processamento de fotografias (redimensionamento, otimização, análise).
- Notificações (email, SMS, WhatsApp — pendentes aprovação).
- Emails transacionais.
- Processamento de documentos (uploads, validação, armazenamento).
- Actualizações do histórico do veículo.
- Tarefas de manutenção preventiva (lembretes de revisão, limpeza de dados).

## Padrão Outbox (preservado)

O modelo de domínio já prevê o padrão **Outbox** (`OutboxMessage` / `DocumentGenerationJob`). Este padrão é mantido na nova arquitetura:

1. Dentro de uma transacção PostgreSQL, a aplicação grava:
   - os dados de negócio (ex: ordem de serviço concluída),
   - uma mensagem na tabela `OutboxMessage` com chave idempotente, estado e payload,
   - opcionalmente um `DocumentGenerationJob` para geração de PDF/documento.
2. Um consumidor separado lê a outbox, processa a tarefa e marca a mensagem como concluída ou em falha.
3. Se o processamento falhar, a mensagem retenta com backoff; após esgotar as tentativas, vai para dead-letter com auditoria.
4. O evento de negócio não é apagado se o processamento assínscorro falhar; o PDF/documento só fica disponível após a versão/hash ser persistida (ver PD-16).

## Estratégia recomendada (a aprovar)

Como não existem processos em memória, a execução de tarefas assínscronas deve recorrer a um dos seguintes mecanismos, avaliados sem impor dependência comercial antes de aprovação:

| Alternativa | Descrição | Prós | Contras / Notas |
|---|---|---|---|
| **Outbox + consumidor dedicado** | Tabela outbox no PostgreSQL consumida por um worker separado (serverless function ou serviço próprio). | Reusa o banco existente; idempotente por desenho; sem dependência comercial. | Requer infra de consumo (cron + function ou worker externo). |
| **Vercel Cron + serverless functions** | Tarefas disparadas por cron da Vercel que consomem a outbox e executam o trabalho em functions serverless. | Nativo da Vercel; sem infra adicional. | Limitado pelos timeouts das functions; tarefas muito longas precisam de chunking. |
| **Fila gerenciada (ex: Upstash, Inngest, Trigger.dev)** | Fila/workflow durável como serviço. | Durabilidade, retries, observabilidade prontos. | Dependência comercial; evitar lock-in antes de aprovação. |
| **BullMQ / Redis** | Fila baseada em Redis com worker próprio. | Maduro, rico em funcionalidades. | Requer instância Redis adicional; infra extra a gerir. |

**Recomendação inicial:** outbox PostgreSQL + consumidor via Vercel Cron + serverless functions (ou worker separado se o volume justificar). Nenhuma dependência comercial é imposta nesta fase.

## Propriedades do processamento

- **Idempotência:** cada tarefa tem uma chave idempotente; reexecuções não duplicam efeitos (ex: um PDF é gerado uma vez por evento).
- **Retries com backoff:** falhas transitórias (rede, provedor de email) retryam com atraso exponencial.
- **Dead-letter:** tarefas que esgotam retries são movidas para uma fila de dead-letter com auditoria, sem bloquear a outbox.
- **Estado auditável:** cada mensagem/job tem estados (`pendente`, `processando`, `concluído`, `falhou`, `dead-letter`) e timestamps.
- **Transacção única:** dados de negócio + outbox + job são gravados na mesma transacção PostgreSQL, garantindo consistência sem transacções distribuídas com object storage.

## O que NÃO fazer

- Não iniciar `setTimeout`/`setInterval` num handler Nitro para processar tarefas depois de responder.
- Não depender de variáveis globais ou memória in-process para estado de tarefas.
- Não executar geração de PDF ou processamento de imagem síncrono dentro do ciclo de resposta HTTP (estouro de timeout).
- Não expor o consumidor outbox diretamente ao frontend sem autenticação/autorização.

## Próximos passos (após aprovação)

1. Escolher o mecanismo de consumo (cron + function vs worker dedicado vs fila gerenciada).
2. Definir schema de `OutboxMessage` e `DocumentGenerationJob` no Drizzle (quando aprovado).
3. Implementar consumidor com retry/backoff e dead-letter.
4. Ligar os módulos de domínio (PDF, fotos, emails) ao consumidor através de serviços em `server/services/`.
