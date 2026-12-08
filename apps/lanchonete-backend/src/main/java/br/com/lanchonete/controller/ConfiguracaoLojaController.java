package br.com.lanchonete.controller;

import br.com.lanchonete.model.dto.ConfiguracaoLojaRequest;
import br.com.lanchonete.model.dto.ConfiguracaoLojaResponse;
import br.com.lanchonete.service.ConfiguracaoLojaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/configuracoes")
@Tag(name = "Configurações da Loja", description = "Status de abertura da loja, taxa de entrega padrão, tempo estimado e WhatsApp")
public class ConfiguracaoLojaController {

    private final ConfiguracaoLojaService configuracaoLojaService;

    public ConfiguracaoLojaController(ConfiguracaoLojaService configuracaoLojaService) {
        this.configuracaoLojaService = configuracaoLojaService;
    }

    @GetMapping
    @Operation(summary = "Consultar configurações atuais da loja (público)")
    public ResponseEntity<ConfiguracaoLojaResponse> obter() {
        return ResponseEntity.ok(configuracaoLojaService.obter());
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualizar configurações da loja", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ConfiguracaoLojaResponse> atualizar(@RequestBody @Valid ConfiguracaoLojaRequest request) {
        return ResponseEntity.ok(configuracaoLojaService.atualizar(request));
    }
}
