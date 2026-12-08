package br.com.lanchonete.model.dto;

import jakarta.validation.constraints.NotBlank;

public record RefreshRequest(
        @NotBlank(message = "Informe o refreshToken.")
        String refreshToken
) {
}
