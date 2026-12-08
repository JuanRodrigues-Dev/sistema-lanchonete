package br.com.lanchonete.model.dto;

import java.math.BigDecimal;

public record ValidarCupomResponse(
        String codigo,
        BigDecimal desconto,
        CupomResponse cupom
) {
}
