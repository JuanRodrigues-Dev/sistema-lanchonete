package br.com.lanchonete.config;

import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Usuario;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET = "segredo_de_teste_com_mais_de_32_bytes_para_hmac_sha256";
    private JwtService jwtService;
    private Usuario usuario;

    @BeforeEach
    void setUp() throws Exception {
        jwtService = new JwtService(SECRET, 900, 604800, new ObjectMapper());
        usuario = new Usuario("Admin Demo", "admin.demo", "hash", PapelUsuario.ADMIN);
        Field idField = Usuario.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(usuario, 1L);
    }

    @Test
    void deveGerarEValidarAccessTokenComSucesso() {
        String token = jwtService.gerarAccessToken(usuario);

        Optional<JwtService.TokenClaims> claims = jwtService.validarAccessToken(token);
        assertThat(claims).isPresent();
        assertThat(claims.get().usuarioId()).isEqualTo(1L);
        assertThat(claims.get().login()).isEqualTo("admin.demo");
        assertThat(claims.get().role()).isEqualTo("ADMIN");
    }

    @Test
    void deveRejeitarTokenComAssinaturaAdulterada() {
        String token = jwtService.gerarAccessToken(usuario);
        String adulterado = token.substring(0, token.length() - 2) + "xx";

        assertThat(jwtService.validarAccessToken(adulterado)).isEmpty();
    }

    @Test
    void deveRejeitarTokenComHeaderAdulterado() {
        String token = jwtService.gerarAccessToken(usuario);
        String[] partes = token.split("\\.");
        String headerAlgNone = Base64.getUrlEncoder().withoutPadding()
                .encodeToString("{\"alg\":\"none\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
        String tokenAdulterado = headerAlgNone + "." + partes[1] + "." + partes[2];

        assertThat(jwtService.validarAccessToken(tokenAdulterado)).isEmpty();
    }

    @Test
    void deveRejeitarTokenExpirado() {
        JwtService jwtExpirado = new JwtService(SECRET, -10, 604800, new ObjectMapper());
        String token = jwtExpirado.gerarAccessToken(usuario);

        assertThat(jwtService.validarAccessToken(token)).isEmpty();
    }

    @Test
    void deveGerarHashDeterministicoDeRefreshToken() {
        String raw = jwtService.gerarRefreshTokenOpaco();
        assertThat(raw).hasSizeGreaterThanOrEqualTo(60);
        assertThat(jwtService.hashRefreshToken(raw))
                .hasSize(64)
                .isEqualTo(jwtService.hashRefreshToken(raw));
    }
}
