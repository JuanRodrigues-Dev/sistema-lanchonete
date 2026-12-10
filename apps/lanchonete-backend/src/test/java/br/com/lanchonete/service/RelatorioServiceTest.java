package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.RelatorioVendasResponse;
import br.com.lanchonete.model.dto.ResumoPedidoRelatorio;
import br.com.lanchonete.model.entity.Cliente;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.Pagamento;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import br.com.lanchonete.repository.PedidoRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RelatorioServiceTest {

    @Mock
    private PedidoRepository pedidoRepository;

    private RelatorioService relatorioService;

    @BeforeEach
    void setUp() {
        relatorioService = new RelatorioService(pedidoRepository);
    }

    @Test
    @SuppressWarnings("unchecked")
    void deveCalcularIndicadoresFinanceirosTicketMedioEDistribuicoesCorretamente() {
        List<ResumoPedidoRelatorio> resumos = List.of(
                // 2 pedidos pagos: R$ 40,00 + R$ 60,00 = R$ 100,00 (ticket médio R$ 50,00)
                new ResumoPedidoRelatorio(
                        StatusPedido.ENTREGUE, FormaConsumo.ENTREGA, new BigDecimal("40.00"),
                        FormaPagamento.PIX, StatusPagamento.PAGO
                ),
                new ResumoPedidoRelatorio(
                        StatusPedido.RETIRADO, FormaConsumo.RETIRADA, new BigDecimal("60.00"),
                        FormaPagamento.CARTAO, StatusPagamento.PAGO
                ),
                // 1 pendente: R$ 25,00
                new ResumoPedidoRelatorio(
                        StatusPedido.EM_PREPARO, FormaConsumo.ENTREGA, new BigDecimal("25.00"),
                        FormaPagamento.DINHEIRO, StatusPagamento.PENDENTE
                ),
                // 1 fiado: R$ 35,00
                new ResumoPedidoRelatorio(
                        StatusPedido.SERVIDO, FormaConsumo.LOCAL, new BigDecimal("35.00"),
                        FormaPagamento.PIX, StatusPagamento.FIADO
                ),
                // 1 cancelado: R$ 50,00 (não entra nas distribuições nem nos válidos)
                new ResumoPedidoRelatorio(
                        StatusPedido.CANCELADO, FormaConsumo.ENTREGA, new BigDecimal("50.00"),
                        FormaPagamento.PIX, StatusPagamento.CANCELADO
                )
        );

        when(pedidoRepository.buscarResumosParaRelatorio(any(Instant.class), any(Instant.class)))
                .thenReturn(resumos);

        Pedido pRecente = criarPedidoSimples(99L);
        when(pedidoRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(pRecente)));
        when(pedidoRepository.findAllDetalhadosByIdIn(List.of(99L)))
                .thenReturn(List.of(pRecente));

        RelatorioVendasResponse rel = relatorioService.gerarRelatorio(
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 9)
        );

        assertThat(rel.totalPedidos()).isEqualTo(5L);
        assertThat(rel.pedidosValidos()).isEqualTo(4L);
        assertThat(rel.pedidosPagos()).isEqualTo(2L);
        assertThat(rel.pedidosPendentes()).isEqualTo(1L);
        assertThat(rel.pedidosFiado()).isEqualTo(1L);
        assertThat(rel.pedidosCancelados()).isEqualTo(1L);

        assertThat(rel.faturamentoPago()).isEqualByComparingTo("100.00");
        assertThat(rel.ticketMedio()).isEqualByComparingTo("50.00");
        assertThat(rel.valorPendente()).isEqualByComparingTo("25.00");
        assertThat(rel.valorFiado()).isEqualByComparingTo("35.00");
        assertThat(rel.valorCancelado()).isEqualByComparingTo("50.00");

        // ENTREGA tem 2 dos 4 pedidos válidos -> 50.00% e R$ 65.00
        var distEntrega = rel.distribuicaoPorConsumo().stream()
                .filter(d -> d.chave().equals("ENTREGA"))
                .findFirst()
                .orElseThrow();
        assertThat(distEntrega.quantidade()).isEqualTo(2L);
        assertThat(distEntrega.valorTotal()).isEqualByComparingTo("65.00");
        assertThat(distEntrega.percentualPedidos()).isEqualByComparingTo("50.00");

        // PIX tem 2 dos 4 pedidos válidos -> 50.00% e R$ 75.00
        var distPix = rel.distribuicaoPorPagamento().stream()
                .filter(d -> d.chave().equals("PIX"))
                .findFirst()
                .orElseThrow();
        assertThat(distPix.quantidade()).isEqualTo(2L);
        assertThat(distPix.valorTotal()).isEqualByComparingTo("75.00");
        assertThat(distPix.percentualPedidos()).isEqualByComparingTo("50.00");

        assertThat(rel.ultimosPedidos()).hasSize(1);
        assertThat(rel.ultimosPedidos().get(0).id()).isEqualTo(99L);
    }

    @Test
    void deveRejeitarDataFinalAnteriorADataInicial() {
        assertThatThrownBy(() -> relatorioService.gerarRelatorio(
                LocalDate.of(2026, 12, 10),
                LocalDate.of(2026, 12, 5)
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }

    private Pedido criarPedidoSimples(Long id) {
        Cliente cliente = new Cliente("João", "83988887777");
        ReflectionTestUtils.setField(cliente, "id", 1L);

        Pedido p = new Pedido();
        ReflectionTestUtils.setField(p, "id", id);
        p.setOrigem(OrigemPedido.ONLINE);
        p.setFormaConsumo(FormaConsumo.ENTREGA);
        p.setStatus(StatusPedido.ENTREGUE);
        p.setCliente(cliente);
        p.setSubtotal(new BigDecimal("40.00"));
        p.setTotal(new BigDecimal("40.00"));

        Pagamento pag = new Pagamento(FormaPagamento.PIX, new BigDecimal("40.00"), null);
        ReflectionTestUtils.setField(pag, "id", id);
        pag.setStatus(StatusPagamento.PAGO);
        p.definirPagamento(pag);
        return p;
    }
}
