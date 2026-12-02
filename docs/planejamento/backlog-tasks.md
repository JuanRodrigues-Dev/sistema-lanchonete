# Backlog de Tasks — Explosão de Sabor (2 Desenvolvedores • Mesclado)

Divisão em **22 tasks (`T01` a `T22`)** distribuídas em **4 Sprints**, planejada para **2 desenvolvedores atuando de forma mesclada (full-stack)** — ambos trabalham tanto no Backend quanto no Frontend ao longo das sprints, mas sempre em arquivos/módulos independentes para evitar conflitos de merge.

> **Estimativa total:** ~76 horas (~38h por desenvolvedor).

---

## Sprint 1 — Fundação, Identidade Visual e Autenticação com RTR
*Objetivo: subir o monorepo no Docker, banco migrado pelo Flyway, login funcionando de ponta a ponta com Refresh Token Rotation e base visual com a paleta Explosão de Sabor.*

### `T01` — Setup do Monorepo, Docker Compose e Gateway Nginx
- **Responsável sugerido:** Dev 1 | **Camada:** Infra | **Estimativa:** 2h | **Depende de:** —
- **Escopo:**
  - Inicializar estrutura do monorepo (`apps/`, `gateway/`, `.gitignore`, `.env.example`, `README.md`).
  - Criar `docker-compose-dev.yml` com PostgreSQL 17 (`healthcheck`), backend, frontend e gateway Nginx.
  - Configurar `gateway/nginx.conf` roteando `/` → frontend, `/api/` → backend e `/api/eventos/` com `proxy_buffering off` para SSE.
- **Pronto quando:** `docker compose -f docker-compose-dev.yml config` valida sem erros e o banco sobe saudável.

### `T02` — Setup Base do Backend Spring Boot 4 + Flyway + Schema V1 + OpenAPI
- **Responsável sugerido:** Dev 1 | **Camada:** Backend | **Estimativa:** 4h | **Depende de:** T01
- **Escopo:**
  - Criar projeto Maven em `apps/lanchonete-backend` (Java 21, Spring Boot 4.1, pacote `br.com.lanchonete`, `Dockerfile`).
  - Configurar `application.yaml` e `application-dev.yaml` (sem defaults inseguros no perfil base; `ddl-auto: validate`) + **Swagger/OpenAPI** (`springdoc-openapi`) habilitado em `dev` (`/api/swagger-ui.html`).
  - Criar `V1__create_initial_schema.sql` com as **10 tabelas** (`usuario`, `refresh_token`, `configuracao_loja`, `categoria`, `produto`, `cliente`, `cupom`, `pedido` com coluna `versao` para `@Version`, `item_pedido` com `observacao VARCHAR(255)` e `pagamento`), constraints e índices.
  - Criar `GlobalExceptionHandler` retornando `ProblemDetail` (RFC 7807), tratando inclusive `ObjectOptimisticLockingFailureException` como `409 Conflict`.
- **Pronto quando:** Backend sobe conectado ao PostgreSQL, Flyway aplica V1, Hibernate valida o schema e Swagger UI abre em `/api/swagger-ui.html`.

### `T03` — Segurança JWT + Refresh Token Rotation (RTR) + Seed Dev
- **Responsável sugerido:** Dev 2 | **Camada:** Backend | **Estimativa:** 4h | **Depende de:** T02
- **Escopo:**
  - Implementar `SecurityConfig` (stateless, CORS, rotas públicas vs. protegidas por role), `JwtService` e `JwtAuthenticationFilter` (validando assinatura e `usuario.ativo = true`).
  - Implementar `POST /auth/login`, `POST /auth/refresh` (rotação e revogação do token antigo), `POST /auth/logout` e `GET /auth/me`.
  - Criar `DemoDataSeeder` (perfil `dev`) com as contas `admin.demo`, `atendente.demo`, `balcao.demo`, `cozinha.demo` (senha `Lanche123!`), categorias, produtos e cupom `DEMO10`.
- **Pronto quando:** Fluxo login → me → refresh → logout funciona e refresh token reutilizado retorna `401`.

