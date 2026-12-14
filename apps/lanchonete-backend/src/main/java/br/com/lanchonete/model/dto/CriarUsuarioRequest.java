package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.PapelUsuario;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CriarUsuarioRequest(
        @NotBlank(message = "O nome do usuário é obrigatório.")
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
        String nome,

        @NotBlank(message = "O login do usuário é obrigatório.")
        @Size(min = 3, max = 60, message = "O login deve ter entre 3 e 60 caracteres.")
        @Pattern(
                regexp = "^[a-zA-Z0-9._-]+$",
                message = "O login deve conter apenas letras, números, ponto, hífen ou sublinhado."
        )
        String login,

        @NotBlank(message = "A senha inicial é obrigatória.")
        @Size(min = 6, max = 100, message = "A senha deve ter entre 6 e 100 caracteres.")
        String senha,

        @NotNull(message = "O papel do usuário é obrigatório.")
        PapelUsuario papel
) {
}
