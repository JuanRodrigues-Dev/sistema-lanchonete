package br.com.lanchonete.controller;

import br.com.lanchonete.model.dto.CupomRequest;
import br.com.lanchonete.model.dto.CupomResponse;
import br.com.lanchonete.model.dto.CupomStatusRequest;
import br.com.lanchonete.model.dto.ValidarCupomRequest;
import br.com.lanchonete.model.dto.ValidarCupomResponse;
import br.com.lanchonete.service.CupomService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/cupons")
@Tag(name = "Cupons", description = "Gerenciamento administrativo de cupons (UC30) e validação pública no carrinho (UC05)")
public class CupomController {

    private final CupomService cupomService;

    public CupomController(CupomService cupomService) {
        this.cupomService = cupomService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar todos os cupons promocionais", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<CupomResponse>> listar() {
        return ResponseEntity.ok(cupomService.listar());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Buscar cupom por ID", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<CupomResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(cupomService.buscarPorId(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Criar novo cupom promocional", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<CupomResponse> criar(
            @RequestBody @Valid CupomRequest request,
            UriComponentsBuilder uriBuilder
    ) {
        CupomResponse criado = cupomService.criar(request);
        URI location = uriBuilder.path("/cupons/{id}").buildAndExpand(criado.id()).toUri();
        return ResponseEntity.created(location).body(criado);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualizar dados de um cupom", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<CupomResponse> atualizar(
            @PathVariable Long id,
            @RequestBody @Valid CupomRequest request
    ) {
        return ResponseEntity.ok(cupomService.atualizar(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Ativar ou desativar um cupom", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<CupomResponse> alterarStatus(
            @PathVariable Long id,
            @RequestBody @Valid CupomStatusRequest request
    ) {
        return ResponseEntity.ok(cupomService.alterarStatus(id, request));
    }

    @PostMapping("/validar")
    @Operation(summary = "Validar cupom promocional e calcular desconto para um subtotal (público)")
    public ResponseEntity<ValidarCupomResponse> validar(@RequestBody @Valid ValidarCupomRequest request) {
        return ResponseEntity.ok(cupomService.validarPublico(request));
    }
}
