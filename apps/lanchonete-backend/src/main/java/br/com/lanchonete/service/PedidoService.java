package br.com.lanchonete.service;

import br.com.lanchonete.config.UsuarioPrincipal;
import br.com.lanchonete.model.dto.AvancarStatusPedidoRequest;
import br.com.lanchonete.model.dto.CancelarPedidoClienteRequest;
import br.com.lanchonete.model.dto.CancelarPedidoRequest;
import br.com.lanchonete.model.dto.ConfiguracaoLojaResponse;
import br.com.lanchonete.model.dto.CriarPedidoRequest;
import br.com.lanchonete.model.dto.PedidoFiltro;
import br.com.lanchonete.model.dto.PedidoResponse;
import br.com.lanchonete.model.entity.Cliente;
import br.com.lanchonete.model.entity.Cupom;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.ItemPedido;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.Pagamento;
import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.Produto;
import br.com.lanchonete.model.entity.StatusPagamento;
import br.com.lanchonete.model.entity.StatusPedido;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.ClienteRepository;
import br.com.lanchonete.repository.PedidoRepository;
import br.com.lanchonete.repository.PedidoSpecifications;
import br.com.lanchonete.repository.ProdutoRepository;
import br.com.lanchonete.repository.UsuarioRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PedidoService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final int TAMANHO_MAXIMO_PAGINA = 100;
    private static final List<StatusPedido> STATUS_FILA_COZINHA = List.of(
            StatusPedido.CONFIRMADO,
            StatusPedido.EM_PREPARO
    );

    private final PedidoRepository pedidoRepository;
    private final ClienteRepository clienteRepository;
    private final ProdutoRepository produtoRepository;
    private final UsuarioRepository usuarioRepository;
    private final CupomService cupomService;
    private final ConfiguracaoLojaService configuracaoLojaService;
    private final EventoSseService eventoSseService;

    public PedidoService(
            PedidoRepository pedidoRepository,
            ClienteRepository clienteRepository,
            ProdutoRepository produtoRepository,
            UsuarioRepository usuarioRepository,
            CupomService cupomService,
            ConfiguracaoLojaService configuracaoLojaService,
            EventoSseService eventoSseService
    ) {
        this.pedidoRepository = pedidoRepository;
        this.clienteRepository = clienteRepository;
        this.produtoRepository = produtoRepository;
        this.usuarioRepository = usuarioRepository;
        this.cupomService = cupomService;
        this.configuracaoLojaService = configuracaoLojaService;
        this.eventoSseService = eventoSseService;
    }

    @Transactional
    public PedidoResponse criar(CriarPedidoRequest request, UsuarioPrincipal principal) {
        OrigemPedido origem = request.origem() != null ? request.origem() : OrigemPedido.ONLINE;
        ConfiguracaoLojaResponse configLoja = configuracaoLojaService.obter();

        Usuario atendente = validarOrigemEObterAtendente(origem, principal, configLoja);
        validarDadosCondicionaisDeConsumo(request);

        Cliente cliente = resolverCliente(request.cliente(), origem);

        Pedido pedido = new Pedido();
        pedido.setOrigem(origem);
        pedido.setFormaConsumo(request.formaConsumo());
        pedido.setCliente(cliente);
        pedido.setUsuarioAtendente(atendente);
        pedido.setStatus(origem == OrigemPedido.PRESENCIAL ? StatusPedido.CONFIRMADO : StatusPedido.NOVO_PEDIDO);

        preencherLocalOuEndereco(pedido, request, configLoja);

        BigDecimal subtotal = ZERO;
        for (CriarPedidoRequest.ItemPedidoInput itemInput : request.itens()) {
            Produto produto = produtoRepository.findByIdWithCategoria(itemInput.produtoId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Produto #" + itemInput.produtoId() + " não encontrado."
                    ));

            if (!produto.isDisponivel()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "O produto '" + produto.getNome() + "' não está disponível no momento."
                );
            }

            BigDecimal precoUnitario = produto.getPreco().setScale(2, RoundingMode.HALF_UP);
            BigDecimal totalItem = precoUnitario.multiply(BigDecimal.valueOf(itemInput.quantidade()));
            subtotal = subtotal.add(totalItem);

            pedido.adicionarItem(new ItemPedido(
                    produto,
                    itemInput.quantidade(),
                    precoUnitario,
                    limparOpcional(itemInput.observacao())
            ));
        }

        BigDecimal desconto = ZERO;
        Cupom cupomAplicado = null;
        String codigoCupom = limparOpcional(request.cupomCodigo());
        if (codigoCupom != null) {
            CupomService.ResultadoValidacaoCupom validacao = cupomService.validarECalcular(codigoCupom, subtotal);
            cupomAplicado = validacao.cupom();
            desconto = validacao.desconto();
        }

        BigDecimal total = subtotal.subtract(desconto).max(ZERO).add(pedido.getTaxaEntrega())
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal trocoPara = validarEResolverTroco(request, total);

        pedido.setSubtotal(subtotal);
        pedido.setDesconto(desconto);
        pedido.setTotal(total);
        pedido.setCupom(cupomAplicado);
        pedido.definirPagamento(new Pagamento(request.formaPagamento(), total, trocoPara));

        Pedido salvo = pedidoRepository.save(pedido);
        return publicarERetornar("CRIADO", salvo);
    }

    @Transactional(readOnly = true)
    public Page<PedidoResponse> listar(
            StatusPedido status,
            StatusPagamento statusPagamento,
            FormaConsumo formaConsumo,
            OrigemPedido origem,
            String clienteTelefone,
            LocalDate dataInicio,
            LocalDate dataFim,
            boolean apenasMeus,
            Pageable pageable,
            UsuarioPrincipal principal
    ) {
        if (dataInicio != null && dataFim != null && dataFim.isBefore(dataInicio)) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "A data final não pode ser anterior à data inicial."
            );
        }

        Long atendenteFiltro = (principal.papel() == PapelUsuario.ATENDENTE || apenasMeus)
                ? principal.id()
                : null;

        PedidoFiltro filtro = new PedidoFiltro(
                status,
                statusPagamento,
                formaConsumo,
                origem,
                clienteTelefone,
                dataInicio,
                dataFim,
                atendenteFiltro
        );

        Pageable pageableSeguro = limitarTamanhoPagina(pageable);
        Page<Pedido> paginaBase = pedidoRepository.findAll(PedidoSpecifications.comFiltro(filtro), pageableSeguro);
        if (paginaBase.isEmpty()) {
            return Page.empty(pageableSeguro);
        }

        List<Long> idsOrdenados = paginaBase.getContent().stream().map(Pedido::getId).toList();
        Map<Long, Pedido> detalhadosPorId = pedidoRepository.findAllDetalhadosByIdIn(idsOrdenados).stream()
                .collect(Collectors.toMap(Pedido::getId, Function.identity(), (primeiro, duplicado) -> primeiro));

        List<PedidoResponse> conteudo = idsOrdenados.stream()
                .map(detalhadosPorId::get)
                .filter(Objects::nonNull)
                .map(PedidoResponse::fromEntity)
                .toList();

        return new PageImpl<>(conteudo, pageableSeguro, paginaBase.getTotalElements());
    }

    @Transactional(readOnly = true)
    public List<PedidoResponse> listarFilaCozinha() {
        return pedidoRepository.findFilaCozinhaDetalhada(STATUS_FILA_COZINHA).stream()
                .sorted(Comparator.comparing(Pedido::getHoraChegadaCozinha).thenComparing(Pedido::getId))
                .map(PedidoResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public PedidoResponse buscarPorId(Long id, UsuarioPrincipal principal) {
        Pedido pedido = buscarDetalhadoOuFalhar(id);
        if (principal.papel() == PapelUsuario.ATENDENTE
                && (pedido.getUsuarioAtendente() == null
                || !pedido.getUsuarioAtendente().getId().equals(principal.id()))) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Você só pode visualizar pedidos presenciais registrados por você."
            );
        }
        return PedidoResponse.fromEntity(pedido);
    }

    @Transactional(readOnly = true)
    public PedidoResponse consultarStatusCliente(Long id, String telefone) {
        Pedido pedido = obterPedidoValidandoTelefoneCliente(id, telefone);
        return PedidoResponse.fromEntity(pedido);
    }

    @Transactional
    public PedidoResponse cancelarPeloCliente(Long id, CancelarPedidoClienteRequest request) {
        Pedido pedido = obterPedidoValidandoTelefoneCliente(id, request.telefone());

        if (pedido.getStatus() != StatusPedido.NOVO_PEDIDO
                && pedido.getStatus() != StatusPedido.AGUARDANDO_CONFIRMACAO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este pedido não pode mais ser cancelado pelo cliente pois já foi confirmado pela lanchonete."
            );
        }

        pedido.setStatus(StatusPedido.CANCELADO);
        pedido.setMotivoCancelamento("Cancelado pelo cliente antes da confirmação (UC11).");
        pedido.setDataCancelamento(Instant.now());
        if (pedido.getPagamento() != null) {
            pedido.getPagamento().setStatus(StatusPagamento.CANCELADO);
        }

        Pedido salvo = pedidoRepository.save(pedido);
        return publicarERetornar("CANCELADO", salvo);
    }

    @Transactional
    public PedidoResponse assumir(Long id, UsuarioPrincipal principal) {
        Pedido pedido = buscarDetalhadoOuFalhar(id);

        if (pedido.getStatus() != StatusPedido.NOVO_PEDIDO) {
            if (pedido.getStatus() == StatusPedido.AGUARDANDO_CONFIRMACAO && pedido.getUsuarioBalcao() != null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Este pedido já foi assumido por " + pedido.getUsuarioBalcao().getNome() + "."
                );
            }
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Apenas pedidos com status NOVO_PEDIDO podem ser assumidos pelo balcão."
            );
        }

        Usuario operador = obterUsuarioAtivo(principal);
        pedido.setStatus(StatusPedido.AGUARDANDO_CONFIRMACAO);
        pedido.setUsuarioBalcao(operador);

        return publicarERetornar("ASSUMIDO", pedidoRepository.saveAndFlush(pedido));
    }

    @Transactional
    public PedidoResponse confirmar(Long id, UsuarioPrincipal principal) {
        Pedido pedido = buscarDetalhadoOuFalhar(id);

        if (pedido.getStatus() == StatusPedido.NOVO_PEDIDO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Assuma o atendimento do pedido antes de confirmá-lo."
            );
        }

        if (pedido.getStatus() != StatusPedido.AGUARDANDO_CONFIRMACAO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Apenas pedidos aguardando confirmação podem ser confirmados."
            );
        }

        Usuario operador = obterUsuarioAtivo(principal);
        if (pedido.getUsuarioBalcao() != null
                && !pedido.getUsuarioBalcao().getId().equals(operador.getId())
                && operador.getPapel() != PapelUsuario.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este pedido está sendo atendido por " + pedido.getUsuarioBalcao().getNome() + "."
            );
        }

        if (pedido.getUsuarioBalcao() == null) {
            pedido.setUsuarioBalcao(operador);
        }
        pedido.setStatus(StatusPedido.CONFIRMADO);
        if (pedido.getHoraChegadaCozinha() == null) {
            pedido.setHoraChegadaCozinha(Instant.now());
        }

        return publicarERetornar("CONFIRMADO", pedidoRepository.saveAndFlush(pedido));
    }

    @Transactional
    public PedidoResponse encaminharCozinha(Long id, UsuarioPrincipal principal) {
        Pedido pedido = buscarDetalhadoOuFalhar(id);

        if (principal.papel() == PapelUsuario.ATENDENTE
                && (pedido.getUsuarioAtendente() == null
                || !pedido.getUsuarioAtendente().getId().equals(principal.id()))) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Você só pode encaminhar pedidos presenciais registrados por você."
            );
        }

        if (pedido.getStatus() != StatusPedido.CONFIRMADO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Apenas pedidos confirmados podem ser encaminhados para a cozinha."
            );
        }

        if (pedido.getHoraChegadaCozinha() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este pedido já foi encaminhado para a cozinha."
            );
        }

        pedido.setHoraChegadaCozinha(Instant.now());
        return publicarERetornar("ENCAMINHADO_COZINHA", pedidoRepository.saveAndFlush(pedido));
    }

    @Transactional
    public PedidoResponse iniciarPreparo(Long id) {
        Pedido pedido = buscarDetalhadoOuFalhar(id);

        if (pedido.getStatus() != StatusPedido.CONFIRMADO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Apenas pedidos confirmados podem iniciar o preparo na cozinha."
            );
        }

        if (pedido.getHoraChegadaCozinha() == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este pedido ainda não foi encaminhado para a fila da cozinha."
            );
        }

        pedido.setStatus(StatusPedido.EM_PREPARO);
        return publicarERetornar("EM_PREPARO", pedidoRepository.saveAndFlush(pedido));
    }

    @Transactional
    public PedidoResponse concluir(Long id) {
        Pedido pedido = buscarDetalhadoOuFalhar(id);

        if (pedido.getStatus() != StatusPedido.EM_PREPARO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Apenas pedidos em preparo podem ser concluídos pela cozinha."
            );
        }

        pedido.setStatus(StatusPedido.CONCLUIDO);
        return publicarERetornar("CONCLUIDO", pedidoRepository.saveAndFlush(pedido));
    }

    @Transactional
    public PedidoResponse avancarStatus(Long id, AvancarStatusPedidoRequest request) {
        Pedido pedido = buscarDetalhadoOuFalhar(id);
        StatusPedido esperado = proximoStatusPosConclusao(pedido.getFormaConsumo(), pedido.getStatus());

        if (esperado == null || request.status() != esperado) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Transição inválida de " + pedido.getStatus() + " para " + request.status()
                            + " na modalidade " + pedido.getFormaConsumo() + "."
            );
        }

        pedido.setStatus(esperado);
        return publicarERetornar("STATUS_AVANCADO", pedidoRepository.saveAndFlush(pedido));
    }

    @Transactional
    public PedidoResponse cancelarInterno(Long id, CancelarPedidoRequest request, UsuarioPrincipal principal) {
        Pedido pedido = buscarDetalhadoOuFalhar(id);

        if (principal.papel() == PapelUsuario.ATENDENTE) {
            boolean proprioPresencial = pedido.getOrigem() == OrigemPedido.PRESENCIAL
                    && pedido.getUsuarioAtendente() != null
                    && pedido.getUsuarioAtendente().getId().equals(principal.id());
            if (!proprioPresencial) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Atendentes só podem cancelar pedidos presenciais registrados por si mesmos."
                );
            }
        }

        if (!podeSerCanceladoInternamente(pedido.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Não é possível cancelar um pedido com status " + pedido.getStatus() + "."
            );
        }

        Usuario operador = obterUsuarioAtivo(principal);
        pedido.setStatus(StatusPedido.CANCELADO);
        pedido.setMotivoCancelamento(request.motivo().trim());
        pedido.setDataCancelamento(Instant.now());
        pedido.setUsuarioCancelamento(operador);
        if (pedido.getPagamento() != null) {
            pedido.getPagamento().setStatus(StatusPagamento.CANCELADO);
        }

        return publicarERetornar("CANCELADO", pedidoRepository.saveAndFlush(pedido));
    }

    private PedidoResponse publicarERetornar(String acao, Pedido salvo) {
        PedidoResponse resposta = PedidoResponse.fromEntity(salvo);
        eventoSseService.notificarPedidoAtualizado(acao, resposta);
        return resposta;
    }

    private Usuario validarOrigemEObterAtendente(
            OrigemPedido origem,
            UsuarioPrincipal principal,
            ConfiguracaoLojaResponse configLoja
    ) {
        if (origem == OrigemPedido.ONLINE) {
            if (!configLoja.lojaAberta()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A loja está fechada para novos pedidos online no momento."
                );
            }
            return null;
        }

        if (principal == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Pedidos presenciais exigem autenticação de Atendente."
            );
        }

        if (principal.papel() != PapelUsuario.ATENDENTE && principal.papel() != PapelUsuario.ADMIN) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Apenas Atendentes ou Administradores podem registrar pedidos presenciais."
            );
        }

        return usuarioRepository.findById(principal.id())
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Usuário autenticado não encontrado ou inativo."
                ));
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

    private StatusPedido proximoStatusPosConclusao(FormaConsumo formaConsumo, StatusPedido statusAtual) {
        return switch (formaConsumo) {
            case ENTREGA -> switch (statusAtual) {
                case CONCLUIDO -> StatusPedido.SAIU_PARA_ENTREGA;
                case SAIU_PARA_ENTREGA -> StatusPedido.ENTREGUE;
                default -> null;
            };
            case RETIRADA -> switch (statusAtual) {
                case CONCLUIDO -> StatusPedido.AGUARDANDO_RETIRADA;
                case AGUARDANDO_RETIRADA -> StatusPedido.RETIRADO;
                default -> null;
            };
            case LOCAL -> statusAtual == StatusPedido.CONCLUIDO ? StatusPedido.SERVIDO : null;
        };
    }

    private boolean podeSerCanceladoInternamente(StatusPedido statusAtual) {
        return statusAtual == StatusPedido.NOVO_PEDIDO
                || statusAtual == StatusPedido.AGUARDANDO_CONFIRMACAO
                || statusAtual == StatusPedido.CONFIRMADO
                || statusAtual == StatusPedido.EM_PREPARO;
    }

    private void validarDadosCondicionaisDeConsumo(CriarPedidoRequest request) {
        if (request.formaConsumo() == FormaConsumo.LOCAL) {
            if (request.mesaNumero() == null || request.mesaNumero() < 1) {
                throw new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_CONTENT,
                        "Informe o número da mesa para consumo no local."
                );
            }
            return;
        }

        if (request.formaConsumo() == FormaConsumo.ENTREGA) {
            CriarPedidoRequest.EnderecoInput end = request.endereco();
            if (end == null
                    || limparOpcional(end.rua()) == null
                    || limparOpcional(end.numero()) == null
                    || limparOpcional(end.bairro()) == null) {
                throw new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_CONTENT,
                        "Rua, número e bairro são obrigatórios para pedidos de entrega."
                );
            }
        }
    }

    private void preencherLocalOuEndereco(
            Pedido pedido,
            CriarPedidoRequest request,
            ConfiguracaoLojaResponse configLoja
    ) {
        if (request.formaConsumo() == FormaConsumo.LOCAL) {
            pedido.setMesaNumero(request.mesaNumero());
            pedido.setTaxaEntrega(ZERO);
            return;
        }

        if (request.formaConsumo() == FormaConsumo.ENTREGA && request.endereco() != null) {
            pedido.setEnderecoRua(limparOpcional(request.endereco().rua()));
            pedido.setEnderecoNumero(limparOpcional(request.endereco().numero()));
            pedido.setEnderecoBairro(limparOpcional(request.endereco().bairro()));
            pedido.setEnderecoComplemento(limparOpcional(request.endereco().complemento()));
            pedido.setPontoReferencia(limparOpcional(request.endereco().pontoReferencia()));
            pedido.setTaxaEntrega(configLoja.taxaEntregaPadrao().setScale(2, RoundingMode.HALF_UP));
            return;
        }

        pedido.setTaxaEntrega(ZERO);
    }

    private BigDecimal validarEResolverTroco(CriarPedidoRequest request, BigDecimal total) {
        if (request.trocoPara() == null) {
            return null;
        }

        if (request.formaConsumo() != FormaConsumo.ENTREGA
                || request.formaPagamento() != FormaPagamento.DINHEIRO) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "Troco só pode ser solicitado para pedidos de entrega pagos em dinheiro."
            );
        }

        BigDecimal troco = request.trocoPara().setScale(2, RoundingMode.HALF_UP);
        if (troco.compareTo(total) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "O valor informado para troco não pode ser menor que o total do pedido."
            );
        }
        return troco;
    }

    private Cliente resolverCliente(CriarPedidoRequest.ClienteInput input, OrigemPedido origem) {
        String nomeLimpo = input.nome().trim();
        String digitos = TelefoneUtils.extrairSomenteDigitos(input.telefone());

        // No balcão presencial o telefone é opcional: gera identificador único sem sobrescrever outros clientes
        if (origem == OrigemPedido.PRESENCIAL && (digitos.isEmpty() || digitos.matches("^0+$"))) {
            String chavePresencial = "PRES-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
            return clienteRepository.save(new Cliente(nomeLimpo, chavePresencial));
        }

        String telefoneNormalizado = TelefoneUtils.normalizarObrigatorio(input.telefone());
        return clienteRepository.findByTelefone(telefoneNormalizado)
                .map(existente -> {
                    existente.setNome(nomeLimpo);
                    return clienteRepository.save(existente);
                })
                .orElseGet(() -> clienteRepository.save(new Cliente(nomeLimpo, telefoneNormalizado)));
    }

    private Pedido obterPedidoValidandoTelefoneCliente(Long id, String telefoneInformado) {
        String telefoneNormalizado = TelefoneUtils.normalizarObrigatorio(telefoneInformado);
        Pedido pedido = pedidoRepository.findByIdDetalhado(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Pedido não encontrado para os dados informados."
                ));

        if (!telefoneNormalizado.equals(pedido.getCliente().getTelefone())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Pedido não encontrado para os dados informados."
            );
        }
        return pedido;
    }

    private String limparOpcional(String valor) {
        if (valor == null) return null;
        String limpo = valor.trim();
        return limpo.isEmpty() ? null : limpo;
    }

    private Pedido buscarDetalhadoOuFalhar(Long id) {
        return pedidoRepository.findByIdDetalhado(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Pedido #" + id + " não encontrado."
                ));
    }

    private Pageable limitarTamanhoPagina(Pageable pageable) {
        if (pageable == null || pageable.isUnpaged()) {
            return PageRequest.of(0, 20);
        }
        if (pageable.getPageSize() > TAMANHO_MAXIMO_PAGINA) {
            return PageRequest.of(pageable.getPageNumber(), TAMANHO_MAXIMO_PAGINA, pageable.getSort());
        }
        return pageable;
    }
}
