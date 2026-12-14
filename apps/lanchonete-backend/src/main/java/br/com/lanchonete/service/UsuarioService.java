package br.com.lanchonete.service;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AtualizarUsuarioRequest;
import br.com.lanchonete.model.dto.CriarUsuarioRequest;
import br.com.lanchonete.model.dto.UsuarioResponse;
import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.RefreshTokenRepository;
import br.com.lanchonete.repository.UsuarioRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UsuarioService {

    private static final Logger log = LoggerFactory.getLogger(UsuarioService.class);

    private final UsuarioRepository usuarioRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.usuarioRepository = usuarioRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listarTodos() {
        return usuarioRepository.findAllByOrderByNomeAsc().stream()
                .map(UsuarioResponse::fromEntity)
                .toList();
    }

    @Transactional
    public UsuarioResponse criar(CriarUsuarioRequest request) {
        String loginNormalizado = request.login().trim().toLowerCase();
        if (usuarioRepository.existsByLogin(loginNormalizado)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Já existe um usuário cadastrado com o login '" + loginNormalizado + "'."
            );
        }

        Usuario novo = new Usuario(
                request.nome().trim(),
                loginNormalizado,
                passwordEncoder.encode(request.senha()),
                request.papel()
        );

        Usuario salvo = usuarioRepository.save(novo);
        log.info("Usuário interno criado: id={}, login='{}', papel={}.", salvo.getId(), salvo.getLogin(), salvo.getPapel());
        return UsuarioResponse.fromEntity(salvo);
    }

    @Transactional
    public UsuarioResponse atualizar(Long id, AtualizarUsuarioRequest request, UsuarioPrincipal adminAutenticado) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuário #" + id + " não encontrado."
                ));

        boolean propriaConta = adminAutenticado != null && id.equals(adminAutenticado.id());

        if (propriaConta && Boolean.FALSE.equals(request.ativo())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Você não pode desativar a sua própria conta de administrador."
            );
        }

        if (propriaConta && request.papel() != null && request.papel() != PapelUsuario.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Você não pode remover o papel de administrador da sua própria conta."
            );
        }

        if (request.nome() != null) {
            String nomeLimpo = request.nome().trim();
            if (nomeLimpo.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_CONTENT,
                        "O nome do usuário não pode ficar em branco."
                );
            }
            usuario.setNome(nomeLimpo);
        }

        if (request.papel() != null) {
            usuario.setPapel(request.papel());
        }

        if (request.senha() != null && !request.senha().isBlank()) {
            if (request.senha().length() < 6) {
                throw new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_CONTENT,
                        "A nova senha deve ter pelo menos 6 caracteres."
                );
            }
            usuario.setSenhaHash(passwordEncoder.encode(request.senha()));
        }

        boolean desativouAgora = false;
        if (request.ativo() != null) {
            desativouAgora = usuario.isAtivo() && !request.ativo();
            usuario.setAtivo(request.ativo());
        }

        Usuario salvo = usuarioRepository.save(usuario);
        if (desativouAgora || Boolean.FALSE.equals(request.ativo())) {
            refreshTokenRepository.revokeAllActiveByUsuarioId(salvo.getId());
        }

        log.warn(
                "Usuário interno atualizado por adminId={}: alvoId={}, papel={}, ativo={}, senhaAlterada={}.",
                adminAutenticado != null ? adminAutenticado.id() : null,
                salvo.getId(),
                salvo.getPapel(),
                salvo.isAtivo(),
                request.senha() != null && !request.senha().isBlank()
        );

        return UsuarioResponse.fromEntity(salvo);
    }
}
