package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.PedidoFiltro;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.model.dto.RelatorioVendasResponse;
import br.com.lanchonete.model.dto.RelatorioVendasResponse.ItemDistribuicaoResponse;
import br.com.lanchonete.model.dto.ResumoPedidoRelatorio;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import br.com.lanchonete.repository.PedidoRepository;
import br.com.lanchonete.repository.PedidoSpecifications;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RelatorioService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final BigDecimal CEM = new BigDecimal("100");
    private static final Instant LIMITE_SUPERIOR_PADRAO = Instant.parse("9999-12-31T23:59:59Z");
    private static final int LIMITE_ULTIMOS_PEDIDOS = 10;

    private final PedidoRepository pedidoRepository;

    public RelatorioService(PedidoRepository pedidoRepository) {
        this.pedidoRepository = pedidoRepository;
    }

    @Transactional(readOnly = true)
    public RelatorioVendasResponse gerarRelatorio(LocalDate dataInicio, LocalDate dataFim) {
        if (dataInicio != null && dataFim != null && dataFim.isBefore(dataInicio)) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "A data final não pode ser anterior à data inicial."
            );
        }

        Instant inicio = dataInicio != null
                ? dataInicio.atStartOfDay(PedidoSpecifications.ZONA_LOJA).toInstant()
                : Instant.EPOCH;
        Instant fimExclusivo = dataFim != null
                ? dataFim.plusDays(1).atStartOfDay(PedidoSpecifications.ZONA_LOJA).toInstant()
                : LIMITE_SUPERIOR_PADRAO;

        List<ResumoPedidoRelatorio> resumos = pedidoRepository.buscarResumosParaRelatorio(inicio, fimExclusivo);

        long totalPedidos = resumos.size();
        long pedidosValidos = 0L;
        long pedidosPagos = 0L;
        long pedidosPendentes = 0L;
        long pedidosFiado = 0L;
        long pedidosCancelados = 0L;

        BigDecimal faturamentoPago = ZERO;
        BigDecimal valorPendente = ZERO;
        BigDecimal valorFiado = ZERO;
        BigDecimal valorCancelado = ZERO;

        Map<FormaConsumo, Acumulador> porConsumo = new EnumMap<>(FormaConsumo.class);
        for (FormaConsumo consumo : FormaConsumo.values()) {
            porConsumo.put(consumo, new Acumulador());
        }

        Map<FormaPagamento, Acumulador> porPagamento = new EnumMap<>(FormaPagamento.class);
        for (FormaPagamento forma : FormaPagamento.values()) {
            porPagamento.put(forma, new Acumulador());
        }

        for (ResumoPedidoRelatorio item : resumos) {
            BigDecimal valor = item.total() != null
                    ? item.total().setScale(2, RoundingMode.HALF_UP)
                    : ZERO;

            if (item.statusPedido() == StatusPedido.CANCELADO) {
                pedidosCancelados++;
                valorCancelado = valorCancelado.add(valor);
                continue;
            }

            pedidosValidos++;

            if (item.formaConsumo() != null) {
                porConsumo.get(item.formaConsumo()).registrar(valor);
            }
            if (item.formaPagamento() != null) {
                porPagamento.get(item.formaPagamento()).registrar(valor);
            }

            if (item.statusPagamento() == StatusPagamento.PAGO) {
                pedidosPagos++;
                faturamentoPago = faturamentoPago.add(valor);
            } else if (item.statusPagamento() == StatusPagamento.FIADO) {
                pedidosFiado++;
                valorFiado = valorFiado.add(valor);
            } else if (item.statusPagamento() == StatusPagamento.PENDENTE) {
                pedidosPendentes++;
                valorPendente = valorPendente.add(valor);
            }
        }

        BigDecimal ticketMedio = pedidosPagos > 0
                ? faturamentoPago.divide(BigDecimal.valueOf(pedidosPagos), 2, RoundingMode.HALF_UP)
                : ZERO;

        List<ItemDistribuicaoResponse> distribuicaoConsumo = new ArrayList<>();
        for (FormaConsumo consumo : List.of(FormaConsumo.ENTREGA, FormaConsumo.RETIRADA, FormaConsumo.LOCAL)) {
            Acumulador acc = porConsumo.get(consumo);
            distribuicaoConsumo.add(new ItemDistribuicaoResponse(
                    consumo.name(),
                    rotuloConsumo(consumo),
                    acc.quantidade,
                    acc.valorTotal,
                    calcularPercentual(acc.quantidade, pedidosValidos)
            ));
        }

        List<ItemDistribuicaoResponse> distribuicaoPagamento = new ArrayList<>();
        for (FormaPagamento forma : List.of(FormaPagamento.PIX, FormaPagamento.CARTAO, FormaPagamento.DINHEIRO)) {
            Acumulador acc = porPagamento.get(forma);
            distribuicaoPagamento.add(new ItemDistribuicaoResponse(
                    forma.name(),
                    rotuloPagamento(forma),
                    acc.quantidade,
                    acc.valorTotal,
                    calcularPercentual(acc.quantidade, pedidosValidos)
            ));
        }

        List<PedidoResponse> ultimosPedidos = buscarUltimosPedidos(dataInicio, dataFim);

        return new RelatorioVendasResponse(
                dataInicio,
                dataFim,
                totalPedidos,
                pedidosValidos,
                pedidosPagos,
                pedidosPendentes,
                pedidosFiado,
                pedidosCancelados,
                faturamentoPago,
                ticketMedio,
                valorPendente,
                valorFiado,
                valorCancelado,
                distribuicaoConsumo,
                distribuicaoPagamento,
                ultimosPedidos
        );
    }

    private List<PedidoResponse> buscarUltimosPedidos(LocalDate dataInicio, LocalDate dataFim) {
        PedidoFiltro filtro = new PedidoFiltro(
                null, null, null, null, null, dataInicio, dataFim, null
        );
        Page<Pedido> pagina = pedidoRepository.findAll(
                PedidoSpecifications.comFiltro(filtro),
                PageRequest.of(0, LIMITE_ULTIMOS_PEDIDOS, Sort.by(Sort.Direction.DESC, "dataCriacao", "id"))
        );

        if (pagina.isEmpty()) {
            return List.of();
        }

        List<Long> idsOrdenados = pagina.getContent().stream().map(Pedido::getId).toList();
        Map<Long, Pedido> detalhados = pedidoRepository.findAllDetalhadosByIdIn(idsOrdenados).stream()
                .collect(Collectors.toMap(Pedido::getId, Function.identity(), (a, b) -> a));

        return idsOrdenados.stream()
                .map(detalhados::get)
                .filter(Objects::nonNull)
                .map(PedidoResponse::fromEntity)
                .toList();
    }

    private BigDecimal calcularPercentual(long parte, long total) {
        if (total <= 0 || parte <= 0) {
            return ZERO;
        }
        return BigDecimal.valueOf(parte)
                .multiply(CEM)
                .divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);
    }

    private String rotuloConsumo(FormaConsumo consumo) {
        return switch (consumo) {
            case ENTREGA -> "Entrega";
            case RETIRADA -> "Retirada no balcão";
            case LOCAL -> "Consumo no local";
        };
    }

    private String rotuloPagamento(FormaPagamento forma) {
        return switch (forma) {
            case PIX -> "PIX";
            case CARTAO -> "Cartão";
            case DINHEIRO -> "Dinheiro";
        };
    }

    private static final class Acumulador {
        private long quantidade = 0L;
        private BigDecimal valorTotal = ZERO;

        private void registrar(BigDecimal valor) {
            this.quantidade++;
            this.valorTotal = this.valorTotal.add(valor);
        }
    }
}
