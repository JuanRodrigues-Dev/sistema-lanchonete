# Explosão de Sabor — Sistema de Gestão e Pedidos para Lanchonete

Sistema completo para gestão de cardápio digital, pedidos online (sem cadastro de cliente), PDV presencial, painel de balcão, fila da cozinha (KDS) em tempo real e relatórios gerenciais.

---

## Arquitetura do Monorepo

```plaintext
sistema-lanchonete/
├── apps/
│   ├── lanchonete-backend/     # API REST + SSE em Java 21 e Spring Boot 4.1
│   └── lanchonete-frontend/    # SPA em React 19, Vite 8, TypeScript e Tailwind CSS v4
├── gateway/
│   └── nginx.conf              # Proxy reverso Nginx (:80 -> /api/ com SSE e /)
├── docs/
│   ├── assets/                 # Logo oficial
│   └── planejamento/           # Arquitetura, stack e backlog de tasks
├── docker-compose-dev.yml      # Ambiente local (PostgreSQL 17, Backend, Frontend, Gateway)
└── .env.example
```

---

## Stack Tecnológica

- **Backend:** Java 21, Spring Boot 4.1, Maven, Spring Data JPA, Spring Security (JWT + Refresh Token Rotation), Flyway (`ddl-auto: validate`), Server-Sent Events (SSE), `springdoc-openapi` (Swagger em `dev`), Testcontainers.
- **Banco de Dados:** PostgreSQL 17.
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Axios, Lucide React, Plus Jakarta Sans, Oxlint, Vitest.
- **Gateway & Infra:** Nginx 1.27 e Docker Compose.

---

## Como Executar em Desenvolvimento

1. Crie o arquivo `.env.dev` na raiz a partir do modelo:
   ```powershell
   Copy-Item .env.example .env.dev
   ```
2. Suba apenas o banco de dados (para rodar backend/frontend localmente na IDE/terminal):
   ```powershell
   docker compose -f docker-compose-dev.yml --env-file .env.dev up -d db
   ```
3. Ou suba toda a stack integrada via gateway (`http://localhost`):
   ```powershell
   docker compose -f docker-compose-dev.yml --env-file .env.dev up --build -d
   ```

---

## Documentação e Planejamento

- [Arquitetura, Stack e Identidade Visual](docs/planejamento/arquitetura-e-stack.md)
- [Backlog de Tasks (Sprints 1 a 4)](docs/planejamento/backlog-tasks.md)

## Fluxo Git

- Branches principais: `main` e `development` (nunca commitar direto).
- Branches de trabalho: `feature/T{id}-{descricao}` criadas a partir de `development`.
- Commits no padrão *Conventional Commits* (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
