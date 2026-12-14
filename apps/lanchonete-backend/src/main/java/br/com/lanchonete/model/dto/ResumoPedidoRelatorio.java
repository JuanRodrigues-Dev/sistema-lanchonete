package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import java.math.BigDecimal;

public record ResumoPedidoRelatorio(
        StatusPedido statusPedido,
        FormaConsumo formaConsumo,
        BigDecimal total,
        FormaPagamento formaPagamento,
        StatusPagamento statusPagamento
) {
}
