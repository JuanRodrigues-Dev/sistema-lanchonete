package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Usuario;
import java.time.Instant;

public record UsuarioResponse(
        Long id,
        String nome,
        String login,
        PapelUsuario papel,
        boolean ativo,
        Instant criadoEm
) {
    public static UsuarioResponse fromEntity(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNome(),
                usuario.getLogin(),
                usuario.getPapel(),
                usuario.isAtivo(),
                usuario.getCriadoEm()
        );
    }
}
