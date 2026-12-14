package br.com.lanchonete.model.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ProdutoRequest(
        @NotBlank(message = "O nome do produto é obrigatório.")
        @Size(max = 120, message = "O nome do produto deve ter no máximo 120 caracteres.")
        String nome,

        @Size(max = 1000, message = "A descrição deve ter no máximo 1000 caracteres.")
        String descricao,

        @Size(max = 255, message = "A URL da foto deve ter no máximo 255 caracteres.")
        @Pattern(
                regexp = "^(|https?://\\S+|/images/[a-zA-Z0-9._-]+)$",
                message = "A URL da foto deve iniciar com http://, https:// ou /images/."
        )
        String fotoUrl,

        @NotNull(message = "O preço do produto é obrigatório.")
        @DecimalMin(value = "0.01", message = "O preço do produto deve ser maior que zero.")
        @Digits(integer = 8, fraction = 2, message = "O preço deve ter no máximo 2 casas decimais.")
        BigDecimal preco,

        @NotNull(message = "A categoria do produto é obrigatória.")
        Long categoriaId,

        Boolean disponivel
) {
}
