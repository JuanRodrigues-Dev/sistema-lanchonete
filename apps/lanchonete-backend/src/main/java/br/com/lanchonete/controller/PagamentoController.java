package br.com.lanchonete.controller;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AtualizarStatusPagamentoRequest;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.service.PagamentoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/pagamentos")
@PreAuthorize("hasAnyRole('BALCAO', 'ADMIN')")
@Tag(name = "Pagamentos", description = "Registro de recebimento, fiado e atualização de status de pagamentos pelo balcão (UC19, UC20, UC21)")
public class PagamentoController {

    private final PagamentoService pagamentoService;

    public PagamentoController(PagamentoService pagamentoService) {
        this.pagamentoService = pagamentoService;
    }

    @PatchMapping("/{pedidoId}/registrar")
    @Operation(
            summary = "Confirmar recebimento do pagamento (PENDENTE ou FIADO -> PAGO — UC19)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> registrarPagamento(
            @PathVariable Long pedidoId,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pagamentoService.registrarPagamento(pedidoId, principal));
    }

    @PatchMapping("/{pedidoId}/fiado")
    @Operation(
            summary = "Registrar pagamento do pedido como fiado (PENDENTE -> FIADO — UC21)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> marcarFiado(
            @PathVariable Long pedidoId,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pagamentoService.marcarFiado(pedidoId, principal));
    }

    @PatchMapping("/{pedidoId}/status")
    @Operation(
            summary = "Atualizar manualmente o status do pagamento do pedido (UC20)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<PedidoResponse> atualizarStatus(
            @PathVariable Long pedidoId,
            @RequestBody @Valid AtualizarStatusPagamentoRequest request,
            @AuthenticationPrincipal UsuarioPrincipal principal
    ) {
        return ResponseEntity.ok(pagamentoService.atualizarStatus(pedidoId, request, principal));
    }
}
