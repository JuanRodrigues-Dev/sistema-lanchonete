package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.Cliente;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.ItemPedido;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.Pagamento;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import br.com.lanchonete.model.entity.Usuario;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record PedidoResponse(
        Long id,
        OrigemPedido origem,
        FormaConsumo formaConsumo,
        Integer mesaNumero,
        String enderecoRua,
        String enderecoNumero,
        String enderecoBairro,
        String enderecoComplemento,
        String pontoReferencia,
        BigDecimal taxaEntrega,
        BigDecimal subtotal,
        BigDecimal desconto,
        BigDecimal total,
        StatusPedido status,
        Instant dataCriacao,
        Instant horaChegadaCozinha,
        String motivoCancelamento,
        Instant dataCancelamento,
        Long versao,
        String cupomCodigo,
        ClienteResumoResponse cliente,
        List<ItemPedidoResponse> itens,
        PagamentoResponse pagamento,
        UsuarioResumoResponse usuarioAtendente,
        UsuarioResumoResponse usuarioBalcao,
        UsuarioResumoResponse usuarioCancelamento
) {
    public static PedidoResponse fromEntity(Pedido pedido) {
        return new PedidoResponse(
                pedido.getId(),
                pedido.getOrigem(),
                pedido.getFormaConsumo(),
                pedido.getMesaNumero(),
                pedido.getEnderecoRua(),
                pedido.getEnderecoNumero(),
                pedido.getEnderecoBairro(),
                pedido.getEnderecoComplemento(),
                pedido.getPontoReferencia(),
                pedido.getTaxaEntrega(),
                pedido.getSubtotal(),
                pedido.getDesconto(),
                pedido.getTotal(),
                pedido.getStatus(),
                pedido.getDataCriacao(),
                pedido.getHoraChegadaCozinha(),
                pedido.getMotivoCancelamento(),
                pedido.getDataCancelamento(),
                pedido.getVersao(),
                pedido.getCupom() != null ? pedido.getCupom().getCodigo() : null,
                ClienteResumoResponse.fromEntity(pedido.getCliente()),
                pedido.getItens().stream().map(ItemPedidoResponse::fromEntity).toList(),
                pedido.getPagamento() != null ? PagamentoResponse.fromEntity(pedido.getPagamento()) : null,
                UsuarioResumoResponse.fromEntity(pedido.getUsuarioAtendente()),
                UsuarioResumoResponse.fromEntity(pedido.getUsuarioBalcao()),
                UsuarioResumoResponse.fromEntity(pedido.getUsuarioCancelamento())
        );
    }

    public record ClienteResumoResponse(Long id, String nome, String telefone) {
        public static ClienteResumoResponse fromEntity(Cliente cliente) {
            return new ClienteResumoResponse(cliente.getId(), cliente.getNome(), cliente.getTelefone());
        }
    }

    public record UsuarioResumoResponse(Long id, String nome) {
        public static UsuarioResumoResponse fromEntity(Usuario usuario) {
            return usuario != null ? new UsuarioResumoResponse(usuario.getId(), usuario.getNome()) : null;
        }
    }

    public record ItemPedidoResponse(
            Long id,
            Long produtoId,
            String produtoNome,
            Integer quantidade,
            BigDecimal precoUnitario,
            String observacao
    ) {
        public static ItemPedidoResponse fromEntity(ItemPedido item) {
            return new ItemPedidoResponse(
                    item.getId(),
                    item.getProduto().getId(),
                    item.getProduto().getNome(),
                    item.getQuantidade(),
                    item.getPrecoUnitario(),
                    item.getObservacao()
            );
        }
    }

    public record PagamentoResponse(
            Long id,
            FormaPagamento formaPagamento,
            StatusPagamento status,
            BigDecimal valor,
            BigDecimal trocoPara,
            Instant dataConfirmacao,
            UsuarioResumoResponse usuarioResponsavel
    ) {
        public static PagamentoResponse fromEntity(Pagamento pagamento) {
            return new PagamentoResponse(
                    pagamento.getId(),
                    pagamento.getFormaPagamento(),
                    pagamento.getStatus(),
                    pagamento.getValor(),
                    pagamento.getTrocoPara(),
                    pagamento.getDataConfirmacao(),
                    UsuarioResumoResponse.fromEntity(pagamento.getUsuarioResponsavel())
            );
        }
    }
}
