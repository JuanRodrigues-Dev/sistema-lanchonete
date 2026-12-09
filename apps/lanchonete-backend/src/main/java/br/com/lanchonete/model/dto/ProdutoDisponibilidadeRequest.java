package br.com.lanchonete.model.dto;

import jakarta.validation.constraints.NotNull;

public record ProdutoDisponibilidadeRequest(
        @NotNull(message = "Informe se o produto está disponível.")
        Boolean disponivel
) {
}
