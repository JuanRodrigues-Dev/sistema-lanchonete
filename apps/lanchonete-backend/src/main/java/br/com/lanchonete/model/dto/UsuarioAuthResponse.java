package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Usuario;

public record UsuarioAuthResponse(
        Long id,
        String nome,
        String login,
        PapelUsuario papel,
        boolean ativo
) {
    public static UsuarioAuthResponse fromEntity(Usuario usuario) {
        return new UsuarioAuthResponse(
                usuario.getId(),
                usuario.getNome(),
                usuario.getLogin(),
                usuario.getPapel(),
                usuario.isAtivo()
        );
    }
}
