package br.com.lanchonete.service;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AtualizarStatusPagamentoRequest;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.model.entity.Cliente;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.Pagamento;
import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.PagamentoRepository;
import br.com.lanchonete.repository.PedidoRepository;
import br.com.lanchonete.repository.UsuarioRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PagamentoServiceTest {

    @Mock
    private PedidoRepository pedidoRepository;
    @Mock
    private PagamentoRepository pagamentoRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private EventoSseService eventoSseService;

    private PagamentoService pagamentoService;
    private Usuario balcao;
    private UsuarioPrincipal principalBalcao;

    @BeforeEach
    void setUp() {
        pagamentoService = new PagamentoService(
                pedidoRepository,
                pagamentoRepository,
                usuarioRepository,
                eventoSseService
        );
        balcao = new Usuario("Operador Balcão", "balcao.demo", "hash", PapelUsuario.BALCAO);
        ReflectionTestUtils.setField(balcao, "id", 10L);
        principalBalcao = new UsuarioPrincipal(10L, "balcao.demo", "Operador Balcão", PapelUsuario.BALCAO);
    }

    @Test
    void deveMarcarFiadoEPosteriormenteQuitarComoPago() {
        Pedido pedido = criarPedidoComPagamento(15L, StatusPedido.CONCLUIDO, StatusPagamento.PENDENTE);

        when(pedidoRepository.findByIdDetalhado(15L)).thenReturn(Optional.of(pedido));
        when(usuarioRepository.findById(10L)).thenReturn(Optional.of(balcao));
        when(pagamentoRepository.saveAndFlush(any(Pagamento.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse emFiado = pagamentoService.marcarFiado(15L, principalBalcao);
        assertThat(emFiado.pagamento().status()).isEqualTo(StatusPagamento.FIADO);
        assertThat(emFiado.pagamento().dataConfirmacao()).isNull();
        assertThat(emFiado.pagamento().usuarioResponsavel().id()).isEqualTo(10L);

        // Duplicar fiado deve retornar 409
        assertThatThrownBy(() -> pagamentoService.marcarFiado(15L, principalBalcao))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        // Quitar o fiado via registrarPagamento (UC19)
        PedidoResponse quitado = pagamentoService.registrarPagamento(15L, principalBalcao);
        assertThat(quitado.pagamento().status()).isEqualTo(StatusPagamento.PAGO);
        assertThat(quitado.pagamento().dataConfirmacao()).isNotNull();
        verify(eventoSseService, atLeastOnce()).notificarPedidoAtualizado(eq("PAGAMENTO_ATUALIZADO"), any(PedidoResponse.class));

        // Pagamento já PAGO não pode ser registrado novamente nem virar FIADO
        assertThatThrownBy(() -> pagamentoService.registrarPagamento(15L, principalBalcao))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThatThrownBy(() -> pagamentoService.marcarFiado(15L, principalBalcao))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void deveBloquearOperacoesEmPedidoCanceladoECancelamentoDiretoDePagamento() {
        Pedido cancelado = criarPedidoComPagamento(16L, StatusPedido.CANCELADO, StatusPagamento.CANCELADO);
        when(pedidoRepository.findByIdDetalhado(16L)).thenReturn(Optional.of(cancelado));

        assertThatThrownBy(() -> pagamentoService.registrarPagamento(16L, principalBalcao))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        Pedido ativo = criarPedidoComPagamento(17L, StatusPedido.CONFIRMADO, StatusPagamento.PENDENTE);
        when(pedidoRepository.findByIdDetalhado(17L)).thenReturn(Optional.of(ativo));

        assertThatThrownBy(() -> pagamentoService.atualizarStatus(
                17L, new AtualizarStatusPagamentoRequest(StatusPagamento.CANCELADO), principalBalcao
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);

        when(usuarioRepository.findById(10L)).thenReturn(Optional.of(balcao));
        when(pagamentoRepository.saveAndFlush(any(Pagamento.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse pago = pagamentoService.atualizarStatus(
                17L, new AtualizarStatusPagamentoRequest(StatusPagamento.PAGO), principalBalcao
        );
        assertThat(pago.pagamento().status()).isEqualTo(StatusPagamento.PAGO);
        assertThat(pago.pagamento().dataConfirmacao()).isNotNull();

        PedidoResponse revertido = pagamentoService.atualizarStatus(
                17L, new AtualizarStatusPagamentoRequest(StatusPagamento.PENDENTE), principalBalcao
        );
        assertThat(revertido.pagamento().status()).isEqualTo(StatusPagamento.PENDENTE);
        assertThat(revertido.pagamento().dataConfirmacao()).isNull();
    }

    private Pedido criarPedidoComPagamento(Long id, StatusPedido statusPedido, StatusPagamento statusPagamento) {
        Cliente cliente = new Cliente("Maria", "83999998888");
        ReflectionTestUtils.setField(cliente, "id", 1L);

        Pedido pedido = new Pedido();
        ReflectionTestUtils.setField(pedido, "id", id);
        pedido.setOrigem(OrigemPedido.ONLINE);
        pedido.setFormaConsumo(FormaConsumo.RETIRADA);
        pedido.setStatus(statusPedido);
        pedido.setCliente(cliente);
        pedido.setSubtotal(new BigDecimal("42.00"));
        pedido.setTotal(new BigDecimal("42.00"));

        Pagamento pagamento = new Pagamento(FormaPagamento.DINHEIRO, new BigDecimal("42.00"), null);
        ReflectionTestUtils.setField(pagamento, "id", id);
        pagamento.setStatus(statusPagamento);
        pedido.definirPagamento(pagamento);
        return pedido;
    }
}
