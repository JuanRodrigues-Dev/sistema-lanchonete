package br.com.lanchonete.config;

import br.com.lanchonete.model.entity.PapelUsuario;

public record UsuarioPrincipal(
        Long id,
        String login,
        String nome,
        PapelUsuario papel
) {
}
