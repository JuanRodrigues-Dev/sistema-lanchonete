package br.com.lanchonete.controller;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AtualizarUsuarioRequest;
import br.com.lanchonete.model.dto.CriarUsuarioRequest;
import br.com.lanchonete.model.dto.UsuarioResponse;
import br.com.lanchonete.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/auth/usuarios")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Usuários Internos (Admin)", description = "Cadastro, edição de papel/senha e ativação/inativação da equipe interna (UC31)")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    @Operation(
            summary = "Listar todos os usuários internos cadastrados (UC31)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<List<UsuarioResponse>> listar() {
        return ResponseEntity.ok(usuarioService.listarTodos());
    }

    @PostMapping
    @Operation(
            summary = "Cadastrar novo usuário interno da equipe (UC31)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<UsuarioResponse> criar(
            @RequestBody @Valid CriarUsuarioRequest request,
            UriComponentsBuilder uriBuilder
    ) {
        UsuarioResponse criado = usuarioService.criar(request);
        URI location = uriBuilder.path("/auth/usuarios/{id}").buildAndExpand(criado.id()).toUri();
        return ResponseEntity.created(location).body(criado);
    }

    @PatchMapping("/{id}")
    @Operation(
            summary = "Atualizar dados, papel, senha ou status ativo/inativo de um usuário interno (UC31)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<UsuarioResponse> atualizar(
            @PathVariable Long id,
            @RequestBody @Valid AtualizarUsuarioRequest request,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(usuarioService.atualizar(id, request, principal));
    }
}
