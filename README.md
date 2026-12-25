# CarroEmDia

**O teu carro. Toda a sua história.**

CarroEmDia é uma plataforma SaaS para gestão de oficinas e criação de um histórico digital universal de veículos. Cada automóvel terá uma identidade digital própria, consultável por QR Code. Oficinas autorizadas poderão acrescentar intervenções concluídas ao mesmo histórico, preservando a origem e a rastreabilidade de cada registo.

> Estado actual: esqueleto inicial do projecto. A autenticação, os módulos de negócio e o modelo definitivo da base de dados ainda serão implementados.

## Objectivos do produto

- Gerir oficinas, colaboradores, clientes e veículos.
- Registar ordens de serviço desde a recepção até à entrega.
- Documentar diagnóstico, orçamento, aprovação, execução e verificação.
- Gerar relatórios PDF por intervenção concluída.
- Manter um histórico técnico único por veículo, mesmo quando este passa por oficinas diferentes.
- Disponibilizar uma página pública/partilhável do veículo através de um QR Code permanente.
- Proteger dados pessoais e controlar o acesso aos registos técnicos.

## Arquitectura inicial

| Aplicação | Responsabilidade | Tecnologia |
|---|---|---|
| `apps/web` | Painel da oficina e página pública do veículo | Nuxt 4, Vue 3, TypeScript, Vite, Nitro, Tailwind CSS |
| `apps/api` | API REST de negócio, validação e regras de acesso | NestJS, TypeScript |
| `infrastructure` | Serviços locais de desenvolvimento | Docker Compose, PostgreSQL |
| `docs` | Decisões de produto, arquitectura e modelo de domínio | Markdown |

A aplicação web Nuxt (servida por Nitro) e a API REST NestJS são separadas. O NestJS permanece responsável pela lógica de negócio e persistência; o Nitro serve a aplicação e não duplica a API de negócio. A base de dados será centralizada, mas os dados operacionais de cada oficina terão isolamento lógico por organização. O histórico do automóvel será um agregado técnico partilhado, com registos atribuídos à oficina que os criou.

## Requisitos

- Node.js 24 LTS (24.15.0 ou superior) ou Node.js 26.
- pnpm 12 (o repositório fixa a versão 12.30.1).
- Docker Desktop com Docker Compose.
- Git.

Node.js 24 é a linha LTS recomendada para esta base, privilegiando compatibilidade e estabilidade. Consulte o [calendário oficial de versões do Node.js](https://github.com/nodejs/Release).

## Preparar o ambiente

1. Clone o repositório.
2. Copie `.env.example` para `.env` e altere a palavra-passe local (no PowerShell: `Copy-Item .env.example .env`).
3. Instale o pnpm 12.30.1, caso ainda não esteja instalado (`npm install --global pnpm@12.30.1`). Depois instale as dependências:

   ```bash
   pnpm install
   ```

4. Inicie o PostgreSQL:

   ```bash
   pnpm db:up
   ```

5. Inicie a API e a aplicação web:

   ```bash
   pnpm dev
   ```

Aplicações locais:

- Web Nuxt: http://localhost:3000
- Painel: http://localhost:3000/dashboard
- Página pública demonstrativa: http://localhost:3000/v/demo-token
- API: http://localhost:3001/api/v1/health
- Documentação da API: http://localhost:3001/api/docs

Para parar a base de dados: `pnpm db:down`.

## Estrutura do projecto

```text
carroemdia/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── health/
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   └── test/
│   └── web/
│       ├── app/
│       │   ├── components/
│       │   ├── layouts/
│       │   ├── pages/
│       │   ├── plugins/
│       │   └── composables/
│       └── nuxt.config.ts
├── docs/
├── infrastructure/
│   └── docker-compose.yml
├── .env.example
├── package.json
└── pnpm-workspace.yaml
```

O endereço da API no frontend é configurado através de `NUXT_PUBLIC_API_BASE` (por omissão, `http://localhost:3001/api/v1`). O Nuxt disponibiliza um cliente HTTP centralizado em `useApi()`; não contém lógica de negócio.

## Fluxo principal de uma intervenção

1. Receber o veículo e identificar o cliente.
2. Localizar ou criar o registo do veículo.
3. Abrir a ordem de serviço e registar data, quilometragem e condições de entrada.
4. Registar diagnóstico e orçamento.
5. Obter aprovação ou rejeição do cliente.
6. Executar os trabalhos autorizados e registar peças, materiais e responsáveis.
7. Adicionar fotografias, documentos e observações.
8. Realizar a verificação final.
9. Encerrar a ordem e emitir o relatório PDF.
10. Publicar a intervenção concluída no histórico universal do veículo.
11. Actualizar a página consultável por QR Code.
12. Entregar o veículo e acompanhar a próxima manutenção.

## Princípios importantes

- **Identidade do veículo não é identidade do proprietário:** a história técnica acompanha o automóvel.
- **Uma ordem pertence a uma oficina:** cada oficina gere as suas ordens, orçamentos, colaboradores e clientes.
- **O histórico é partilhado com proveniência:** cada intervenção publicada identifica a oficina e o responsável que a registou.
- **Registos concluídos não são apagados silenciosamente:** correcções devem gerar trilho de auditoria.
- **Privacidade por defeito:** a página QR pública não expõe dados pessoais do proprietário; dados sensíveis exigem autenticação ou autorização.
- **Orçamento não é manutenção realizada:** só intervenções concluídas e verificadas entram no histórico público como serviços executados.

## Licença

Ainda não foi atribuída uma licença. A decisão será tomada antes de tornar o repositório público ou aceitar contribuições externas.
