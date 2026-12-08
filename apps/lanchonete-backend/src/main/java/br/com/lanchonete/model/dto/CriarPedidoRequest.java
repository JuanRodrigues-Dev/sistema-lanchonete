package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.OrigemPedido;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record CriarPedidoRequest(
        OrigemPedido origem,

        @NotNull(message = "A forma de consumo é obrigatória.")
        FormaConsumo formaConsumo,

        @NotNull(message = "Os dados do cliente são obrigatórios.")
        @Valid
        ClienteInput cliente,

        @NotEmpty(message = "O pedido deve conter pelo menos um item.")
        @Valid
        List<ItemPedidoInput> itens,

        @Size(max = 30, message = "O código do cupom deve ter no máximo 30 caracteres.")
        String cupomCodigo,

        @NotNull(message = "A forma de pagamento é obrigatória.")
        FormaPagamento formaPagamento,

        @DecimalMin(value = "0.01", message = "O valor para troco deve ser maior que zero.")
        @Digits(integer = 8, fraction = 2, message = "O valor para troco deve ter no máximo 2 casas decimais.")
        BigDecimal trocoPara,

        @Min(value = 1, message = "O número da mesa deve ser maior que zero.")
        Integer mesaNumero,

        @Valid
        EnderecoInput endereco
) {
    public record ClienteInput(
            @NotBlank(message = "O nome do cliente é obrigatório.")
            @Size(max = 120, message = "O nome do cliente deve ter no máximo 120 caracteres.")
            String nome,

            @Size(max = 25, message = "O telefone informado é muito longo.")
            String telefone
    ) {
    }

    public record ItemPedidoInput(
            @NotNull(message = "O produto do item é obrigatório.")
            Long produtoId,

            @NotNull(message = "A quantidade do item é obrigatória.")
            @Min(value = 1, message = "A quantidade deve ser de pelo menos 1 unidade.")
            Integer quantidade,

            @Size(max = 255, message = "A observação do item deve ter no máximo 255 caracteres.")
            String observacao
    ) {
    }

    public record EnderecoInput(
            @Size(max = 120, message = "A rua deve ter no máximo 120 caracteres.")
            String rua,

            @Size(max = 10, message = "O número deve ter no máximo 10 caracteres.")
            String numero,

            @Size(max = 80, message = "O bairro deve ter no máximo 80 caracteres.")
            String bairro,

            @Size(max = 120, message = "O complemento deve ter no máximo 120 caracteres.")
            String complemento,

            @Size(max = 150, message = "O ponto de referência deve ter no máximo 150 caracteres.")
            String pontoReferencia
    ) {
    }
}
