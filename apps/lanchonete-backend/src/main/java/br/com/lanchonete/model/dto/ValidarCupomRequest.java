package br.com.lanchonete.model.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record ValidarCupomRequest(
        @NotBlank(message = "Informe o código do cupom.")
        String codigo,

        @NotNull(message = "Informe o subtotal do pedido.")
        @DecimalMin(value = "0.00", message = "O subtotal não pode ser negativo.")
        BigDecimal subtotal
) {
}
