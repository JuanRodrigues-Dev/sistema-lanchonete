# Arquitetura, Stack e Identidade Visual — Explosão de Sabor

Documento de referência técnica do sistema da lanchonete **Explosão de Sabor**, estruturado com a mesma arquitetura e stack do projeto **CLAI**.

---

## 1. Estrutura do Monorepo

```plaintext
lanchonete/
├── apps/
│   ├── lanchonete-backend/       # Java 21 + Spring Boot 4.1 + Maven (br.com.lanchonete)
│   └── lanchonete-frontend/      # React 19 + TypeScript + Vite 8 + Tailwind CSS v4
├── gateway/
│   └── nginx.conf                # Proxy reverso Nginx (:80 -> /api/ com SSE + / SPA)
├── docs/
│   ├── assets/                   # Logo e materiais visuais
│   └── planejamento/             # Arquitetura e backlog de tasks
├── docker-compose-dev.yml        # PostgreSQL 17 + Backend + Frontend + Gateway
├── .env.example
├── .gitignore
└── README.md
```

---

## 2. Stack Tecnológica

### Backend (`apps/lanchonete-backend`)
- **Linguagem & Framework:** Java 21 + Spring Boot 4.1 + Maven.
- **Pacote base:** `br.com.lanchonete`, organizado por camadas (`controller` → `service` → `repository`, `model/entity`, `model/dto`, `config`).
- **Banco de Dados:** PostgreSQL 17 gerenciado por **Flyway** com `spring.jpa.hibernate.ddl-auto: validate` em todos os perfis (10 tabelas: `usuario`, `refresh_token`, `configuracao_loja`, `categoria`, `produto`, `cliente`, `cupom`, `pedido`, `item_pedido` com `observacao`, e `pagamento`).
- **Concorrência & Consistência:** `@Version` (lock otimista) na entidade `Pedido` para garantir atomicidade em `RN20` (assumir/confirmar/cancelar simultâneos), normalização de telefone (somente dígitos) e paginação (`Pageable`) na consulta histórica de pedidos.
- **Segurança:** Spring Security (stateless) + **JWT + Refresh Token Rotation (RTR)** + BCrypt.
  - Papéis internos: `ROLE_ADMIN`, `ROLE_BALCAO`, `ROLE_COZINHA`, `ROLE_ATENDENTE`.
  - Clientes fazem pedidos sem conta/login (RN01), consultando/cancelando pelo número do pedido + telefone normalizado.
- **Tempo Real:** **SSE (Server-Sent Events)** nativo do Spring (`SseEmitter`) para os canais `balcao`, `cozinha` e `pedido/{id}`, com reconexão autenticada via Refresh Token no frontend e alerta sonoro (Web Audio API) + cronômetro de espera no KDS.
- **Tratamento de Erros, Docs & API:** `@RestControllerAdvice` com `ProblemDetail` (RFC 7807), versionamento via header `X-API-Version: 1` e **Swagger/OpenAPI** (`springdoc-openapi`) ativo no perfil `dev` (`/api/swagger-ui.html`).
- **Testes:** JUnit 5 + **Testcontainers** (PostgreSQL 17 real; nunca usar H2).

### Frontend (`apps/lanchonete-frontend`)
- **Base:** React 19 + TypeScript + Vite 8.
- **Estilização:** **Tailwind CSS v4** (`@tailwindcss/vite`) com tokens `@theme` em `src/index.css` (sem arquivos `.css` soltos por componente).
- **Ícones & Tipografia:** `lucide-react` + `Plus Jakarta Sans` (`@fontsource-variable/plus-jakarta-sans`).
- **Roteamento & HTTP:** `react-router-dom` v7 + `axios` (interceptor de `401` com renovação compartilhada de Refresh Token).
- **Organização:** *Package by feature* (`src/features/`, `src/shared/`, `src/api/`, `src/types/`).
- **Qualidade:** `oxlint` + `vitest`.

---

## 3. Identidade Visual — Paleta "Explosão de Sabor"

Logo oficial salva em [logo-explosao-de-sabor.jpg](../assets/logo-explosao-de-sabor.jpg).

| Token (`@theme` Tailwind v4) | Hex | Aplicação |
| :--- | :--- | :--- |
| `--color-brand-600` | `#D91E18` | Cor primária (CTAs, cabeçalho do cliente, destaques da marca) |
| `--color-brand-700` | `#B01410` | Hover de botões primários e estados pressionados |
| `--color-brand-950` | `#231412` | Sidebar escura dos painéis internos (marrom-carvão quente do contorno) |
| `--color-brand-50` | `#FEF2F2` | Fundos suaves de destaque e alertas |
| `--color-cheddar-500` | `#FFB800` | Acento secundário (badge do carrinho, item ativo da sidebar, promoções) |
| `--color-cheddar-100` | `#FEF3C7` | Fundo suave de badges de atenção |
| `--color-brasa-500` | `#F26419` | Detalhes de gradiente (hero) e status "Em preparo" na cozinha |
| `--color-alface-600` | `#2E9E47` | Sucesso (Pago, Disponível, Concluído, indicador "Ao vivo") |
| `--color-surface-bg` | `#FAF8F5` | Fundo geral off-white quente |
| `--color-surface-card` | `#FFFFFF` | Cards, tabelas e modais (borda `#EAE3DC`) |
| `--color-ink-900` | `#1F1614` | Texto principal |
| `--color-ink-500` | `#63544F` | Textos secundários e rótulos |

---

## 4. Fluxo Git da Equipe (2 Desenvolvedores)

- **Branches principais:** `main` (estável) e `development` (integração). Nunca commitar direto nelas.
- **Branches de trabalho:** sempre a partir da `development` no formato `feature/T{id}-{descricao-curta}`, `fix/T{id}-{descricao}` ou `docs/T{id}-{descricao}`.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
- **Pull Requests:** sempre com base `development`, revisados e testados pelo outro desenvolvedor antes do merge.
- **Agent Log:** ao concluir cada task com auxílio de agente de IA, acrescentar uma entrada em `docs/agentes/AAAA-MM.md` contendo data, ID da task, branch, arquivos alterados, decisões tomadas, validação realizada e pontos pendentes de revisão.
