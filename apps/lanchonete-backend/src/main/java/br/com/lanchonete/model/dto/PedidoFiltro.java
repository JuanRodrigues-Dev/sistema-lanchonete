package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import java.time.LocalDate;

public record PedidoFiltro(
        StatusPedido status,
        StatusPagamento statusPagamento,
        FormaConsumo formaConsumo,
        OrigemPedido origem,
        String clienteTelefone,
        LocalDate dataInicio,
        LocalDate dataFim,
        Long usuarioAtendenteId
) {
}
