package br.com.lanchonete.model.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ConfiguracaoLojaRequest(
        @NotNull(message = "Informe se a loja está aberta.")
        Boolean lojaAberta,

        @NotNull(message = "A taxa de entrega padrão é obrigatória.")
        @DecimalMin(value = "0.00", message = "A taxa de entrega não pode ser negativa.")
        @Digits(integer = 8, fraction = 2, message = "A taxa de entrega deve ter no máximo 2 casas decimais.")
        BigDecimal taxaEntregaPadrao,

        @NotNull(message = "O tempo estimado em minutos é obrigatório.")
        @Min(value = 1, message = "O tempo estimado deve ser de pelo menos 1 minuto.")
        @Max(value = 300, message = "O tempo estimado não pode ultrapassar 300 minutos.")
        Integer tempoEstimadoMinutos,

        @Size(max = 25, message = "O WhatsApp informado é muito longo.")
        String whatsappLoja
) {
}
