package br.com.lanchonete.model.dto;

import br.com.lanchonete.model.entity.Categoria;

public record CategoriaResponse(
        Long id,
        String nome
) {
    public static CategoriaResponse fromEntity(Categoria categoria) {
        return new CategoriaResponse(categoria.getId(), categoria.getNome());
    }
}
