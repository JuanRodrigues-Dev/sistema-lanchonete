package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.StatusPedido;
import jakarta.validation.constraints.NotNull;

public record AvancarStatusPedidoRequest(
        @NotNull(message = "O novo status do pedido é obrigatório.")
        StatusPedido status
) {
}
