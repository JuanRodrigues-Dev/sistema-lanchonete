package br.com.lanchonete.model.dto;

import jakarta.validation.constraints.NotBlank;

public record CancelarPedidoClienteRequest(
        @NotBlank(message = "Informe o telefone utilizado no pedido.")
        String telefone
) {
}
