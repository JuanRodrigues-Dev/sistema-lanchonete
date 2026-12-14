package br.com.lanchonete.service;

import br.com.lanchonete.config.JwtService;
import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AuthTokenResponse;
import br.com.lanchonete.model.dto.LoginRequest;
import br.com.lanchonete.model.dto.LogoutRequest;
import br.com.lanchonete.model.dto.RefreshRequest;
import br.com.lanchonete.model.dto.UsuarioAuthResponse;
import br.com.lanchonete.model.entity.RefreshToken;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.RefreshTokenRepository;
import br.com.lanchonete.repository.UsuarioRepository;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final String CREDENCIAIS_INVALIDAS = "Usuário ou senha inválidos.";
    private static final String REFRESH_INVALIDO = "Refresh token inválido, expirado ou revogado.";

    private final UsuarioRepository usuarioRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UsuarioRepository usuarioRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.usuarioRepository = usuarioRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthTokenResponse login(LoginRequest request) {
        String loginNormalizado = request.login().trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByLogin(loginNormalizado)
                .orElseThrow(() -> {
                    log.warn("Tentativa de login falhou para login inexistente '{}'.", loginNormalizado);
                    return new ResponseStatusException(HttpStatus.UNAUTHORIZED, CREDENCIAIS_INVALIDAS);
                });

        if (!usuario.isAtivo() || !passwordEncoder.matches(request.senha(), usuario.getSenhaHash())) {
            log.warn("Tentativa de login rejeitada para usuarioId={} (ativo={}).", usuario.getId(), usuario.isAtivo());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, CREDENCIAIS_INVALIDAS);
        }

        return emitirParDeTokens(usuario);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthTokenResponse refresh(RefreshRequest request) {
        String tokenHash = jwtService.hashRefreshToken(request.refreshToken().trim());
        RefreshToken existente = refreshTokenRepository.findByTokenHashWithUsuario(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, REFRESH_INVALIDO));

        Usuario usuario = existente.getUsuario();

        // Detecção de reuso de refresh token revogado: revoga todas as sessões ativas do usuário
        if (existente.isRevogado()) {
            log.warn("Reuso de refresh token revogado detectado para usuarioId={}. Revogando sessões ativas.", usuario.getId());
            refreshTokenRepository.revokeAllActiveByUsuarioId(usuario.getId());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, REFRESH_INVALIDO);
        }

        if (existente.isExpirado(Instant.now()) || !usuario.isAtivo()) {
            existente.revogar();
            refreshTokenRepository.save(existente);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, REFRESH_INVALIDO);
        }

        existente.revogar();
        refreshTokenRepository.save(existente);

        return emitirParDeTokens(usuario);
    }

    @Transactional
    public void logout(LogoutRequest request) {
        String tokenHash = jwtService.hashRefreshToken(request.refreshToken().trim());
        RefreshToken existente = refreshTokenRepository.findByTokenHashWithUsuario(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, REFRESH_INVALIDO));

        if (!existente.isRevogado()) {
            existente.revogar();
            refreshTokenRepository.save(existente);
        }
    }

    @Transactional(readOnly = true)
    public UsuarioAuthResponse me(UsuarioPrincipal principal) {
        Usuario usuario = usuarioRepository.findById(principal.id())
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário inativo ou não encontrado."));
        return UsuarioAuthResponse.fromEntity(usuario);
    }

    private AuthTokenResponse emitirParDeTokens(Usuario usuario) {
        String accessToken = jwtService.gerarAccessToken(usuario);
        String rawRefreshToken = jwtService.gerarRefreshTokenOpaco();
        String refreshHash = jwtService.hashRefreshToken(rawRefreshToken);

        RefreshToken novoRefresh = new RefreshToken(
                usuario,
                refreshHash,
                jwtService.calcularExpiracaoRefreshToken()
        );
        refreshTokenRepository.save(novoRefresh);

        return new AuthTokenResponse(
                accessToken,
                rawRefreshToken,
                UsuarioAuthResponse.fromEntity(usuario)
        );
    }
}
