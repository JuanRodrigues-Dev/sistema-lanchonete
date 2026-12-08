package br.com.lanchonete.controller;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.CancelarPedidoClienteRequest;
import br.com.lanchonete.model.dto.CriarPedidoRequest;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.service.PedidoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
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
}
