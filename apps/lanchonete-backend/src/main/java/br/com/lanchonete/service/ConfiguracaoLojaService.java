package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.ConfiguracaoLojaRequest;
import br.com.lanchonete.model.dto.ConfiguracaoLojaResponse;
import br.com.lanchonete.model.entity.ConfiguracaoLoja;
import br.com.lanchonete.repository.ConfiguracaoLojaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ConfiguracaoLojaService {

    private final ConfiguracaoLojaRepository configuracaoLojaRepository;

    public ConfiguracaoLojaService(ConfiguracaoLojaRepository configuracaoLojaRepository) {
        this.configuracaoLojaRepository = configuracaoLojaRepository;
    }

    @Transactional(readOnly = true)
    public ConfiguracaoLojaResponse obter() {
        ConfiguracaoLoja config = configuracaoLojaRepository.findById(ConfiguracaoLoja.SINGLETON_ID)
                .orElseGet(ConfiguracaoLoja::new);
        return ConfiguracaoLojaResponse.fromEntity(config);
    }

    @Transactional
    public ConfiguracaoLojaResponse atualizar(ConfiguracaoLojaRequest request) {
        ConfiguracaoLoja config = configuracaoLojaRepository.findById(ConfiguracaoLoja.SINGLETON_ID)
                .orElseGet(ConfiguracaoLoja::new);

        config.setLojaAberta(request.lojaAberta());
        config.setTaxaEntregaPadrao(request.taxaEntregaPadrao());
        config.setTempoEstimadoMinutos(request.tempoEstimadoMinutos());
        config.setWhatsappLoja(normalizarTelefoneOpcional(request.whatsappLoja()));

        ConfiguracaoLoja salva = configuracaoLojaRepository.save(config);
        return ConfiguracaoLojaResponse.fromEntity(salva);
    }

    private String normalizarTelefoneOpcional(String telefone) {
        if (telefone == null || telefone.isBlank()) {
            return null;
        }
        String digitos = telefone.replaceAll("\\D", "");
        if (digitos.isEmpty()) {
            return null;
        }
        if (digitos.length() < 10 || digitos.length() > 15) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "O WhatsApp da loja deve conter entre 10 e 15 dígitos."
            );
        }
        return digitos;
    }
}
