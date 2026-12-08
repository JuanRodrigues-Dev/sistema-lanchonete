package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.TipoDesconto;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CupomRequest(
        @NotBlank(message = "O código do cupom é obrigatório.")
        @Size(max = 30, message = "O código do cupom deve ter no máximo 30 caracteres.")
        String codigo,

        @NotNull(message = "O tipo de desconto é obrigatório.")
        TipoDesconto tipoDesconto,

        @NotNull(message = "O valor do desconto é obrigatório.")
        @DecimalMin(value = "0.01", message = "O valor do desconto deve ser maior que zero.")
        @Digits(integer = 8, fraction = 2, message = "O valor do desconto deve ter no máximo 2 casas decimais.")
        BigDecimal valorDesconto,

        @NotNull(message = "A data de início é obrigatória.")
        LocalDate dataInicio,

        @NotNull(message = "A data de validade é obrigatória.")
        LocalDate dataValidade,

        @DecimalMin(value = "0.00", message = "O valor mínimo do pedido não pode ser negativo.")
        @Digits(integer = 8, fraction = 2, message = "O valor mínimo deve ter no máximo 2 casas decimais.")
        BigDecimal valorMinimoPedido
) {
}
