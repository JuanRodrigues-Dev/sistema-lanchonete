package br.com.lanchonete.controller;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AvancarStatusPedidoRequest;
import br.com.lanchonete.model.dto.CancelarPedidoClienteRequest;
import br.com.lanchonete.model.dto.CancelarPedidoRequest;
import br.com.lanchonete.model.dto.CriarPedidoRequest;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import br.com.lanchonete.service.PedidoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/pedidos")
@Tag(name = "Pedidos", description = "Criação de pedidos online e presenciais, acompanhamento e cancelamento pelo cliente (UC10, UC11, UC12)")
public class PedidoController {

    private final PedidoService pedidoService;

    public PedidoController(PedidoService pedidoService) {
        this.pedidoService = pedidoService;
    }

    @PostMapping
    @Operation(summary = "Registrar novo pedido (online sem login ou presencial por Atendente autenticado)")
    public ResponseEntity<PedidoResponse> criar(
            @RequestBody @Valid CriarPedidoRequest request,
            @AuthenticationPrincipal UsuarioPrincipal principal,
            UriComponentsBuilder uriBuilder
    ) {
        PedidoResponse criado = pedidoService.criar(request, principal);
        URI location = uriBuilder.path("/pedidos/{id}/status-cliente").buildAndExpand(criado.id()).toUri();
        return ResponseEntity.created(location).body(criado);
    }

    @GetMapping("/{id}/status-cliente")
    @Operation(summary = "Consultar andamento do pedido pelo número e telefone do cliente (público)")
    public ResponseEntity<PedidoResponse> consultarStatusCliente(
            @PathVariable Long id,
            @RequestParam String telefone
    ) {
        return ResponseEntity.ok(pedidoService.consultarStatusCliente(id, telefone));
    }

    @PostMapping("/{id}/cancelar-cliente")
    @Operation(summary = "Cancelar pedido pelo cliente antes da confirmação pela lanchonete (UC11)")
    public ResponseEntity<PedidoResponse> cancelarPeloCliente(
            @PathVariable Long id,
            @RequestBody @Valid CancelarPedidoClienteRequest request
    ) {
        return ResponseEntity.ok(pedidoService.cancelarPeloCliente(id, request));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ATENDENTE', 'BALCAO', 'ADMIN')")
    @Operation(
            summary = "Listar pedidos com filtros combinados e paginação no servidor (UC17, UC23, UC32)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<Page<PedidoResponse>> listar(
            @RequestParam(required = false) StatusPedido status,
            @RequestParam(required = false) StatusPagamento statusPagamento,
            @RequestParam(required = false) FormaConsumo formaConsumo,
            @RequestParam(required = false) OrigemPedido origem,
            @RequestParam(required = false) String clienteTelefone,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(defaultValue = "false") boolean apenasMeus,
            @ParameterObject @PageableDefault(size = 20, sort = "dataCriacao", direction = Sort.Direction.DESC) Pageable pageable,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pedidoService.listar(
                status,
                statusPagamento,
                formaConsumo,
                origem,
                clienteTelefone,
                dataInicio,
                dataFim,
                apenasMeus,
                pageable,
                principal
        ));
    }

    @GetMapping("/fila-cozinha")
    @PreAuthorize("hasAnyRole('COZINHA', 'BALCAO', 'ADMIN')")
    @Operation(
            summary = "Listar fila ativa da cozinha ordenada por horário de chegada (UC25 / RN03)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<List<PedidoResponse>> listarFilaCozinha() {
        return ResponseEntity.ok(pedidoService.listarFilaCozinha());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ATENDENTE', 'BALCAO', 'COZINHA', 'ADMIN')")
    @Operation(
            summary = "Obter ficha detalhada de um pedido por ID",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> buscarPorId(
            @PathVariable Long id,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pedidoService.buscarPorId(id, principal));
    }

    @PatchMapping("/{id}/assumir")
    @PreAuthorize("hasAnyRole('BALCAO', 'ADMIN')")
    @Operation(
            summary = "Assumir atendimento de novo pedido online no balcão (UC18 / RN20)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> assumir(
            @PathVariable Long id,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pedidoService.assumir(id, principal));
    }

    @PatchMapping("/{id}/confirmar")
    @PreAuthorize("hasAnyRole('BALCAO', 'ADMIN')")
    @Operation(
            summary = "Confirmar pedido online e enviá-lo automaticamente à fila da cozinha (UC18)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> confirmar(
            @PathVariable Long id,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pedidoService.confirmar(id, principal));
    }

    @PatchMapping("/{id}/encaminhar-cozinha")
    @PreAuthorize("hasAnyRole('ATENDENTE', 'BALCAO', 'ADMIN')")
    @Operation(
            summary = "Encaminhar pedido presencial confirmado para a fila da cozinha (UC16 / UC34)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> encaminharCozinha(
            @PathVariable Long id,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pedidoService.encaminharCozinha(id, principal));
    }

    @PatchMapping("/{id}/iniciar-preparo")
    @PreAuthorize("hasAnyRole('COZINHA', 'ADMIN')")
    @Operation(
            summary = "Iniciar preparo do pedido na cozinha (UC26)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> iniciarPreparo(@PathVariable Long id) {
        return ResponseEntity.ok(pedidoService.iniciarPreparo(id));
    }

    @PatchMapping("/{id}/concluir")
    @PreAuthorize("hasAnyRole('COZINHA', 'ADMIN')")
    @Operation(
            summary = "Concluir preparo do pedido na cozinha (UC27)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> concluir(@PathVariable Long id) {
        return ResponseEntity.ok(pedidoService.concluir(id));
    }

    @PatchMapping("/{id}/avancar-status")
    @PreAuthorize("hasAnyRole('BALCAO', 'ADMIN')")
    @Operation(
            summary = "Avançar status pós-conclusão conforme a forma de consumo (UC24)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> avancarStatus(
            @PathVariable Long id,
            @RequestBody @Valid AvancarStatusPedidoRequest request
    ) {
        return ResponseEntity.ok(pedidoService.avancarStatus(id, request));
    }

    @PatchMapping("/{id}/cancelar")
    @PreAuthorize("hasAnyRole('ATENDENTE', 'BALCAO', 'ADMIN')")
    @Operation(
            summary = "Cancelar pedido internamente com justificativa obrigatória (UC22 / RN08)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> cancelarInterno(
            @PathVariable Long id,
            @RequestBody @Valid CancelarPedidoRequest request,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pedidoService.cancelarInterno(id, request, principal));
    }
}
