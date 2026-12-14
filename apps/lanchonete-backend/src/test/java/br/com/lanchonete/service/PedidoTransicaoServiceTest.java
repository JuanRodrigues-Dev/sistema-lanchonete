package br.com.lanchonete.service;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AvancarStatusPedidoRequest;
import br.com.lanchonete.model.dto.CancelarPedidoRequest;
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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PedidoTransicaoServiceTest {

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

    private Usuario balcao1;
    private Usuario balcao2;
    private Usuario admin;
    private Usuario atendente1;
    private UsuarioPrincipal principalBalcao1;
    private UsuarioPrincipal principalBalcao2;
    private UsuarioPrincipal principalAdmin;
    private UsuarioPrincipal principalAtendente1;
    private UsuarioPrincipal principalAtendente2;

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

        balcao1 = criarUsuario(10L, "Balcão 1", "balcao1", PapelUsuario.BALCAO);
        balcao2 = criarUsuario(11L, "Balcão 2", "balcao2", PapelUsuario.BALCAO);
        admin = criarUsuario(1L, "Admin", "admin", PapelUsuario.ADMIN);
        atendente1 = criarUsuario(20L, "Atendente 1", "atendente1", PapelUsuario.ATENDENTE);

        principalBalcao1 = new UsuarioPrincipal(10L, "balcao1", "Balcão 1", PapelUsuario.BALCAO);
        principalBalcao2 = new UsuarioPrincipal(11L, "balcao2", "Balcão 2", PapelUsuario.BALCAO);
        principalAdmin = new UsuarioPrincipal(1L, "admin", "Admin", PapelUsuario.ADMIN);
        principalAtendente1 = new UsuarioPrincipal(20L, "atendente1", "Atendente 1", PapelUsuario.ATENDENTE);
        principalAtendente2 = new UsuarioPrincipal(21L, "atendente2", "Atendente 2", PapelUsuario.ATENDENTE);
    }

    @Test
    void deveExecutarCicloCompletoDePedidoOnlineDeEntregaDoBalcaoAteEntregue() {
        Pedido pedido = criarPedidoBase(100L, OrigemPedido.ONLINE, FormaConsumo.ENTREGA, StatusPedido.NOVO_PEDIDO);

        when(pedidoRepository.findByIdDetalhado(100L)).thenReturn(Optional.of(pedido));
        when(pedidoRepository.saveAndFlush(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));
        when(usuarioRepository.findById(10L)).thenReturn(Optional.of(balcao1));

        // Não deve permitir confirmar sem assumir primeiro (RN20)
        assertThatThrownBy(() -> pedidoService.confirmar(100L, principalBalcao1))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        PedidoResponse assumido = pedidoService.assumir(100L, principalBalcao1);
        assertThat(assumido.status()).isEqualTo(StatusPedido.AGUARDANDO_CONFIRMACAO);
        assertThat(assumido.usuarioBalcao().id()).isEqualTo(10L);

        // Outro operador do balcão não pode confirmar pedido assumido pelo colega
        when(usuarioRepository.findById(11L)).thenReturn(Optional.of(balcao2));
        assertThatThrownBy(() -> pedidoService.confirmar(100L, principalBalcao2))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        PedidoResponse confirmado = pedidoService.confirmar(100L, principalBalcao1);
        assertThat(confirmado.status()).isEqualTo(StatusPedido.CONFIRMADO);
        assertThat(confirmado.horaChegadaCozinha()).isNotNull();

        PedidoResponse emPreparo = pedidoService.iniciarPreparo(100L);
        assertThat(emPreparo.status()).isEqualTo(StatusPedido.EM_PREPARO);

        PedidoResponse concluido = pedidoService.concluir(100L);
        assertThat(concluido.status()).isEqualTo(StatusPedido.CONCLUIDO);

        // Modalidade ENTREGA não pode avançar para SERVIDO ou AGUARDANDO_RETIRADA
        assertThatThrownBy(() -> pedidoService.avancarStatus(
                100L, new AvancarStatusPedidoRequest(StatusPedido.SERVIDO)
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        PedidoResponse saiuEntrega = pedidoService.avancarStatus(
                100L, new AvancarStatusPedidoRequest(StatusPedido.SAIU_PARA_ENTREGA)
        );
        assertThat(saiuEntrega.status()).isEqualTo(StatusPedido.SAIU_PARA_ENTREGA);

        PedidoResponse entregue = pedidoService.avancarStatus(
                100L, new AvancarStatusPedidoRequest(StatusPedido.ENTREGUE)
        );
        assertThat(entregue.status()).isEqualTo(StatusPedido.ENTREGUE);
    }

    @Test
    void deveValidarFluxoPosConclusaoParaRetiradaELocal() {
        Pedido retirada = criarPedidoBase(101L, OrigemPedido.ONLINE, FormaConsumo.RETIRADA, StatusPedido.CONCLUIDO);
        Pedido local = criarPedidoBase(102L, OrigemPedido.PRESENCIAL, FormaConsumo.LOCAL, StatusPedido.CONCLUIDO);

        when(pedidoRepository.findByIdDetalhado(101L)).thenReturn(Optional.of(retirada));
        when(pedidoRepository.findByIdDetalhado(102L)).thenReturn(Optional.of(local));
        when(pedidoRepository.saveAndFlush(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThat(pedidoService.avancarStatus(101L, new AvancarStatusPedidoRequest(StatusPedido.AGUARDANDO_RETIRADA)).status())
                .isEqualTo(StatusPedido.AGUARDANDO_RETIRADA);
        assertThat(pedidoService.avancarStatus(101L, new AvancarStatusPedidoRequest(StatusPedido.RETIRADO)).status())
                .isEqualTo(StatusPedido.RETIRADO);

        assertThat(pedidoService.avancarStatus(102L, new AvancarStatusPedidoRequest(StatusPedido.SERVIDO)).status())
                .isEqualTo(StatusPedido.SERVIDO);
    }

    @Test
    void deveExigirEncaminhamentoDePedidoPresencialAntesDoPreparoEOrdenarFilaPorChegada() {
        Pedido presencial = criarPedidoBase(200L, OrigemPedido.PRESENCIAL, FormaConsumo.LOCAL, StatusPedido.CONFIRMADO);
        presencial.setUsuarioAtendente(atendente1);

        when(pedidoRepository.findByIdDetalhado(200L)).thenReturn(Optional.of(presencial));
        when(pedidoRepository.saveAndFlush(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        // Antes de encaminhar, cozinha não pode iniciar preparo
        assertThatThrownBy(() -> pedidoService.iniciarPreparo(200L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        // Outro atendente não pode encaminhar o pedido do colega
        assertThatThrownBy(() -> pedidoService.encaminharCozinha(200L, principalAtendente2))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);

        PedidoResponse encaminhado = pedidoService.encaminharCozinha(200L, principalAtendente1);
        assertThat(encaminhado.horaChegadaCozinha()).isNotNull();

        // Duplo encaminhamento deve retornar 409
        assertThatThrownBy(() -> pedidoService.encaminharCozinha(200L, principalAtendente1))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        // Fila da cozinha deve respeitar ordem FIFO de horaChegadaCozinha (RN03)
        Pedido maisTarde = criarPedidoBase(201L, OrigemPedido.ONLINE, FormaConsumo.RETIRADA, StatusPedido.CONFIRMADO);
        maisTarde.setHoraChegadaCozinha(Instant.parse("2026-12-09T15:10:00Z"));
        Pedido maisCedo = criarPedidoBase(202L, OrigemPedido.ONLINE, FormaConsumo.RETIRADA, StatusPedido.EM_PREPARO);
        maisCedo.setHoraChegadaCozinha(Instant.parse("2026-12-09T15:02:00Z"));

        when(pedidoRepository.findFilaCozinhaDetalhada(anyCollection())).thenReturn(List.of(maisTarde, maisCedo));

        List<PedidoResponse> fila = pedidoService.listarFilaCozinha();
        assertThat(fila).extracting(PedidoResponse::id).containsExactly(202L, 201L);
    }

    @Test
    void cancelarInternoDeveValidarAutoriaDeAtendenteECascatearCancelamentoNoPagamento() {
        Pedido online = criarPedidoBase(300L, OrigemPedido.ONLINE, FormaConsumo.ENTREGA, StatusPedido.EM_PREPARO);
        when(pedidoRepository.findByIdDetalhado(300L)).thenReturn(Optional.of(online));

        // Atendente não pode cancelar pedido online
        assertThatThrownBy(() -> pedidoService.cancelarInterno(
                300L, new CancelarPedidoRequest("Cliente desistiu"), principalAtendente1
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);

        // Balcão pode cancelar antes de CONCLUIDO e cancela o pagamento junto
        when(usuarioRepository.findById(10L)).thenReturn(Optional.of(balcao1));
        when(pedidoRepository.saveAndFlush(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponse cancelado = pedidoService.cancelarInterno(
                300L, new CancelarPedidoRequest("  Falta de insumo  "), principalBalcao1
        );
        assertThat(cancelado.status()).isEqualTo(StatusPedido.CANCELADO);
        assertThat(cancelado.motivoCancelamento()).isEqualTo("Falta de insumo");
        assertThat(cancelado.usuarioCancelamento().id()).isEqualTo(10L);
        assertThat(cancelado.pagamento().status()).isEqualTo(StatusPagamento.CANCELADO);

        // Pedido já concluído não pode ser cancelado
        Pedido concluido = criarPedidoBase(301L, OrigemPedido.ONLINE, FormaConsumo.RETIRADA, StatusPedido.CONCLUIDO);
        when(pedidoRepository.findByIdDetalhado(301L)).thenReturn(Optional.of(concluido));
        assertThatThrownBy(() -> pedidoService.cancelarInterno(
                301L, new CancelarPedidoRequest("Teste"), principalAdmin
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    @SuppressWarnings("unchecked")
    void listarDeveValidarIntervaloDeDatasEPreservarOrdenacaoDaPagina() {
        assertThatThrownBy(() -> pedidoService.listar(
                null, null, null, null, null,
                LocalDate.of(2026, 12, 10),
                LocalDate.of(2026, 12, 9),
                false,
                PageRequest.of(0, 20),
                principalAdmin
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);

        Pedido p50 = criarPedidoBase(50L, OrigemPedido.ONLINE, FormaConsumo.RETIRADA, StatusPedido.NOVO_PEDIDO);
        Pedido p40 = criarPedidoBase(40L, OrigemPedido.ONLINE, FormaConsumo.ENTREGA, StatusPedido.CONFIRMADO);

        Pageable pageable = PageRequest.of(0, 10);
        when(pedidoRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(p50, p40), pageable, 2));
        // Retorno propositalmente fora de ordem na busca em lote para provar preservação da ordenação da página
        when(pedidoRepository.findAllDetalhadosByIdIn(List.of(50L, 40L)))
                .thenReturn(List.of(p40, p50));

        Page<PedidoResponse> pagina = pedidoService.listar(
                null, null, null, null, null, null, null, false, pageable, principalAdmin
        );

        assertThat(pagina.getTotalElements()).isEqualTo(2);
        assertThat(pagina.getContent()).extracting(PedidoResponse::id).containsExactly(50L, 40L);
    }

    private Usuario criarUsuario(Long id, String nome, String login, PapelUsuario papel) {
        Usuario u = new Usuario(nome, login, "hash", papel);
        ReflectionTestUtils.setField(u, "id", id);
        return u;
    }

    private Pedido criarPedidoBase(Long id, OrigemPedido origem, FormaConsumo consumo, StatusPedido status) {
        Cliente cliente = new Cliente("Cliente Teste", "83988887777");
        ReflectionTestUtils.setField(cliente, "id", 1L);

        Pedido pedido = new Pedido();
        ReflectionTestUtils.setField(pedido, "id", id);
        pedido.setOrigem(origem);
        pedido.setFormaConsumo(consumo);
        pedido.setStatus(status);
        pedido.setCliente(cliente);
        pedido.setSubtotal(new BigDecimal("30.00"));
        pedido.setTotal(new BigDecimal("30.00"));

        Pagamento pagamento = new Pagamento(FormaPagamento.PIX, new BigDecimal("30.00"), null);
        ReflectionTestUtils.setField(pagamento, "id", id);
        pedido.definirPagamento(pagamento);
        return pedido;
    }
}
