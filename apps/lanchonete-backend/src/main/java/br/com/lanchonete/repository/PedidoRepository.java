package br.com.lanchonete.repository;

import br.com.lanchonete.model.entity.Pedido;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PedidoRepository extends JpaRepository<Pedido, Long>, JpaSpecificationExecutor<Pedido> {

    @Query("""
            SELECT DISTINCT p FROM Pedido p
            JOIN FETCH p.cliente
            LEFT JOIN FETCH p.cupom
            LEFT JOIN FETCH p.pagamento
            LEFT JOIN FETCH p.usuarioAtendente
            LEFT JOIN FETCH p.usuarioBalcao
            LEFT JOIN FETCH p.usuarioCancelamento
            LEFT JOIN FETCH p.itens i
            LEFT JOIN FETCH i.produto prod
            LEFT JOIN FETCH prod.categoria
            WHERE p.id = :id
            """)
    Optional<Pedido> findByIdDetalhado(@Param("id") Long id);
}