### `T04` — Setup Base do Frontend React 19 + Tailwind v4 + Paleta da Logo
- **Responsável sugerido:** Dev 2 | **Camada:** Frontend | **Estimativa:** 3h | **Depende de:** T01
- **Escopo:**
  - Criar projeto Vite + React 19 + TypeScript em `apps/lanchonete-frontend` com Tailwind CSS v4, `lucide-react`, `react-router-dom`, `axios`, `@fontsource-variable/plus-jakarta-sans`, `oxlint` e `vitest`.
  - Configurar `src/index.css` com `@theme` da paleta **Explosão de Sabor** e copiar a logo para `src/assets/`.
  - Criar `Dockerfile` multi-stage e `nginx.conf` do frontend.
- **Pronto quando:** `npm run dev`, `npm run lint` e `npm run build` passam limpos.

### `T05` — Cliente HTTP (`http.ts`) com Interceptor RTR + AuthContext + LoginPage
- **Responsável sugerido:** Dev 1 | **Camada:** Frontend | **Estimativa:** 4h | **Depende de:** T03, T04
- **Escopo:**
  - Criar `src/api/http.ts` com `X-API-Version: 1`, envio de `Authorization: Bearer` e interceptor `401` com fila/renovação compartilhada de refresh token.
  - Criar `AuthProvider`, `ProtectedRoute` (por papel) e `LoginPage` com a logo **Explosão de Sabor** e botões de acesso rápido demo.
  - Criar testes unitários em `src/api/http.test.ts` (Vitest) validando renovação 401 e logout.
- **Pronto quando:** Login autentica na API real, renovação automática passa no `npm test` e redirecionamento por papel funciona.

### `T06` — Layouts (`LayoutCliente`, `LayoutInterno`) e Componentes Compartilhados
- **Responsável sugerido:** Dev 2 | **Camada:** Frontend | **Estimativa:** 3h | **Depende de:** T04
- **Escopo:**
  - Criar `LayoutCliente` (topbar vermelha `#D91E18` sticky com logo, links ativos, badge do carrinho em `#FFB800` e rodapé com acesso da equipe).
  - Criar `LayoutInterno` (sidebar escura `#231412` responsiva com menu dinâmico por papel, avatar e botão sair).
  - Criar componentes em `src/shared/`: `ToastProvider`/`useToast`, `BadgeStatus`, `Modal`, `EmptyState`, `AlertMessage` e `Skeleton`.
- **Pronto quando:** Ambos os layouts renderizam responsivamente em desktop e mobile com acessibilidade básica.

---

## Sprint 2 — Catálogo, Cupons e Jornada Pública do Cliente
*Objetivo: cliente navega pelo cardápio sem login, aplica cupons, monta carrinho e finaliza pedido online.*

### `T07` — API de Categorias, Produtos e Configurações da Loja
- **Responsável sugerido:** Dev 1 | **Camada:** Backend | **Estimativa:** 4h | **Depende de:** T03
- **Escopo:**
  - Implementar entidades/DTOs/services/controllers de `Categoria` (`/categorias`), `Produto` (`/produtos`) e `ConfiguracaoLoja` (`GET /configuracoes` público; `PUT /configuracoes` restrito a `ROLE_ADMIN` para `loja_aberta`, `taxa_entrega_padrao`, `tempo_estimado_minutos` e `whatsapp_loja`).
  - `GET` de categorias e produtos público (com filtro `?apenasDisponiveis=true` e `?categoriaId=`); escrita restrita a `ROLE_ADMIN`.
  - Ao excluir produto que já possui histórico em `item_pedido`, apenas marcar `disponivel = false` em vez de quebrar FK.
- **Pronto quando:** CRUD completo e configurações da loja validados com status HTTP corretos (`200`, `201`, `204`, `404`, `409`).

### `T08` — API de Cupons (CRUD Admin + Validação Pública)
- **Responsável sugerido:** Dev 2 | **Camada:** Backend | **Estimativa:** 3h | **Depende de:** T03
- **Escopo:**
  - Implementar `GET/POST/PUT /cupons` e `PATCH /cupons/{id}/status` (`ROLE_ADMIN`).
  - Implementar `POST /cupons/validar` (público — UC05): verifica existência, `ATIVO`, intervalo de datas civis (`LocalDate`), valor mínimo e calcula desconto (percentual ≤ 100%, nunca maior que o subtotal).
- **Pronto quando:** Cupons percentuais e fixos validam corretamente sem problemas de fuso horário.

