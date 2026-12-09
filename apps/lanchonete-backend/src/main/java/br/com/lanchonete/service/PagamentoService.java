package br.com.lanchonete.service;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AtualizarStatusPagamentoRequest;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.model.entity.Pagamento;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.PagamentoRepository;
import br.com.lanchonete.repository.PedidoRepository;
import br.com.lanchonete.repository.UsuarioRepository;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PagamentoService {

    private final PedidoRepository pedidoRepository;
    private final PagamentoRepository pagamentoRepository;
    private final UsuarioRepository usuarioRepository;
    private final EventoSseService eventoSseService;

    public PagamentoService(
            PedidoRepository pedidoRepository,
            PagamentoRepository pagamentoRepository,
            UsuarioRepository usuarioRepository,
            EventoSseService eventoSseService
    ) {
        this.pedidoRepository = pedidoRepository;
        this.pagamentoRepository = pagamentoRepository;
        this.usuarioRepository = usuarioRepository;
        this.eventoSseService = eventoSseService;
    }

    @Transactional
    public PedidoResponse registrarPagamento(Long pedidoId, UsuarioPrincipal principal) {
        Pedido pedido = buscarPedidoComPagamento(pedidoId);
        Pagamento pagamento = pedido.getPagamento();

        validarPedidoNaoCancelado(pedido, pagamento, "Não é possível registrar pagamento para um pedido cancelado.");
        if (pagamento.getStatus() == StatusPagamento.PAGO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "O pagamento deste pedido já está registrado como PAGO."
            );
        }

        Usuario operador = obterUsuarioAtivo(principal);
        pagamento.setStatus(StatusPagamento.PAGO);
        pagamento.setDataConfirmacao(Instant.now());
        pagamento.setUsuarioResponsavel(operador);
        pagamentoRepository.saveAndFlush(pagamento);

        return publicarERetornar(pedido);
    }

    @Transactional
    public PedidoResponse marcarFiado(Long pedidoId, UsuarioPrincipal principal) {
        Pedido pedido = buscarPedidoComPagamento(pedidoId);
        Pagamento pagamento = pedido.getPagamento();

        validarPedidoNaoCancelado(pedido, pagamento, "Não é possível registrar fiado para um pedido cancelado.");
        if (pagamento.getStatus() == StatusPagamento.PAGO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Não é possível marcar como fiado um pagamento já quitado."
            );
        }
        if (pagamento.getStatus() == StatusPagamento.FIADO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este pagamento já está registrado como FIADO."
            );
        }

        Usuario operador = obterUsuarioAtivo(principal);
        pagamento.setStatus(StatusPagamento.FIADO);
        pagamento.setDataConfirmacao(null);
        pagamento.setUsuarioResponsavel(operador);
        pagamentoRepository.saveAndFlush(pagamento);

        return publicarERetornar(pedido);
    }

    @Transactional
    public PedidoResponse atualizarStatus(
            Long pedidoId,
            AtualizarStatusPagamentoRequest request,
            UsuarioPrincipal principal
    ) {
        Pedido pedido = buscarPedidoComPagamento(pedidoId);
        Pagamento pagamento = pedido.getPagamento();

        validarPedidoNaoCancelado(pedido, pagamento, "Não é possível alterar o pagamento de um pedido cancelado.");
        if (request.status() == StatusPagamento.CANCELADO) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "O pagamento só pode ser cancelado por meio do cancelamento do pedido."
            );
        }

        Usuario operador = obterUsuarioAtivo(principal);
        pagamento.setStatus(request.status());
        pagamento.setUsuarioResponsavel(operador);
        pagamento.setDataConfirmacao(request.status() == StatusPagamento.PAGO ? Instant.now() : null);
        pagamentoRepository.saveAndFlush(pagamento);

        return publicarERetornar(pedido);
    }

    private PedidoResponse publicarERetornar(Pedido pedido) {
        PedidoResponse resposta = PedidoResponse.fromEntity(pedido);
        eventoSseService.notificarPedidoAtualizado("PAGAMENTO_ATUALIZADO", resposta);
        return resposta;
    }

    private Pedido buscarPedidoComPagamento(Long pedidoId) {
        Pedido pedido = pedidoRepository.findByIdDetalhado(pedidoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Pedido #" + pedidoId + " não encontrado."
                ));
        if (pedido.getPagamento() == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Pagamento não encontrado para o pedido #" + pedidoId + "."
            );
        }
        return pedido;
    }

    private void validarPedidoNaoCancelado(Pedido pedido, Pagamento pagamento, String mensagem) {
        if (pedido.getStatus() == StatusPedido.CANCELADO || pagamento.getStatus() == StatusPagamento.CANCELADO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, mensagem);
        }
    }

    private Usuario obterUsuarioAtivo(UsuarioPrincipal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Autenticação obrigatória.");
        }
        return usuarioRepository.findById(principal.id())
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Usuário autenticado não encontrado ou inativo."
                ));
    }
}
