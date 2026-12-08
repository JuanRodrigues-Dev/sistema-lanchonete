package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.StatusCupom;
import jakarta.validation.constraints.NotNull;

public record CupomStatusRequest(
        @NotNull(message = "O status do cupom é obrigatório.")
        StatusCupom status
) {
}
