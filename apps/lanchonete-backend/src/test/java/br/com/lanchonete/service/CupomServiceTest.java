package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.CupomRequest;
import br.com.lanchonete.model.dto.ValidarCupomRequest;
import br.com.lanchonete.model.dto.ValidarCupomResponse;
import br.com.lanchonete.model.entity.Cupom;
import br.com.lanchonete.model.entity.StatusCupom;
import br.com.lanchonete.model.entity.TipoDesconto;
import br.com.lanchonete.repository.CupomRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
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
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CupomServiceTest {

    @Mock
    private CupomRepository cupomRepository;

    private CupomService cupomService;
    private final LocalDate dataFixa = LocalDate.of(2026, 12, 8);

    @BeforeEach
    void setUp() {
        Clock clockFixo = Clock.fixed(Instant.parse("2026-12-08T15:00:00Z"), ZoneOffset.UTC);
        cupomService = new CupomService(cupomRepository, clockFixo);
    }

    @Test
    void criarDeveRejeitarPercentualMaiorQue100() {
        CupomRequest req = new CupomRequest(
                "PROMO150",
                TipoDesconto.PERCENTUAL,
                new BigDecimal("150.00"),
                dataFixa,
                dataFixa.plusDays(5),
                BigDecimal.ZERO
        );

        assertThatThrownBy(() -> cupomService.criar(req))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }

    @Test
    void criarDeveRejeitarValidadeAnteriorAoInicio() {
        CupomRequest req = new CupomRequest(
                "DATASERRADAS",
                TipoDesconto.FIXO,
                new BigDecimal("10.00"),
                dataFixa,
                dataFixa.minusDays(1),
                BigDecimal.ZERO
        );

        assertThatThrownBy(() -> cupomService.criar(req))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }

    @Test
    void validarDeveCalcularDescontoPercentualNoUltimoDiaDeValidade() {
        Cupom cupom = new Cupom(
                "DEMO10",
                TipoDesconto.PERCENTUAL,
                new BigDecimal("10.00"),
                dataFixa.minusDays(10),
                dataFixa,
                new BigDecimal("20.00")
        );
        when(cupomRepository.findByCodigoIgnoreCase("DEMO10")).thenReturn(Optional.of(cupom));

        ValidarCupomResponse res = cupomService.validarPublico(
                new ValidarCupomRequest(" demo10 ", new BigDecimal("55.00"))
        );

        assertThat(res.codigo()).isEqualTo("DEMO10");
        assertThat(res.desconto()).isEqualByComparingTo("5.50");
    }

    @Test
    void validarDeveLimitarDescontoFixoAoSubtotalParaNaoFicarNegativo() {
        Cupom cupom = new Cupom(
                "VALE50",
                TipoDesconto.FIXO,
                new BigDecimal("50.00"),
                dataFixa.minusDays(1),
                dataFixa.plusDays(1),
                BigDecimal.ZERO
        );
        when(cupomRepository.findByCodigoIgnoreCase("VALE50")).thenReturn(Optional.of(cupom));

        ValidarCupomResponse res = cupomService.validarPublico(
                new ValidarCupomRequest("VALE50", new BigDecimal("32.90"))
        );

        assertThat(res.desconto()).isEqualByComparingTo("32.90");
    }

    @Test
    void validarDeveRejeitarSubtotalAbaixoDoMinimo() {
        Cupom cupom = new Cupom(
                "MIN40",
                TipoDesconto.FIXO,
                new BigDecimal("10.00"),
                dataFixa.minusDays(1),
                dataFixa.plusDays(1),
                new BigDecimal("40.00")
        );
        when(cupomRepository.findByCodigoIgnoreCase("MIN40")).thenReturn(Optional.of(cupom));

        assertThatThrownBy(() -> cupomService.validarPublico(
                new ValidarCupomRequest("MIN40", new BigDecimal("39.99"))
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void validarDeveRejeitarCupomInativoOuForaDaValidade() {
        Cupom inativo = new Cupom(
                "OFF",
                TipoDesconto.PERCENTUAL,
                new BigDecimal("10.00"),
                dataFixa.minusDays(1),
                dataFixa.plusDays(1),
                BigDecimal.ZERO
        );
        inativo.setStatus(StatusCupom.INATIVO);
        when(cupomRepository.findByCodigoIgnoreCase("OFF")).thenReturn(Optional.of(inativo));

        assertThatThrownBy(() -> cupomService.validarPublico(
                new ValidarCupomRequest("OFF", new BigDecimal("50.00"))
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);

        Cupom expirado = new Cupom(
                "VELHO",
                TipoDesconto.PERCENTUAL,
                new BigDecimal("10.00"),
                dataFixa.minusDays(10),
                dataFixa.minusDays(1),
                BigDecimal.ZERO
        );
        when(cupomRepository.findByCodigoIgnoreCase("VELHO")).thenReturn(Optional.of(expirado));

        assertThatThrownBy(() -> cupomService.validarPublico(
                new ValidarCupomRequest("VELHO", new BigDecimal("50.00"))
        ))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }
}
