package br.com.lanchonete.repository;

import br.com.lanchonete.model.dto.ResumoPedidoRelatorio;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.StatusPedido;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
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
            LEFT JOIN FETCH p.pagamento pag
            LEFT JOIN FETCH pag.usuarioResponsavel
            LEFT JOIN FETCH p.usuarioAtendente
            LEFT JOIN FETCH p.usuarioBalcao
            LEFT JOIN FETCH p.usuarioCancelamento
            LEFT JOIN FETCH p.itens i
            LEFT JOIN FETCH i.produto prod
            LEFT JOIN FETCH prod.categoria
            WHERE p.id = :id
            """)
    Optional<Pedido> findByIdDetalhado(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT p FROM Pedido p
            JOIN FETCH p.cliente
            LEFT JOIN FETCH p.cupom
            LEFT JOIN FETCH p.pagamento pag
            LEFT JOIN FETCH pag.usuarioResponsavel
            LEFT JOIN FETCH p.usuarioAtendente
            LEFT JOIN FETCH p.usuarioBalcao
            LEFT JOIN FETCH p.usuarioCancelamento
            LEFT JOIN FETCH p.itens i
            LEFT JOIN FETCH i.produto prod
            LEFT JOIN FETCH prod.categoria
            WHERE p.id IN :ids
            """)
    List<Pedido> findAllDetalhadosByIdIn(@Param("ids") Collection<Long> ids);

    @Query("""
            SELECT p FROM Pedido p
            JOIN FETCH p.cliente
            LEFT JOIN FETCH p.cupom
            LEFT JOIN FETCH p.pagamento pag
            LEFT JOIN FETCH pag.usuarioResponsavel
            LEFT JOIN FETCH p.usuarioAtendente
            LEFT JOIN FETCH p.usuarioBalcao
            LEFT JOIN FETCH p.usuarioCancelamento
            LEFT JOIN FETCH p.itens i
            LEFT JOIN FETCH i.produto prod
            LEFT JOIN FETCH prod.categoria
            WHERE p.horaChegadaCozinha IS NOT NULL
              AND p.status IN :statuses
            ORDER BY p.horaChegadaCozinha ASC, p.id ASC
            """)
    List<Pedido> findFilaCozinhaDetalhada(@Param("statuses") Collection<StatusPedido> statuses);

    @Query("""
            SELECT new br.com.lanchonete.model.dto.ResumoPedidoRelatorio(
                p.status,
                p.formaConsumo,
                p.total,
                pag.formaPagamento,
                pag.status
            )
            FROM Pedido p
            LEFT JOIN p.pagamento pag
            WHERE p.dataCriacao >= :inicio
              AND p.dataCriacao < :fimExclusivo
            """)
    List<ResumoPedidoRelatorio> buscarResumosParaRelatorio(
            @Param("inicio") Instant inicio,
            @Param("fimExclusivo") Instant fimExclusivo
    );
}
