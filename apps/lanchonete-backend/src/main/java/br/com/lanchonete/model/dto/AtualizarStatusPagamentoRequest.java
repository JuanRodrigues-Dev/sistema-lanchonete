package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.StatusPagamento;
import jakarta.validation.constraints.NotNull;

public record AtualizarStatusPagamentoRequest(
        @NotNull(message = "O status do pagamento é obrigatório.")
        StatusPagamento status
) {
}
