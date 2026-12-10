package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.PapelUsuario;
import jakarta.validation.constraints.Size;

public record AtualizarUsuarioRequest(
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
        String nome,

        PapelUsuario papel,

        Boolean ativo,

        @Size(max = 100, message = "A senha deve ter no máximo 100 caracteres.")
        String senha
) {
}
