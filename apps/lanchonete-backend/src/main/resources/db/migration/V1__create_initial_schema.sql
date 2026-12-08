-- ==========================================================
-- V1: Schema inicial do Sistema Explosao de Sabor (Lanchonete)
-- 10 tabelas: usuario, refresh_token, configuracao_loja,
-- categoria, produto, cliente, cupom, pedido, item_pedido, pagamento
-- ==========================================================

CREATE TABLE usuario (
    id          BIGSERIAL PRIMARY KEY,
    nome        VARCHAR(120) NOT NULL,
    login       VARCHAR(60)  NOT NULL UNIQUE,
    senha_hash  VARCHAR(255) NOT NULL,
    papel       VARCHAR(20)  NOT NULL,
    ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_usuario_papel CHECK (papel IN ('ATENDENTE', 'BALCAO', 'COZINHA', 'ADMIN'))
);

CREATE TABLE refresh_token (
    id          BIGSERIAL PRIMARY KEY,
    usuario_id  BIGINT       NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    token_hash  VARCHAR(128) NOT NULL UNIQUE,
    expira_em   TIMESTAMPTZ  NOT NULL,
    revogado    BOOLEAN      NOT NULL DEFAULT FALSE,
    criado_em   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_refresh_token_usuario ON refresh_token(usuario_id);

CREATE TABLE configuracao_loja (
    id                     BIGINT PRIMARY KEY DEFAULT 1,
    loja_aberta            BOOLEAN        NOT NULL DEFAULT TRUE,
    taxa_entrega_padrao    NUMERIC(10, 2) NOT NULL DEFAULT 5.00,
    tempo_estimado_minutos INTEGER        NOT NULL DEFAULT 40,
    whatsapp_loja          VARCHAR(20),
    atualizado_em          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_configuracao_singleton CHECK (id = 1),
    CONSTRAINT ck_configuracao_taxa CHECK (taxa_entrega_padrao >= 0),
    CONSTRAINT ck_configuracao_tempo CHECK (tempo_estimado_minutos > 0)
);

CREATE TABLE categoria (
    id   BIGSERIAL PRIMARY KEY,
    nome VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE produto (
    id           BIGSERIAL PRIMARY KEY,
    nome         VARCHAR(120)   NOT NULL,
    descricao    TEXT,
    foto_url     VARCHAR(255),
    preco        NUMERIC(10, 2) NOT NULL,
    disponivel   BOOLEAN        NOT NULL DEFAULT TRUE,
    categoria_id BIGINT         NOT NULL REFERENCES categoria(id),
    CONSTRAINT ck_produto_preco CHECK (preco > 0)
);

CREATE INDEX idx_produto_categoria ON produto(categoria_id);

CREATE TABLE cliente (
    id       BIGSERIAL PRIMARY KEY,
    nome     VARCHAR(120) NOT NULL,
    telefone VARCHAR(20)  NOT NULL UNIQUE
);

CREATE TABLE cupom (
    id                  BIGSERIAL PRIMARY KEY,
    codigo              VARCHAR(30)    NOT NULL UNIQUE,
    tipo_desconto       VARCHAR(20)    NOT NULL,
    valor_desconto      NUMERIC(10, 2) NOT NULL,
    data_inicio         DATE           NOT NULL,
    data_validade       DATE           NOT NULL,
    valor_minimo_pedido NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    status              VARCHAR(20)    NOT NULL DEFAULT 'ATIVO',
    CONSTRAINT ck_cupom_tipo CHECK (tipo_desconto IN ('PERCENTUAL', 'FIXO')),
    CONSTRAINT ck_cupom_status CHECK (status IN ('ATIVO', 'INATIVO')),
    CONSTRAINT ck_cupom_valor CHECK (valor_desconto > 0),
    CONSTRAINT ck_cupom_percentual CHECK (tipo_desconto <> 'PERCENTUAL' OR valor_desconto <= 100),
    CONSTRAINT ck_cupom_datas CHECK (data_validade >= data_inicio),
    CONSTRAINT ck_cupom_minimo CHECK (valor_minimo_pedido >= 0)
);

CREATE TABLE pedido (
    id                      BIGSERIAL PRIMARY KEY,
    origem                  VARCHAR(20)    NOT NULL,
    forma_consumo           VARCHAR(20)    NOT NULL,
    mesa_numero             INTEGER,
    endereco_rua            VARCHAR(120),
    endereco_numero         VARCHAR(10),
    endereco_bairro         VARCHAR(80),
    endereco_complemento    VARCHAR(120),
    ponto_referencia        VARCHAR(150),
    taxa_entrega            NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    subtotal                NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    desconto                NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total                   NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    status                  VARCHAR(30)    NOT NULL DEFAULT 'NOVO_PEDIDO',
    data_criacao            TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    hora_chegada_cozinha    TIMESTAMPTZ,
    motivo_cancelamento     TEXT,
    data_cancelamento       TIMESTAMPTZ,
    versao                  BIGINT         NOT NULL DEFAULT 0,
    cliente_id              BIGINT         NOT NULL REFERENCES cliente(id),
    cupom_id                BIGINT         REFERENCES cupom(id),
    usuario_atendente_id    BIGINT         REFERENCES usuario(id),
    usuario_balcao_id       BIGINT         REFERENCES usuario(id),
    usuario_cancelamento_id BIGINT         REFERENCES usuario(id),
    CONSTRAINT ck_pedido_origem CHECK (origem IN ('ONLINE', 'PRESENCIAL')),
    CONSTRAINT ck_pedido_forma_consumo CHECK (forma_consumo IN ('ENTREGA', 'RETIRADA', 'LOCAL')),
    CONSTRAINT ck_pedido_status CHECK (status IN (
        'NOVO_PEDIDO',
        'AGUARDANDO_CONFIRMACAO',
        'CONFIRMADO',
        'EM_PREPARO',
        'CONCLUIDO',
        'SAIU_PARA_ENTREGA',
        'ENTREGUE',
        'AGUARDANDO_RETIRADA',
        'RETIRADO',
        'SERVIDO',
        'CANCELADO'
    )),
    CONSTRAINT ck_pedido_valores CHECK (taxa_entrega >= 0 AND subtotal >= 0 AND desconto >= 0 AND total >= 0)
);

CREATE INDEX idx_pedido_cliente ON pedido(cliente_id);
CREATE INDEX idx_pedido_status ON pedido(status);
CREATE INDEX idx_pedido_data_criacao ON pedido(data_criacao);
CREATE INDEX idx_pedido_chegada_cozinha ON pedido(hora_chegada_cozinha);

CREATE TABLE item_pedido (
    id             BIGSERIAL PRIMARY KEY,
    pedido_id      BIGINT         NOT NULL REFERENCES pedido(id) ON DELETE CASCADE,
    produto_id     BIGINT         NOT NULL REFERENCES produto(id),
    quantidade     INTEGER        NOT NULL,
    preco_unitario NUMERIC(10, 2) NOT NULL,
    observacao     VARCHAR(255),
    CONSTRAINT ck_item_pedido_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_item_pedido_preco CHECK (preco_unitario >= 0)
);

CREATE INDEX idx_item_pedido_pedido ON item_pedido(pedido_id);
CREATE INDEX idx_item_pedido_produto ON item_pedido(produto_id);

CREATE TABLE pagamento (
    id                     BIGSERIAL PRIMARY KEY,
    pedido_id              BIGINT         NOT NULL UNIQUE REFERENCES pedido(id) ON DELETE CASCADE,
    forma_pagamento        VARCHAR(20)    NOT NULL,
    status                 VARCHAR(20)    NOT NULL DEFAULT 'PENDENTE',
    valor                  NUMERIC(10, 2) NOT NULL,
    troco_para             NUMERIC(10, 2),
    data_confirmacao       TIMESTAMPTZ,
    usuario_responsavel_id BIGINT         REFERENCES usuario(id),
    CONSTRAINT ck_pagamento_forma CHECK (forma_pagamento IN ('PIX', 'CARTAO', 'DINHEIRO')),
    CONSTRAINT ck_pagamento_status CHECK (status IN ('PENDENTE', 'PAGO', 'FIADO', 'CANCELADO')),
    CONSTRAINT ck_pagamento_valor CHECK (valor >= 0),
    CONSTRAINT ck_pagamento_troco CHECK (troco_para IS NULL OR troco_para >= valor)
);

CREATE INDEX idx_pagamento_status ON pagamento(status);
