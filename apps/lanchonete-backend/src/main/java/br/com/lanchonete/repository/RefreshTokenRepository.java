package br.com.lanchonete.repository;

import br.com.lanchonete.model.entity.RefreshToken;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    @Query("SELECT rt FROM RefreshToken rt JOIN FETCH rt.usuario WHERE rt.tokenHash = :tokenHash")
    Optional<RefreshToken> findByTokenHashWithUsuario(@Param("tokenHash") String tokenHash);

    @Modifying
    @Query("UPDATE RefreshToken rt SET rt.revogado = true WHERE rt.usuario.id = :usuarioId AND rt.revogado = false")
    int revokeAllActiveByUsuarioId(@Param("usuarioId") Long usuarioId);
}
