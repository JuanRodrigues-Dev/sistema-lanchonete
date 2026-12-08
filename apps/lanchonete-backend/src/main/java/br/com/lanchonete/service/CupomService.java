package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.CupomRequest;
import br.com.lanchonete.model.dto.CupomResponse;
import br.com.lanchonete.model.dto.CupomStatusRequest;
import br.com.lanchonete.model.dto.ValidarCupomRequest;
import br.com.lanchonete.model.dto.ValidarCupomResponse;
import br.com.lanchonete.model.entity.Cupom;
import br.com.lanchonete.model.entity.StatusCupom;
import br.com.lanchonete.model.entity.TipoDesconto;
import br.com.lanchonete.repository.CupomRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CupomService {

    private static final BigDecimal CEM = new BigDecimal("100");

    private final CupomRepository cupomRepository;
    private final Clock clock;

    @Autowired
    public CupomService(CupomRepository cupomRepository) {
        this(cupomRepository, Clock.systemDefaultZone());
    }

    CupomService(CupomRepository cupomRepository, Clock clock) {
        this.cupomRepository = cupomRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CupomResponse> listar() {
        return cupomRepository.findAllByOrderByIdDesc()
                .stream()
                .map(CupomResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public CupomResponse buscarPorId(Long id) {
        return CupomResponse.fromEntity(obterOu404(id));
    }

    @Transactional
    public CupomResponse criar(CupomRequest request) {
        validarRegrasDeCadastro(request);
        String codigoNormalizado = normalizarCodigo(request.codigo());

        if (cupomRepository.existsByCodigoIgnoreCase(codigoNormalizado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um cupom cadastrado com este código.");
        }

        BigDecimal minimo = request.valorMinimoPedido() != null
                ? request.valorMinimoPedido().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        Cupom novo = new Cupom(
                codigoNormalizado,
                request.tipoDesconto(),
                request.valorDesconto().setScale(2, RoundingMode.HALF_UP),
                request.dataInicio(),
                request.dataValidade(),
                minimo
        );

        Cupom salvo = cupomRepository.save(novo);
        return CupomResponse.fromEntity(salvo);
    }

    @Transactional
    public CupomResponse atualizar(Long id, CupomRequest request) {
        validarRegrasDeCadastro(request);
        Cupom cupom = obterOu404(id);
        String codigoNormalizado = normalizarCodigo(request.codigo());

        if (cupomRepository.existsByCodigoIgnoreCaseAndIdNot(codigoNormalizado, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe outro cupom cadastrado com este código.");
        }

        BigDecimal minimo = request.valorMinimoPedido() != null
                ? request.valorMinimoPedido().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        cupom.setCodigo(codigoNormalizado);
        cupom.setTipoDesconto(request.tipoDesconto());
        cupom.setValorDesconto(request.valorDesconto().setScale(2, RoundingMode.HALF_UP));
        cupom.setDataInicio(request.dataInicio());
        cupom.setDataValidade(request.dataValidade());
        cupom.setValorMinimoPedido(minimo);

        Cupom salvo = cupomRepository.save(cupom);
        return CupomResponse.fromEntity(salvo);
    }

    @Transactional
    public CupomResponse alterarStatus(Long id, CupomStatusRequest request) {
        Cupom cupom = obterOu404(id);
        cupom.setStatus(request.status());
        Cupom salvo = cupomRepository.save(cupom);
        return CupomResponse.fromEntity(salvo);
    }

    @Transactional(readOnly = true)
    public ValidarCupomResponse validarPublico(ValidarCupomRequest request) {
        ResultadoValidacaoCupom resultado = validarECalcular(request.codigo(), request.subtotal());
        return new ValidarCupomResponse(
                resultado.cupom().getCodigo(),
                resultado.desconto(),
                CupomResponse.fromEntity(resultado.cupom())
        );
    }

    @Transactional(readOnly = true)
    public ResultadoValidacaoCupom validarECalcular(String codigo, BigDecimal subtotal) {
        String codigoNormalizado = normalizarCodigo(codigo);
        Cupom cupom = cupomRepository.findByCodigoIgnoreCase(codigoNormalizado)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cupom não encontrado."));

        if (cupom.getStatus() != StatusCupom.ATIVO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Este cupom não está mais ativo.");
        }

        LocalDate hoje = LocalDate.now(clock);
        if (hoje.isBefore(cupom.getDataInicio()) || hoje.isAfter(cupom.getDataValidade())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Este cupom está fora do período de validade.");
        }

        if (subtotal.compareTo(cupom.getValorMinimoPedido()) < 0) {
            String minimoFormatado = String.format(Locale.forLanguageTag("pt-BR"), "%.2f", cupom.getValorMinimoPedido());
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "O pedido precisa ser de pelo menos R$ " + minimoFormatado + " para usar este cupom."
            );
        }

        BigDecimal descontoBruto = cupom.getTipoDesconto() == TipoDesconto.PERCENTUAL
                ? subtotal.multiply(cupom.getValorDesconto()).divide(CEM, 2, RoundingMode.HALF_UP)
                : cupom.getValorDesconto().setScale(2, RoundingMode.HALF_UP);

        BigDecimal descontoLimitado = descontoBruto.min(subtotal).setScale(2, RoundingMode.HALF_UP);
        return new ResultadoValidacaoCupom(cupom, descontoLimitado);
    }

    private void validarRegrasDeCadastro(CupomRequest request) {
        if (request.tipoDesconto() == TipoDesconto.PERCENTUAL
                && request.valorDesconto().compareTo(CEM) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "Desconto percentual não pode ser superior a 100%."
            );
        }

        if (request.dataValidade().isBefore(request.dataInicio())) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "A data de validade não pode ser anterior à data de início."
            );
        }
    }

    private Cupom obterOu404(Long id) {
        return cupomRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cupom não encontrado."));
    }

    private String normalizarCodigo(String codigo) {
        return codigo.trim().toUpperCase(Locale.ROOT);
    }

    public record ResultadoValidacaoCupom(Cupom cupom, BigDecimal desconto) {
    }
}
