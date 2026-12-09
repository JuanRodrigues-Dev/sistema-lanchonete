package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class EventoSseServiceTest {

    private Deque<SseEmitter> filaMocks;
    private EventoSseService eventoSseService;

    @BeforeEach
    void setUp() {
        filaMocks = new ArrayDeque<>();
        eventoSseService = new EventoSseService() {
            @Override
            SseEmitter createEmitter() {
                return filaMocks.isEmpty() ? mock(SseEmitter.class) : filaMocks.poll();
            }
        };
    }

    @AfterEach
    void tearDown() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
        TransactionSynchronizationManager.setActualTransactionActive(false);
    }

    @Test
    void deveRoteiarEventosParaBalcaoPedidoECozinhaSomenteQuandoAplicavel() throws IOException {
        SseEmitter emitterBalcao = mock(SseEmitter.class);
        SseEmitter emitterCozinha = mock(SseEmitter.class);
        SseEmitter emitterPedido = mock(SseEmitter.class);
        filaMocks.addAll(List.of(emitterBalcao, emitterCozinha, emitterPedido));

        eventoSseService.inscreverBalcao();
        eventoSseService.inscreverCozinha();
        eventoSseService.inscreverPedido(42L);

        // 1 envio inicial ("conectado") em cada inscrição
        verify(emitterBalcao, times(1)).send(any(SseEmitter.SseEventBuilder.class));
        verify(emitterCozinha, times(1)).send(any(SseEmitter.SseEventBuilder.class));
        verify(emitterPedido, times(1)).send(any(SseEmitter.SseEventBuilder.class));

        // Novo pedido online ainda NÃO chegou na cozinha: notifica balcão e pedido:42, mas não cozinha
        PedidoResponse novoOnline = criarPedidoResponse(42L, StatusPedido.NOVO_PEDIDO, null);
        eventoSseService.notificarPedidoAtualizado("CRIADO", novoOnline);

        verify(emitterBalcao, times(2)).send(any(SseEmitter.SseEventBuilder.class));
        verify(emitterPedido, times(2)).send(any(SseEmitter.SseEventBuilder.class));
        verify(emitterCozinha, times(1)).send(any(SseEmitter.SseEventBuilder.class));

        // Pedido confirmado com horaChegadaCozinha: notifica todos os 3 canais
        PedidoResponse confirmado = criarPedidoResponse(42L, StatusPedido.CONFIRMADO, Instant.now());
        eventoSseService.notificarPedidoAtualizado("CONFIRMADO", confirmado);

        verify(emitterBalcao, times(3)).send(any(SseEmitter.SseEventBuilder.class));
        verify(emitterPedido, times(3)).send(any(SseEmitter.SseEventBuilder.class));
        verify(emitterCozinha, times(2)).send(any(SseEmitter.SseEventBuilder.class));
    }

    @Test
    void deveRemoverEmitterAutomaticamenteEmErroDeEnvioEEnviarHeartbeat() throws IOException {
        SseEmitter emitterSaudavel = mock(SseEmitter.class);
        SseEmitter emitterQuebrado = mock(SseEmitter.class);
        filaMocks.addAll(List.of(emitterSaudavel, emitterQuebrado));

        eventoSseService.inscreverBalcao();
        eventoSseService.inscreverBalcao();
        assertThat(eventoSseService.contarInscritos(EventoSseService.CANAL_BALCAO)).isEqualTo(2);

        // Falha no próximo envio (heartbeat) do emitterQuebrado
        doThrow(new IOException("Broken pipe")).when(emitterQuebrado).send(any(SseEmitter.SseEventBuilder.class));

        eventoSseService.enviarHeartbeat();

        assertThat(eventoSseService.contarInscritos(EventoSseService.CANAL_BALCAO)).isEqualTo(1);
        verify(emitterQuebrado).complete();
    }

    @Test
    void deveAguardarAfterCommitQuandoHouverTransacaoAtiva() throws IOException {
        SseEmitter emitterBalcao = mock(SseEmitter.class);
        filaMocks.add(emitterBalcao);
        eventoSseService.inscreverBalcao();
        verify(emitterBalcao, times(1)).send(any(SseEmitter.SseEventBuilder.class));

        TransactionSynchronizationManager.initSynchronization();
        TransactionSynchronizationManager.setActualTransactionActive(true);

        PedidoResponse confirmado = criarPedidoResponse(99L, StatusPedido.CONFIRMADO, Instant.now());
        eventoSseService.notificarPedidoAtualizado("CONFIRMADO", confirmado);

        // Antes do commit, nenhum evento novo deve ter sido despachado
        verify(emitterBalcao, times(1)).send(any(SseEmitter.SseEventBuilder.class));

        for (TransactionSynchronization sync : TransactionSynchronizationManager.getSynchronizations()) {
            sync.afterCommit();
        }

        // Após o commit, o evento é enviado
        verify(emitterBalcao, times(2)).send(any(SseEmitter.SseEventBuilder.class));
    }

    private PedidoResponse criarPedidoResponse(Long id, StatusPedido status, Instant horaChegadaCozinha) {
        return new PedidoResponse(
                id,
                OrigemPedido.ONLINE,
                FormaConsumo.ENTREGA,
                null,
                "Rua A",
                "10",
                "Centro",
                null,
                null,
                new BigDecimal("5.00"),
                new BigDecimal("25.00"),
                BigDecimal.ZERO,
                new BigDecimal("30.00"),
                status,
                Instant.now(),
                horaChegadaCozinha,
                null,
                null,
                0L,
                null,
                new PedidoResponse.ClienteResumoResponse(1L, "João", "83988887777"),
                List.of(),
                new PedidoResponse.PagamentoResponse(
                        1L, FormaPagamento.PIX, StatusPagamento.PENDENTE, new BigDecimal("30.00"), null, null, null
                ),
                null,
                null,
                null
        );
    }
}