### `T09` — API de Pedidos (Criação Online/Presencial + Consulta/Cancelamento Cliente)
- **Responsável sugerido:** Dev 1 | **Camada:** Backend | **Estimativa:** 4h | **Depende de:** T07, T08
- **Escopo:**
  - `POST /pedidos`: aceita cliente sem token (`ONLINE` → valida `loja_aberta = true` e nasce `NOVO_PEDIDO`) ou Atendente autenticado (`PRESENCIAL` → nasce `CONFIRMADO`).
  - Normalização de telefone (somente dígitos) no upsert de `Cliente` (RN01) e em todas as buscas por telefone; suporte a `observacao` opcional por item do pedido.
  - Cálculo server-side de subtotal, taxa de entrega (lida de `configuracao_loja`), desconto e total; validação de troco somente para `ENTREGA + DINHEIRO`; criação automática de `Pagamento` (`PENDENTE`).
  - `GET /pedidos/{id}/status-cliente?telefone=...` e `POST /pedidos/{id}/cancelar-cliente` (UC11 — permitido enquanto `NOVO_PEDIDO` ou `AGUARDANDO_CONFIRMACAO`).
- **Pronto quando:** Pedidos online e presenciais persistem com todas as regras de negócio validadas no backend e telefone normalizado.

### `T10` — Telas de Cardápio e Detalhe do Produto
- **Responsável sugerido:** Dev 2 | **Camada:** Frontend | **Estimativa:** 4h | **Depende de:** T06, T07
- **Escopo:**
  - `CardapioPage`: hero temático **Explosão de Sabor** exibindo status `Loja Aberta` (com tempo estimado) ou banner `Loja Fechada no momento` vindo de `/configuracoes`, pílulas de categoria, campo de busca em tempo real, cards com foto/placeholder, badge de quantidade no carrinho e skeletons.
  - `ProdutoDetalhePage`: visualização ampliada, badge de disponibilidade, campo opcional de observação ("ex: sem cebola") e seletor de quantidade antes de adicionar.
- **Pronto quando:** Cliente consegue filtrar, buscar e adicionar produtos (com observação) ao carrinho com feedback via toast.

### `T11` — Carrinho com Observações e Revalidação Automática de Cupom
- **Responsável sugerido:** Dev 1 | **Camada:** Frontend | **Estimativa:** 3h | **Depende de:** T06, T08
- **Escopo:**
  - Criar `CarrinhoProvider` com persistência em `localStorage`, suporte a `observacao` editável por item e regra UC04 (diminuir de 1 para 0 remove o item).
  - Revalidar cupom automaticamente via `POST /cupons/validar` sempre que o subtotal mudar (removendo se cair abaixo do mínimo).
  - Criar `CarrinhoPage` em 2 colunas (lista de itens com campo de observação + card de cupom e resumo financeiro).
- **Pronto quando:** Alterar quantidades/observações recalcula subtotal, desconto e total em tempo real.

### `T12` — Checkout Online e Confirmação de Pedido
- **Responsável sugerido:** Dev 2 | **Camada:** Frontend | **Estimativa:** 4h | **Depende de:** T09, T11
- **Escopo:**
  - `CheckoutPage` em 3 etapas visuais: Forma de Consumo (`Entrega` com taxa dinâmica vinda de `/configuracoes`, `Retirada`, `No local`), Identificação (com máscara de telefone)/Endereço/Mesa e Forma de Pagamento (`PIX`, `Cartão`, `Dinheiro` + troco condicional).
  - Bloqueio amigável caso a loja esteja fechada (`lojaAberta = false`), resumo lateral fixo e tela de confirmação com número do pedido e link para acompanhamento.
- **Pronto quando:** Pedido online é enviado à API, carrinho é limpo e cliente é direcionado ao acompanhamento.

---

## Sprint 3 — Tempo Real (SSE), Fluxo Operacional e Acompanhamento
*Objetivo: ciclo operacional completo em tempo real — Cliente acompanha, Balcão assume/confirma/recebe, Cozinha prepara e Atendente lança pedidos presenciais.*

