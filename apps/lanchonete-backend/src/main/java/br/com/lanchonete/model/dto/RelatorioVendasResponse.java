package br.com.lanchonete.model.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record RelatorioVendasResponse(
        LocalDate dataInicio,
        LocalDate dataFim,
        long totalPedidos,
        long pedidosValidos,
        long pedidosPagos,
        long pedidosPendentes,
        long pedidosFiado,
        long pedidosCancelados,
        BigDecimal faturamentoPago,
        BigDecimal ticketMedio,
        BigDecimal valorPendente,
        BigDecimal valorFiado,
        BigDecimal valorCancelado,
        List<ItemDistribuicaoResponse> distribuicaoPorConsumo,
        List<ItemDistribuicaoResponse> distribuicaoPorPagamento,
        List<PedidoResponse> ultimosPedidos
) {
    public record ItemDistribuicaoResponse(
            String chave,
            String rotulo,
            long quantidade,
            BigDecimal valorTotal,
            BigDecimal percentualPedidos
    ) {
    }
}
