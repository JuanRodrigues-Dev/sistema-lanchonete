package br.com.lanchonete.service;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.CancelarPedidoClienteRequest;
import br.com.lanchonete.model.dto.ConfiguracaoLojaResponse;
import br.com.lanchonete.model.dto.CriarPedidoRequest;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.model.entity.Categoria;
import br.com.lanchonete.model.entity.Cliente;
import br.com.lanchonete.model.entity.Cupom;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.Pagamento;
import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.Produto;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import br.com.lanchonete.model.entity.TipoDesconto;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.ClienteRepository;
import br.com.lanchonete.repository.PedidoRepository;
import br.com.lanchonete.repository.ProdutoRepository;
import br.com.lanchonete.repository.UsuarioRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PedidoServiceTest {

    @Mock
    private PedidoRepository pedidoRepository;
    @Mock
    private ClienteRepository clienteRepository;
    @Mock
    private ProdutoRepository produtoRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private CupomService cupomService;
    @Mock
    private ConfiguracaoLojaService configuracaoLojaService;
    @Mock
    private EventoSseService eventoSseService;

    private PedidoService pedidoService;
    private Produto burger;

    @BeforeEach
    void setUp() {
        pedidoService = new PedidoService(
                pedidoRepository,
                clienteRepository,
                produtoRepository,
                usuarioRepository,
                cupomService,
                configuracaoLojaService,
                eventoSseService
        );
        Categoria cat = new Categoria("Hambúrgueres");
        burger = new Produto("Explosão Clássico", "Desc", null, new BigDecimal("25.00"), true, cat);
    }

    @Test
    void deveCriarPedidoOnlineDeEntregaComCupomObservacaoETrocoValido() {
        when(configuracaoLojaService.obter()).thenReturn(new ConfiguracaoLojaResponse(
                true, new BigDecimal("6.00"), 40, "83999990000", Instant.now()
        ));
        when(clienteRepository.findByTelefone("83988887777")).thenReturn(Optional.empty());
        when(clienteRepository.save(any(Cliente.class))).thenAnswer(inv -> inv.getArgument(0));
        when(produtoRepository.findByIdWithCategoria(1L)).thenReturn(Optional.of(burger));

        Cupom cupom = new Cupom("DEMO10", TipoDesconto.PERCENTUAL, new BigDecimal("10.00"),
                LocalDate.now().minusDays(1), LocalDate.now().plusDays(5), BigDecimal.ZERO);
        when(cupomService.validarECalcular("DEMO10", new BigDecimal("50.00")))
                .thenReturn(new CupomService.ResultadoValidacaoCupom(cupom, new BigDecimal("5.00")));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        CriarPedidoRequest req = new CriarPedidoRequest(
                OrigemPedido.ONLINE,
                FormaConsumo.ENTREGA,
                new CriarPedidoRequest.ClienteInput("João Silva", "(83) 98888-7777"),
                List.of(new CriarPedidoRequest.ItemPedidoInput(1L, 2, "  Sem cebola  ")),
                "DEMO10",
                FormaPagamento.DINHEIRO,
                new BigDecimal("100.00"),
                null,
                new CriarPedidoRequest.EnderecoInput("Rua Central", "120", "Centro", null, null)
        );

        PedidoResponse res = pedidoService.criar(req, null);

        assertThat(res.status()).isEqualTo(StatusPedido.NOVO_PEDIDO);
        assertThat(res.cliente().telefone()).isEqualTo("83988887777");
        assertThat(res.subtotal()).isEqualByComparingTo("50.00");
        assertThat(res.desconto()).isEqualByComparingTo("5.00");
        assertThat(res.taxaEntrega()).isEqualByComparingTo("6.00");
        assertThat(res.total()).isEqualByComparingTo("51.00");
        assertThat(res.itens().get(0).observacao()).isEqualTo("Sem cebola");
        assertThat(res.pagamento().status()).isEqualTo(StatusPagamento.PENDENTE);
        assertThat(res.pagamento().trocoPara()).isEqualByComparingTo("100.00");
        verify(eventoSseService).notificarPedidoAtualizado(eq("CRIADO"), any(PedidoResponse.class));
    }

    @Test
    void deveBloquearPedidoOnlineQuandoLojaEstiverFechada() {
        when(configuracaoLojaService.obter()).thenReturn(new ConfiguracaoLojaResponse(
                false, new BigDecimal("5.00"), 40, null, Instant.now()
        ));

        CriarPedidoRequest req = new CriarPedidoRequest(
                OrigemPedido.ONLINE,
                FormaConsumo.RETIRADA,
                new CriarPedidoRequest.ClienteInput("Maria", "83988887777"),
                List.of(new CriarPedidoRequest.ItemPedidoInput(1L, 1, null)),
                null,
                FormaPagamento.PIX,
                null,
                null,
                null
        );

        assertThatThrownBy(() -> pedidoService.criar(req, null))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void deveCriarPedidoPresencialConfirmadoSemExigirTelefoneReal() {
        when(configuracaoLojaService.obter()).thenReturn(new ConfiguracaoLojaResponse(
                false, new BigDecimal("5.00"), 40, null, Instant.now()
        ));
        Usuario atendente = new Usuario("Atendente", "atendente.demo", "hash", PapelUsuario.ATENDENTE);
        when(usuarioRepository.findById(2L)).thenReturn(Optional.of(atendente));
        when(clienteRepository.save(any(Cliente.class))).thenAnswer(inv -> inv.getArgument(0));
        when(produtoRepository.findByIdWithCategoria(1L)).thenReturn(Optional.of(burger));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        UsuarioPrincipal principal = new UsuarioPrincipal(2L, "atendente.demo", "Atendente", PapelUsuario.ATENDENTE);
        CriarPedidoRequest req = new CriarPedidoRequest(
                OrigemPedido.PRESENCIAL,
                FormaConsumo.LOCAL,
                new CriarPedidoRequest.ClienteInput("Mesa 4", ""),
                List.of(new CriarPedidoRequest.ItemPedidoInput(1L, 1, null)),
                null,
                FormaPagamento.CARTAO,
                null,
                4,
                null
        );

        PedidoResponse res = pedidoService.criar(req, principal);

        assertThat(res.status()).isEqualTo(StatusPedido.CONFIRMADO);
        assertThat(res.mesaNumero()).isEqualTo(4);
        assertThat(res.cliente().telefone()).startsWith("PRES-");
    }

    @Test
    void deveRejeitarTrocoForaDeEntregaComDinheiroOuMenorQueTotal() {
        when(configuracaoLojaService.obter()).thenReturn(new ConfiguracaoLojaResponse(
                true, new BigDecimal("5.00"), 40, null, Instant.now()
        ));
        when(clienteRepository.findByTelefone("83988887777")).thenReturn(Optional.empty());
        when(clienteRepository.save(any(Cliente.class))).thenAnswer(inv -> inv.getArgument(0));
        when(produtoRepository.findByIdWithCategoria(1L)).thenReturn(Optional.of(burger));

        CriarPedidoRequest reqRetiradaComTroco = new CriarPedidoRequest(
                OrigemPedido.ONLINE,
                FormaConsumo.RETIRADA,
                new CriarPedidoRequest.ClienteInput("João", "83988887777"),
                List.of(new CriarPedidoRequest.ItemPedidoInput(1L, 1, null)),
                null,
                FormaPagamento.DINHEIRO,
                new BigDecimal("50.00"),
                null,
                null
        );

        assertThatThrownBy(() -> pedidoService.criar(reqRetiradaComTroco, null))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);

        CriarPedidoRequest reqTrocoInsuficiente = new CriarPedidoRequest(
                OrigemPedido.ONLINE,
                FormaConsumo.ENTREGA,
                new CriarPedidoRequest.ClienteInput("João", "83988887777"),
                List.of(new CriarPedidoRequest.ItemPedidoInput(1L, 1, null)),
                null,
                FormaPagamento.DINHEIRO,
                new BigDecimal("20.00"),
                null,
                new CriarPedidoRequest.EnderecoInput("Rua A", "10", "Centro", null, null)
        );

        assertThatThrownBy(() -> pedidoService.criar(reqTrocoInsuficiente, null))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }

    @Test
    void cancelarPeloClienteDeveCancelarPedidoEPagamentoAntesDaConfirmacaoEBloquearApos() {
        Pedido pedido = new Pedido();
        pedido.setOrigem(OrigemPedido.ONLINE);
        pedido.setFormaConsumo(FormaConsumo.RETIRADA);
        pedido.setStatus(StatusPedido.NOVO_PEDIDO);
        pedido.setCliente(new Cliente("Ana", "83988881111"));
        pedido.definirPagamento(new Pagamento(FormaPagamento.PIX, new BigDecimal("25.00"), null));

        when(pedidoRepository.findByIdDetalhado(10L)).thenReturn(Optional.of(pedido));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse cancelado = pedidoService.cancelarPeloCliente(
                10L, new CancelarPedidoClienteRequest("(83) 98888-1111")
        );

        assertThat(cancelado.status()).isEqualTo(StatusPedido.CANCELADO);
        assertThat(cancelado.pagamento().status()).isEqualTo(StatusPagamento.CANCELADO);

        pedido.setStatus(StatusPedido.CONFIRMADO);
        assertThatThrownBy(() -> pedidoService.cancelarPeloCliente(
                10L, new CancelarPedidoClienteRequest("83988881111")
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }
}