### `T13` — API de Máquina de Estados do Pedido + Lock Otimista + Paginação + Pagamentos
- **Responsável sugerido:** Dev 2 | **Camada:** Backend | **Estimativa:** 4h | **Depende de:** T09
- **Escopo:**
  - `GET /pedidos` com JPA `Specification` (filtros combinados, `?apenasMeus=true` para Atendente e suporte a `Pageable` retornando `Page<PedidoResponse>`) e `GET /pedidos/fila-cozinha` (ordenado por `horaChegadaCozinha` — RN03).
  - Transições protegidas com `@Version` (lock otimista — RN20): `PATCH /pedidos/{id}/assumir`, `confirmar`, `encaminhar-cozinha`, `iniciar-preparo`, `concluir`, `avancar-status` e `cancelar` (motivo obrigatório — RN08; cancela pagamento junto).
  - `PagamentoController`: `PATCH /pagamentos/{pedidoId}/registrar`, `fiado` e `status`.
- **Pronto quando:** Todas as transições respeitam papéis, concorrência otimista retorna `409 Conflict` e listagem histórica pagina corretamente.

### `T14` — Serviço e Endpoints de Tempo Real (SSE)
- **Responsável sugerido:** Dev 1 | **Camada:** Backend | **Estimativa:** 3h | **Depende de:** T13
- **Escopo:**
  - Criar `EventoSseService` gerenciando `SseEmitter`s por canal (`balcao`, `cozinha`, `pedido:{id}`) com remoção automática em timeout/erro e evento de heartbeat.
  - Criar `EventoSseController`: `GET /eventos/balcao`, `GET /eventos/cozinha` e `GET /eventos/pedidos/{id}?telefone=...` (com telefone normalizado).
  - Disparar `notificarPedidoAtualizado(pedidoId)` em todas as mutações de `PedidoService` e `PagamentoService`.
- **Pronto quando:** Eventos SSE chegam em tempo real via gateway Nginx sem buffering.

### `T15` — Helper SSE (com RTR) + Tela Acompanhar Pedido (Tempo Real)
- **Responsável sugerido:** Dev 1 | **Camada:** Frontend | **Estimativa:** 3h | **Depende de:** T12, T14
- **Escopo:**
  - Criar `src/api/sse.ts` com reconexão automática, streaming autenticado (`fetch` com `Authorization: Bearer`) renovando o access token via refresh antes de reconectar em caso de expiração (`401`), e `EventSource` para o cliente.
  - Criar `AcompanharPedidoPage`: busca por número + telefone (com máscara), timeline completa até entrega/retirada/mesa, indicador "Ao vivo" e modal de cancelamento (UC11).
- **Pronto quando:** Mudança de status no Balcão/Cozinha atualiza a tela do cliente automaticamente e o SSE dos painéis sobrevive à rotação de token.

### `T16` — Painel do Balcão (Tempo Real + Alerta Sonoro)
- **Responsável sugerido:** Dev 2 | **Camada:** Frontend | **Estimativa:** 4h | **Depende de:** T06, T14, T15
- **Escopo:**
  - `PainelBalcaoPage` conectado ao SSE `/eventos/balcao`, alerta sonoro discreto (Web Audio API, com botão de silenciar) na chegada de novo pedido online, abas rápidas por status, ações de Assumir, abrir WhatsApp, Confirmar, Avançar pós-conclusão, Receber/Fiado/Quitar, modal de ficha completa (exibindo observações dos itens) e modal de cancelamento.
- **Pronto quando:** Operador do balcão é alertado em tempo real e gerencia pedidos online e presenciais de ponta a ponta.

### `T17` — Fila da Cozinha KDS (Tempo Real + Cronômetro + Alerta Sonoro)
- **Responsável sugerido:** Dev 1 | **Camada:** Frontend | **Estimativa:** 3h | **Depende de:** T06, T14, T15
- **Escopo:**
  - `FilaCozinhaPage` conectado ao SSE `/eventos/cozinha`, alerta sonoro (Web Audio API com mute) na chegada de novo pedido, KPIs de aguardando/em preparo, cards KDS em ordem de chegada com **cronômetro de espera** (*"há X min"*, destaque amarelo > 15 min e vermelho > 25 min), destaque visual para quantidades e **observações por item**, e ações "Iniciar preparo" / "Concluir pedido".
- **Pronto quando:** Pedidos confirmados/encaminhados disparam alerta, exibem tempo de espera + observações e somem ao concluir.

