package br.com.lanchonete.controller;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AuthTokenResponse;
import br.com.lanchonete.model.dto.LoginRequest;
import br.com.lanchonete.model.dto.LogoutRequest;
import br.com.lanchonete.model.dto.RefreshRequest;
import br.com.lanchonete.model.dto.UsuarioAuthResponse;
import br.com.lanchonete.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@Tag(name = "Autenticação", description = "Login, Refresh Token Rotation (RTR), logout e perfil autenticado")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    @Operation(summary = "Autenticar usuário interno e emitir par de tokens (access + refresh)")
    public ResponseEntity<AuthTokenResponse> login(@RequestBody @Valid LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotacionar refresh token e emitir novo par de tokens")
    public ResponseEntity<AuthTokenResponse> refresh(@RequestBody @Valid RefreshRequest request) {
        return ResponseEntity.ok(authService.refresh(request));
    }

    @PostMapping("/logout")
    @Operation(summary = "Revogar refresh token da sessão atual")
    public ResponseEntity<Void> logout(@RequestBody @Valid LogoutRequest request) {
        authService.logout(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    @Operation(summary = "Consultar dados e papel do usuário autenticado", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<UsuarioAuthResponse> me(@AuthenticationPrincipal UsuarioPrincipal principal) {
        return ResponseEntity.ok(authService.me(principal));
    }
}
