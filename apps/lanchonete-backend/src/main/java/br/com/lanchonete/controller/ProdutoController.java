package br.com.lanchonete.controller;

import br.com.lanchonete.model.dto.ProdutoDisponibilidadeRequest;
import br.com.lanchonete.model.dto.ProdutoRequest;
import br.com.lanchonete.model.dto.ProdutoResponse;
import br.com.lanchonete.service.ProdutoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/produtos")
@Tag(name = "Produtos", description = "Cardápio público e gerenciamento administrativo de produtos")
public class ProdutoController {

    private final ProdutoService produtoService;

    public ProdutoController(ProdutoService produtoService) {
        this.produtoService = produtoService;
    }

    @GetMapping
    @Operation(summary = "Listar produtos com filtros opcionais de disponibilidade e categoria")
    public ResponseEntity<List<ProdutoResponse>> listar(
            @RequestParam(defaultValue = "false") boolean apenasDisponiveis,
            @RequestParam(required = false) Long categoriaId
    ) {
        return ResponseEntity.ok(produtoService.listar(apenasDisponiveis, categoriaId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar detalhes de um produto por ID")
    public ResponseEntity<ProdutoResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(produtoService.buscarPorId(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastrar novo produto no cardápio", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ProdutoResponse> criar(
            @RequestBody @Valid ProdutoRequest request,
            UriComponentsBuilder uriBuilder
    ) {
        ProdutoResponse criado = produtoService.criar(request);
        URI location = uriBuilder.path("/produtos/{id}").buildAndExpand(criado.id()).toUri();
        return ResponseEntity.created(location).body(criado);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualizar dados de um produto", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ProdutoResponse> atualizar(
            @PathVariable Long id,
            @RequestBody @Valid ProdutoRequest request
    ) {
        return ResponseEntity.ok(produtoService.atualizar(id, request));
    }

    @PatchMapping("/{id}/disponibilidade")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Ativar ou pausar disponibilidade do produto", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ProdutoResponse> alterarDisponibilidade(
            @PathVariable Long id,
            @RequestBody @Valid ProdutoDisponibilidadeRequest request
    ) {
        return ResponseEntity.ok(produtoService.alterarDisponibilidade(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Remover produto (ou desativar automaticamente caso já possua histórico de pedidos)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        produtoService.removerOuDesativar(id);
        return ResponseEntity.noContent().build();
    }
}
