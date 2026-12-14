package br.com.lanchonete.controller;

import br.com.lanchonete.service.EventoSseService;
import br.com.lanchonete.service.PedidoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/eventos")
@Tag(name = "Eventos (SSE)", description = "Canais de atualização em tempo real via Server-Sent Events para Balcão, Cozinha e Cliente")
public class EventoSseController {

    private final EventoSseService eventoSseService;
    private final PedidoService pedidoService;

    public EventoSseController(EventoSseService eventoSseService, PedidoService pedidoService) {
        this.eventoSseService = eventoSseService;
        this.pedidoService = pedidoService;
    }

    @GetMapping(value = "/balcao", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @PreAuthorize("hasAnyRole('BALCAO', 'ADMIN')")
    @Operation(
            summary = "Assinar canal SSE de eventos em tempo real do painel do balcão",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public SseEmitter assinarBalcao() {
        return eventoSseService.inscreverBalcao();
    }

    @GetMapping(value = "/cozinha", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @PreAuthorize("hasAnyRole('COZINHA', 'BALCAO', 'ADMIN')")
    @Operation(
            summary = "Assinar canal SSE de eventos em tempo real da fila da cozinha (KDS)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public SseEmitter assinarCozinha() {
        return eventoSseService.inscreverCozinha();
    }

    @GetMapping(value = "/pedidos/{id}", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Assinar canal SSE público de acompanhamento de um pedido específico (validado por telefone)")
    public SseEmitter assinarPedidoCliente(
            @PathVariable Long id,
            @RequestParam String telefone
    ) {
        pedidoService.consultarStatusCliente(id, telefone);
        return eventoSseService.inscreverPedido(id);
    }
}
