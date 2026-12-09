package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.ConfiguracaoLoja;
import java.math.BigDecimal;
import java.time.Instant;

public record ConfiguracaoLojaResponse(
        boolean lojaAberta,
        BigDecimal taxaEntregaPadrao,
        Integer tempoEstimadoMinutos,
        String whatsappLoja,
        Instant atualizadoEm
) {
    public static ConfiguracaoLojaResponse fromEntity(ConfiguracaoLoja entity) {
        return new ConfiguracaoLojaResponse(
                entity.isLojaAberta(),
                entity.getTaxaEntregaPadrao(),
                entity.getTempoEstimadoMinutos(),
                entity.getWhatsappLoja(),
                entity.getAtualizadoEm()
        );
    }
}
