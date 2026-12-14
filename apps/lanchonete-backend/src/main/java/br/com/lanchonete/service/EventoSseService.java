package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.EventoPedidoSse;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.model.entity.StatusPedido;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class EventoSseService {

    private static final Logger log = LoggerFactory.getLogger(EventoSseService.class);

    public static final String CANAL_BALCAO = "balcao";
    public static final String CANAL_COZINHA = "cozinha";
    private static final String PREFIXO_CANAL_PEDIDO = "pedido:";
    private static final long SSE_TIMEOUT_MS = 30L * 60L * 1000L; // 30 minutos
    private static final int MAX_EMITTERS_POR_CANAL = 100;
    private static final int MAX_EMITTERS_TOTAL = 500;

    private final Map<String, CopyOnWriteArrayList<SseEmitter>> canais = new ConcurrentHashMap<>();

    public SseEmitter inscreverBalcao() {
        return registrarEmitter(CANAL_BALCAO);
    }

    public SseEmitter inscreverCozinha() {
        return registrarEmitter(CANAL_COZINHA);
    }

    public SseEmitter inscreverPedido(Long pedidoId) {
        return registrarEmitter(canalPedido(pedidoId));
    }

    public void notificarPedidoAtualizado(String acao, PedidoResponse pedido) {
        EventoPedidoSse payload = EventoPedidoSse.of(acao, pedido);

        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    despacharEventoPedido(payload);
                }
            });
            return;
        }

        despacharEventoPedido(payload);
    }

    @Scheduled(fixedDelay = 25_000)
    public void enviarHeartbeat() {
        if (canais.isEmpty()) {
            return;
        }
        Map<String, Object> payload = Map.of("timestamp", Instant.now().toString());
        for (String canal : canais.keySet()) {
            enviarParaCanal(canal, "heartbeat", payload);
        }
    }

    int contarInscritos(String canal) {
        List<SseEmitter> lista = canais.get(canal);
        return lista == null ? 0 : lista.size();
    }

    public static String canalPedido(Long pedidoId) {
        return PREFIXO_CANAL_PEDIDO + pedidoId;
    }

    private SseEmitter registrarEmitter(String canal) {
        int totalAtivos = canais.values().stream().mapToInt(List::size).sum();
        if (totalAtivos >= MAX_EMITTERS_TOTAL || contarInscritos(canal) >= MAX_EMITTERS_POR_CANAL) {
            log.warn("Limite de conexões SSE atingido (canal={}, totalAtivos={}).", canal, totalAtivos);
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Limite de conexões em tempo real atingido. Tente novamente em instantes."
            );
        }

        SseEmitter emitter = createEmitter();
        CopyOnWriteArrayList<SseEmitter> inscritos = canais.computeIfAbsent(
                canal, chave -> new CopyOnWriteArrayList<>()
        );
        inscritos.add(emitter);

        Runnable remover = () -> removerEmitter(canal, emitter);
        emitter.onCompletion(remover);
        emitter.onTimeout(() -> {
            remover.run();
            emitter.complete();
        });
        emitter.onError(erro -> remover.run());

        try {
            emitter.send(SseEmitter.event()
                    .name("conectado")
                    .data(Map.of(
                            "canal", canal,
                            "timestamp", Instant.now().toString()
                    ), MediaType.APPLICATION_JSON));
        } catch (IOException | RuntimeException ex) {
            log.debug("Falha ao enviar handshake SSE no canal {}: {}", canal, ex.getMessage());
            remover.run();
        }

        return emitter;
    }

    SseEmitter createEmitter() {
        return new SseEmitter(SSE_TIMEOUT_MS);
    }

    private void despacharEventoPedido(EventoPedidoSse evento) {
        enviarParaCanal(CANAL_BALCAO, "pedido-atualizado", evento);

        if (evento.horaChegadaCozinha() != null || evento.status() == StatusPedido.CANCELADO) {
            enviarParaCanal(CANAL_COZINHA, "pedido-atualizado", evento);
        }

        enviarParaCanal(canalPedido(evento.pedidoId()), "pedido-atualizado", evento);
    }

    private void enviarParaCanal(String canal, String nomeEvento, Object dados) {
        CopyOnWriteArrayList<SseEmitter> inscritos = canais.get(canal);
        if (inscritos == null || inscritos.isEmpty()) {
            return;
        }

        for (SseEmitter emitter : inscritos) {
            try {
                emitter.send(SseEmitter.event()
                        .name(nomeEvento)
                        .data(dados, MediaType.APPLICATION_JSON));
            } catch (IOException | RuntimeException ex) {
                log.debug("Removendo cliente SSE desconectado do canal {}: {}", canal, ex.getMessage());
                removerEmitter(canal, emitter);
                try {
                    emitter.complete();
                } catch (RuntimeException ignored) {
                    // Conexão já encerrada pelo container
                }
            }
        }
    }

    private void removerEmitter(String canal, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> inscritos = canais.get(canal);
        if (inscritos != null) {
            inscritos.remove(emitter);
            if (inscritos.isEmpty()) {
                canais.remove(canal, inscritos);
            }
        }
    }
}
