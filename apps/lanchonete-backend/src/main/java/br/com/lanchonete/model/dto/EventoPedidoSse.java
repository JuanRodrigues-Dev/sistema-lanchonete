package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import java.time.Instant;

public record EventoPedidoSse(
        String acao,
        Long pedidoId,
        StatusPedido status,
        StatusPagamento statusPagamento,
        OrigemPedido origem,
        Instant horaChegadaCozinha,
        PedidoResponse pedido,
        Instant timestamp
) {
    public static EventoPedidoSse of(String acao, PedidoResponse pedido) {
        return new EventoPedidoSse(
                acao,
                pedido.id(),
                pedido.status(),
                pedido.pagamento() != null ? pedido.pagamento().status() : null,
                pedido.origem(),
                pedido.horaChegadaCozinha(),
                pedido,
                Instant.now()
        );
    }
}
