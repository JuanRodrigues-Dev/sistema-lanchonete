package br.com.lanchonete.model.dto;

import jakarta.validation.constraints.NotBlank;

public record LogoutRequest(
        @NotBlank(message = "Informe o refreshToken.")
        String refreshToken
) {
}
