# Dwellio

Monorepo do **Dwellio (MVP v1)** — coordenação de tarefas domésticas com responsável, prazo e lembretes via push remoto.

## Estrutura

- `apps/api` — Back-end (Fastify 5, TypeScript, Zod, Drizzle ORM, PostgreSQL, Vitest)
- `apps/mobile` — App Mobile (React Native / Expo)
- `packages/shared` — `@dwellio/shared` (DTOs Zod, `AppError`, `ErrorCode` e utilitários compartilhados)
- `docs/` — Documentação de produto, arquitetura e planejamento

## Pré-requisitos

- **Node.js** 20+ e **npm**
- **Docker** + **Docker Compose** (para o PostgreSQL local)

## Como iniciar a API localmente

### 1. Instalar dependências e compilar o pacote compartilhado

Na raiz do repositório:

```bash
npm install
npm run build:shared
```

### 2. Configurar variáveis de ambiente

Copie `.env.example` para `.env` na raiz (ou em `apps/api/.env`) e gere chaves fortes:

```bash
cp .env.example .env
```

Para gerar `ENCRYPTION_KEY` (32 bytes / 64 caracteres hex):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Subir o PostgreSQL e rodar as migrations

```bash
docker compose up -d
npm run db:migrate -w dwellio-api
```

> Toda migration aplicada é auditada automaticamente na tabela `migration_audit`.

### 4. Iniciar o servidor em desenvolvimento

```bash
npm run dev -w dwellio-api
```

A API sobe por padrão em `http://localhost:3000` (health check em `GET /health`).

## Testes, Typecheck e Cobertura

```bash
# Testes de todos os workspaces
npm run test:run

# Typecheck em todos os workspaces
npm run typecheck

# Cobertura da API (mínimo 90%)
npm run coverage:api
```
