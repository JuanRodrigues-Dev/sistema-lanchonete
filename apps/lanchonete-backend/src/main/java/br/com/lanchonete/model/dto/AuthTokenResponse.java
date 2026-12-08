package br.com.lanchonete.model.dto;

public record AuthTokenResponse(
        String token,
        String refreshToken,
        UsuarioAuthResponse usuario
) {
}
