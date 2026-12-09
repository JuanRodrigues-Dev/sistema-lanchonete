package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.Cupom;
import br.com.lanchonete.model.entity.StatusCupom;
import br.com.lanchonete.model.entity.TipoDesconto;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CupomResponse(
        Long id,
        String codigo,
        TipoDesconto tipoDesconto,
        BigDecimal valorDesconto,
        LocalDate dataInicio,
        LocalDate dataValidade,
        BigDecimal valorMinimoPedido,
        StatusCupom status
) {
    public static CupomResponse fromEntity(Cupom cupom) {
        return new CupomResponse(
                cupom.getId(),
                cupom.getCodigo(),
                cupom.getTipoDesconto(),
                cupom.getValorDesconto(),
                cupom.getDataInicio(),
                cupom.getDataValidade(),
                cupom.getValorMinimoPedido(),
                cupom.getStatus()
        );
    }
}
