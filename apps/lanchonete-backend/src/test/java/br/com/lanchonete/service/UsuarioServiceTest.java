package br.com.lanchonete.service;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AtualizarUsuarioRequest;
import br.com.lanchonete.model.dto.CriarUsuarioRequest;
import br.com.lanchonete.model.dto.UsuarioResponse;
import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.RefreshTokenRepository;
import br.com.lanchonete.repository.UsuarioRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private PasswordEncoder passwordEncoder;

    private UsuarioService usuarioService;
    private UsuarioPrincipal adminPrincipal;
    private Usuario adminEntity;

    @BeforeEach
    void setUp() {
        usuarioService = new UsuarioService(usuarioRepository, refreshTokenRepository, passwordEncoder);
        adminPrincipal = new UsuarioPrincipal(1L, "admin.demo", "Admin", PapelUsuario.ADMIN);
        adminEntity = new Usuario("Admin", "admin.demo", "hash-antigo", PapelUsuario.ADMIN);
        ReflectionTestUtils.setField(adminEntity, "id", 1L);
    }

    @Test
    void deveCriarUsuarioComLoginNormalizadoEBloquearDuplicidade() {
        when(usuarioRepository.existsByLogin("novo.balcao")).thenReturn(false);
        when(passwordEncoder.encode("Senha123!")).thenReturn("hash-bcrypt");
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(inv -> {
            Usuario u = inv.getArgument(0);
            ReflectionTestUtils.setField(u, "id", 5L);
            return u;
        });

        UsuarioResponse criado = usuarioService.criar(new CriarUsuarioRequest(
                "  Novo Operador  ",
                "  NOVO.BALCAO ",
                "Senha123!",
                PapelUsuario.BALCAO
        ));

        assertThat(criado.id()).isEqualTo(5L);
        assertThat(criado.nome()).isEqualTo("Novo Operador");
        assertThat(criado.login()).isEqualTo("novo.balcao");
        assertThat(criado.papel()).isEqualTo(PapelUsuario.BALCAO);
        assertThat(criado.ativo()).isTrue();

        when(usuarioRepository.existsByLogin("novo.balcao")).thenReturn(true);
        assertThatThrownBy(() -> usuarioService.criar(new CriarUsuarioRequest(
                "Outro", "novo.balcao", "Senha123!", PapelUsuario.BALCAO
        )))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void deveImpedirAdminDeDesativarOuRebaixarAPropriaConta() {
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(adminEntity));

        assertThatThrownBy(() -> usuarioService.atualizar(
                1L,
                new AtualizarUsuarioRequest(null, null, false, null),
                adminPrincipal
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        assertThatThrownBy(() -> usuarioService.atualizar(
                1L,
                new AtualizarUsuarioRequest(null, PapelUsuario.BALCAO, null, null),
                adminPrincipal
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void deveDesativarOutroUsuarioERevogarSeusRefreshTokensAtivos() {
        Usuario colega = new Usuario("Atendente", "atendente.demo", "hash", PapelUsuario.ATENDENTE);
        ReflectionTestUtils.setField(colega, "id", 2L);

        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(colega));
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(inv -> inv.getArgument(0));

        UsuarioResponse atualizado = usuarioService.atualizar(
                2L,
                new AtualizarUsuarioRequest("Atendente Sênior", PapelUsuario.BALCAO, false, null),
                adminPrincipal
        );

        assertThat(atualizado.ativo()).isFalse();
        assertThat(atualizado.nome()).isEqualTo("Atendente Sênior");
        assertThat(atualizado.papel()).isEqualTo(PapelUsuario.BALCAO);
        verify(refreshTokenRepository).revokeAllActiveByUsuarioId(2L);
    }
}
