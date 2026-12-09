package br.com.lanchonete.repository;

import br.com.lanchonete.model.dto.PedidoFiltro;
import br.com.lanchonete.model.entity.Cliente;
import br.com.lanchonete.model.entity.Pagamento;
import br.com.lanchonete.model.entity.Pedido;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.service.TelefoneUtils;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class PedidoSpecifications {

    public static final ZoneId ZONA_LOJA = ZoneId.of("America/Sao_Paulo");

    private PedidoSpecifications() {
    }

    public static Specification<Pedido> comFiltro(PedidoFiltro filtro) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (filtro.status() != null) {
                predicates.add(cb.equal(root.get("status"), filtro.status()));
            }

            if (filtro.formaConsumo() != null) {
                predicates.add(cb.equal(root.get("formaConsumo"), filtro.formaConsumo()));
            }

            if (filtro.origem() != null) {
                predicates.add(cb.equal(root.get("origem"), filtro.origem()));
            }

            if (filtro.statusPagamento() != null) {
                Join<Pedido, Pagamento> pagamento = root.join("pagamento", JoinType.INNER);
                predicates.add(cb.equal(pagamento.get("status"), filtro.statusPagamento()));
            }

            if (filtro.clienteTelefone() != null && !filtro.clienteTelefone().isBlank()) {
                String digitos = TelefoneUtils.extrairSomenteDigitos(filtro.clienteTelefone());
                if (!digitos.isEmpty()) {
                    Join<Pedido, Cliente> cliente = root.join("cliente", JoinType.INNER);
                    predicates.add(cb.like(cliente.get("telefone"), "%" + digitos + "%"));
                }
            }

            if (filtro.usuarioAtendenteId() != null) {
                Join<Pedido, Usuario> atendente = root.join("usuarioAtendente", JoinType.INNER);
                predicates.add(cb.equal(atendente.get("id"), filtro.usuarioAtendenteId()));
            }

            if (filtro.dataInicio() != null) {
                Instant inicio = filtro.dataInicio().atStartOfDay(ZONA_LOJA).toInstant();
                predicates.add(cb.greaterThanOrEqualTo(root.get("dataCriacao"), inicio));
            }

            if (filtro.dataFim() != null) {
                Instant fimExclusivo = filtro.dataFim().plusDays(1).atStartOfDay(ZONA_LOJA).toInstant();
                predicates.add(cb.lessThan(root.get("dataCriacao"), fimExclusivo));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
