package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.ConfiguracaoLojaRequest;
import br.com.lanchonete.model.dto.ConfiguracaoLojaResponse;
import br.com.lanchonete.model.entity.ConfiguracaoLoja;
import br.com.lanchonete.repository.ConfiguracaoLojaRepository;
import java.math.BigDecimal;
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
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ConfiguracaoLojaServiceTest {

    @Mock
    private ConfiguracaoLojaRepository repository;

    private ConfiguracaoLojaService service;

    @BeforeEach
    void setUp() {
        service = new ConfiguracaoLojaService(repository);
    }

    @Test
    void obterDeveRetornarDefaultsQuandoSingletonAindaNaoExistir() {
        when(repository.findById(1L)).thenReturn(Optional.empty());

        ConfiguracaoLojaResponse res = service.obter();

        assertThat(res.lojaAberta()).isTrue();
        assertThat(res.taxaEntregaPadrao()).isEqualByComparingTo("5.00");
        assertThat(res.tempoEstimadoMinutos()).isEqualTo(40);
    }

    @Test
    void atualizarDeveNormalizarWhatsappSomenteDigitos() {
        when(repository.findById(1L)).thenReturn(Optional.of(new ConfiguracaoLoja()));
        when(repository.save(any(ConfiguracaoLoja.class))).thenAnswer(inv -> inv.getArgument(0));

        ConfiguracaoLojaResponse res = service.atualizar(new ConfiguracaoLojaRequest(
                false,
                new BigDecimal("7.50"),
                50,
                "(83) 99888-7766"
        ));

        assertThat(res.lojaAberta()).isFalse();
        assertThat(res.taxaEntregaPadrao()).isEqualByComparingTo("7.50");
        assertThat(res.tempoEstimadoMinutos()).isEqualTo(50);
        assertThat(res.whatsappLoja()).isEqualTo("83998887766");
    }

    @Test
    void atualizarDeveRejeitarWhatsappCurtoCom400() {
        when(repository.findById(1L)).thenReturn(Optional.of(new ConfiguracaoLoja()));

        assertThatThrownBy(() -> service.atualizar(new ConfiguracaoLojaRequest(
                true,
                new BigDecimal("5.00"),
                35,
                "12345"
        )))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }
}