### `T18` — Módulo do Atendente (PDV Presencial + Meus Pedidos)
- **Responsável sugerido:** Dev 2 | **Camada:** Frontend | **Estimativa:** 4h | **Depende de:** T06, T13
- **Escopo:**
  - `NovoPedidoPresencialPage`: PDV rápido com filtro de categorias/busca, comanda lateral fixa com campo de **observação por item**, taxa de entrega dinâmica, seleção de mesa/retirada/entrega e opção imediata de encaminhar para a cozinha.
  - `MeusPedidosPage`: listagem dos próprios pedidos presenciais com envio para a cozinha e cancelamento justificado (UC22).
- **Pronto quando:** Atendente registra pedido presencial com observações, encaminha à cozinha e acompanha/cancela seus pedidos.

---

## Sprint 4 — Painel Administrativo, Relatórios e Testes Integrados
*Objetivo: gestão completa pelo Administrador e validação automatizada de ponta a ponta.*

### `T19` — API de Gestão de Usuários Internos + Relatórios de Vendas
- **Responsável sugerido:** Dev 1 | **Camada:** Backend | **Estimativa:** 3h | **Depende de:** T13
- **Escopo:**
  - `GET/POST/PATCH /auth/usuarios` (`ROLE_ADMIN` — UC31), bloqueando que o admin desative a própria conta.
  - `GET /relatorios?dataInicio=&dataFim=` (`ROLE_ADMIN` — UC33): faturamento pago, ticket médio, total de pedidos, pendente, fiado, cancelados, distribuição por consumo e últimos pedidos.
- **Pronto quando:** Endpoints validam permissões e retornam métricas consistentes com os pedidos do banco.

### `T20` — Telas Admin de Cadastros (Produtos, Categorias, Cupons, Usuários e Loja)
- **Responsável sugerido:** Dev 2 | **Camada:** Frontend | **Estimativa:** 5h | **Depende de:** T07, T08, T19
- **Escopo:**
  - `ProdutosPage` (com preview de foto), `CategoriasPage`, `CuponsPage`, `UsuariosPage` e card/tela de **Configurações da Loja** (abrir/fechar pedidos online, taxa de entrega padrão, tempo estimado e WhatsApp) usando layout responsivo em 2 colunas e feedback via toast.
- **Pronto quando:** Administrador consegue manter todo o catálogo, cupons, equipe e status da loja sem recarregar a página.

### `T21` — Telas Admin de Relatórios e Consulta de Pedidos (Paginada)
- **Responsável sugerido:** Dev 1 | **Camada:** Frontend | **Estimativa:** 3h | **Depende de:** T19
- **Escopo:**
  - `RelatoriosPage`: atalhos rápidos (Hoje, 7d, 30d, Tudo), cards de KPI com a paleta da marca e barras horizontais de distribuição por consumo e pagamento.
  - `PedidosConsultaPage`: filtros combinados (UC32), **paginação no servidor**, totalizador financeiro e modal de ficha completa (incluindo observações dos itens).
- **Pronto quando:** Dashboard e consulta paginada filtram corretamente por período, status, pagamento e telefone.

### `T22` — Testes de Integração (Testcontainers) + Verificação Docker E2E
- **Responsável sugerido:** Dev 1 + Dev 2 | **Camada:** QA / Full | **Estimativa:** 4h | **Depende de:** T19, T21
- **Escopo:**
  - Suíte de testes de integração Backend com Testcontainers (Auth + RTR, CRUDs, fluxo completo do pedido, cancelamentos, cupons e segurança por papel).
  - Rodar `mvn test`, `npm run lint`, `npm test`, `npm run build` e subir o ambiente completo com `docker compose -f docker-compose-dev.yml up --build`.
- **Pronto quando:** Todos os testes passam em banco PostgreSQL real e o sistema funciona integralmente em `http://localhost`.

---

## Resumo da Distribuição Mesclada

| Desenvolvedor | Tasks de Backend / Infra | Tasks de Frontend | Total Estimado |
| :--- | :--- | :--- | :--- |
| **Dev 1** | T01, T02, T07, T09, T14, T19, T22 (par) | T05, T11, T15, T17, T21 | ~38h |
| **Dev 2** | T03, T08, T13, T22 (par) | T04, T06, T10, T12, T16, T18, T20 | ~38h |
