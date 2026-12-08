package br.com.lanchonete.repository;

import br.com.lanchonete.model.entity.Produto;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProdutoRepository extends JpaRepository<Produto, Long> {

    boolean existsByCategoriaId(Long categoriaId);

    @Query("""
            SELECT p FROM Produto p
            JOIN FETCH p.categoria c
            WHERE (:apenasDisponiveis = false OR p.disponivel = true)
              AND (:categoriaId IS NULL OR c.id = :categoriaId)
            ORDER BY c.nome ASC, p.nome ASC
            """)
    List<Produto> buscarComFiltros(
            @Param("apenasDisponiveis") boolean apenasDisponiveis,
            @Param("categoriaId") Long categoriaId
    );

    @Query("SELECT p FROM Produto p JOIN FETCH p.categoria WHERE p.id = :id")
    Optional<Produto> findByIdWithCategoria(@Param("id") Long id);

    @Query(value = "SELECT EXISTS(SELECT 1 FROM item_pedido WHERE produto_id = :produtoId)", nativeQuery = true)
    boolean possuiHistoricoEmPedidos(@Param("produtoId") Long produtoId);
}
