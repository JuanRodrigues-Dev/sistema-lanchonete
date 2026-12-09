package br.com.lanchonete.model.entity;

public enum StatusPedido {
    NOVO_PEDIDO,
    AGUARDANDO_CONFIRMACAO,
    CONFIRMADO,
    EM_PREPARO,
    CONCLUIDO,
    SAIU_PARA_ENTREGA,
    ENTREGUE,
    AGUARDANDO_RETIRADA,
    RETIRADO,
    SERVIDO,
    CANCELADO
}
