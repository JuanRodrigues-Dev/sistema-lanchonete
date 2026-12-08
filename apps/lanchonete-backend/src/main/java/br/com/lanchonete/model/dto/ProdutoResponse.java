package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.Produto;
import java.math.BigDecimal;

public record ProdutoResponse(
        Long id,
        String nome,
        String descricao,
        String fotoUrl,
        BigDecimal preco,
        boolean disponivel,
        Long categoriaId,
        CategoriaResponse categoria
) {
    public static ProdutoResponse fromEntity(Produto produto) {
        return new ProdutoResponse(
                produto.getId(),
                produto.getNome(),
                produto.getDescricao(),
                produto.getFotoUrl(),
                produto.getPreco(),
                produto.isDisponivel(),
                produto.getCategoria().getId(),
                CategoriaResponse.fromEntity(produto.getCategoria())
        );
    }
}
