package br.com.lanchonete.service;

import br.com.lanchonete.config.JwtService;
import br.com.lanchonete.model.dto.AuthTokenResponse;
import br.com.lanchonete.model.dto.LoginRequest;
import br.com.lanchonete.model.dto.LogoutRequest;
import br.com.lanchonete.model.dto.RefreshRequest;
import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.RefreshToken;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.RefreshTokenRepository;
import br.com.lanchonete.repository.UsuarioRepository;
import java.lang.reflect.Field;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;
    private Usuario admin;

    @BeforeEach
    void setUp() throws Exception {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtService = new JwtService(
                "segredo_de_teste_com_mais_de_32_bytes_para_hmac_sha256",
                900,
                604800,
                new ObjectMapper()
        );
        authService = new AuthService(usuarioRepository, refreshTokenRepository, passwordEncoder, jwtService);

        admin = new Usuario("Admin Demo", "admin.demo", passwordEncoder.encode("Lanche123!"), PapelUsuario.ADMIN);
        Field idField = Usuario.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(admin, 1L);
    }

    @Test
    void loginValidoDeveEmitirAccessERefreshToken() {
        when(usuarioRepository.findByLogin("admin.demo")).thenReturn(Optional.of(admin));

        AuthTokenResponse response = authService.login(new LoginRequest("admin.demo", "Lanche123!"));

        assertThat(response.token()).isNotBlank();
        assertThat(response.refreshToken()).isNotBlank();
        assertThat(response.usuario().login()).isEqualTo("admin.demo");
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void loginComSenhaInvalidaDeveRetornar401() {
        when(usuarioRepository.findByLogin("admin.demo")).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> authService.login(new LoginRequest("admin.demo", "errada")))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void refreshValidoDeveRotacionarTokenERevogarAnterior() {
        String raw = "token_refresh_antigo";
        String hash = jwtService.hashRefreshToken(raw);
        RefreshToken salvo = new RefreshToken(admin, hash, Instant.now().plusSeconds(3600));

        when(refreshTokenRepository.findByTokenHashWithUsuario(hash)).thenReturn(Optional.of(salvo));

        AuthTokenResponse response = authService.refresh(new RefreshRequest(raw));

        assertThat(salvo.isRevogado()).isTrue();
        assertThat(response.token()).isNotBlank();
        assertThat(response.refreshToken()).isNotBlank().isNotEqualTo(raw);
    }

    @Test
    void reusoDeRefreshTokenRevogadoDeveRevogarTodasAsSessoesERetornar401() {
        String raw = "token_reutilizado";
        String hash = jwtService.hashRefreshToken(raw);
        RefreshToken revogado = new RefreshToken(admin, hash, Instant.now().plusSeconds(3600));
        revogado.revogar();

        when(refreshTokenRepository.findByTokenHashWithUsuario(hash)).thenReturn(Optional.of(revogado));

        assertThatThrownBy(() -> authService.refresh(new RefreshRequest(raw)))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);

        verify(refreshTokenRepository).revokeAllActiveByUsuarioId(1L);
    }

    @Test
    void logoutDeveRevogarRefreshToken() {
        String raw = "token_para_sair";
        String hash = jwtService.hashRefreshToken(raw);
        RefreshToken salvo = new RefreshToken(admin, hash, Instant.now().plusSeconds(3600));

        when(refreshTokenRepository.findByTokenHashWithUsuario(hash)).thenReturn(Optional.of(salvo));

        authService.logout(new LogoutRequest(raw));

        assertThat(salvo.isRevogado()).isTrue();
        verify(refreshTokenRepository).save(salvo);
    }
}
