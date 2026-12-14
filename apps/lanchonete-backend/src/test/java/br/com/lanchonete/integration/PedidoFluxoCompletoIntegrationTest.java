package br.com.lanchonete.integration;

import br.com.lanchonete.model.dto.AuthTokenResponse;
import br.com.lanchonete.model.dto.AvancarStatusPedidoRequest;
import br.com.lanchonete.model.dto.CancelarPedidoClienteRequest;
import br.com.lanchonete.model.dto.CriarPedidoRequest;
import br.com.lanchonete.model.entity.FormaConsumo;
import br.com.lanchonete.model.entity.FormaPagamento;
import br.com.lanchonete.model.entity.OrigemPedido;
import br.com.lanchonete.model.entity.StatusPedido;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PedidoFluxoCompletoIntegrationTest extends AbstractIntegrationTest {

    private Long buscarPrimeiroProdutoId() throws Exception {
        MvcResult result = mockMvc.perform(get("/produtos").param("apenasDisponiveis", "true"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode lista = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(lista.size()).isGreaterThan(0);
        for (JsonNode item : lista) {
            if (item.get("preco").decimalValue().doubleValue() >= 20.0) {
                return item.get("id").asLong();
            }
        }
        return lista.get(0).get("id").asLong();
    }

    @Test
    void deveExecutarCicloCompletoDePedidoOnlinePagamentoERelatorio() throws Exception {
        Long produtoId = buscarPrimeiroProdutoId();

        // 1. Cliente cria pedido online com cupom DEMO10 e observação no item
        CriarPedidoRequest request = new CriarPedidoRequest(
                OrigemPedido.ONLINE,
                FormaConsumo.ENTREGA,
                new CriarPedidoRequest.ClienteInput("Maria Integração", "83988776655"),
                List.of(new CriarPedidoRequest.ItemPedidoInput(produtoId, 2, "Sem cebola, ponto bem passado")),
                "DEMO10",
                FormaPagamento.PIX,
                null,
                null,
                new CriarPedidoRequest.EnderecoInput("Rua da Integração", "42", "Centro", "Apto 2", "Próximo à praça")
        );

        MvcResult criadoResult = mockMvc.perform(post("/pedidos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("NOVO_PEDIDO"))
                .andExpect(jsonPath("$.taxaEntrega").value(5.0))
                .andExpect(jsonPath("$.itens[0].observacao").value("Sem cebola, ponto bem passado"))
                .andReturn();

        Long pedidoId = objectMapper.readTree(criadoResult.getResponse().getContentAsString())
                .get("id").asLong();

        // 2. Cliente consulta andamento pelo telefone correto -> 200; telefone errado -> 404
        mockMvc.perform(get("/pedidos/{id}/status-cliente", pedidoId)
                        .param("telefone", "83988776655"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(pedidoId));

        mockMvc.perform(get("/pedidos/{id}/status-cliente", pedidoId)
                        .param("telefone", "83900000000"))
                .andExpect(status().isNotFound());

        // 3. Balcão assume e confirma o pedido -> vai para a fila da cozinha
        AuthTokenResponse balcao = autenticar("balcao.demo", "Lanche123!");
        mockMvc.perform(patch("/pedidos/{id}/assumir", pedidoId)
                        .header("Authorization", bearer(balcao.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AGUARDANDO_CONFIRMACAO"));

        mockMvc.perform(patch("/pedidos/{id}/confirmar", pedidoId)
                        .header("Authorization", bearer(balcao.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMADO"))
                .andExpect(jsonPath("$.horaChegadaCozinha").isNotEmpty());

        // 4. Cozinha visualiza na fila, inicia preparo e conclui
        AuthTokenResponse cozinha = autenticar("cozinha.demo", "Lanche123!");
        mockMvc.perform(get("/pedidos/fila-cozinha")
                        .header("Authorization", bearer(cozinha.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + pedidoId + ")]").isNotEmpty());

        mockMvc.perform(patch("/pedidos/{id}/iniciar-preparo", pedidoId)
                        .header("Authorization", bearer(cozinha.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EM_PREPARO"));

        mockMvc.perform(patch("/pedidos/{id}/concluir", pedidoId)
                        .header("Authorization", bearer(cozinha.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONCLUIDO"));

        // 5. Balcão registra pagamento e avança entrega até ENTREGUE
        mockMvc.perform(patch("/pagamentos/{pedidoId}/registrar", pedidoId)
                        .header("Authorization", bearer(balcao.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pagamento.status").value("PAGO"));

        mockMvc.perform(patch("/pedidos/{id}/avancar-status", pedidoId)
                        .header("Authorization", bearer(balcao.token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AvancarStatusPedidoRequest(StatusPedido.SAIU_PARA_ENTREGA)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SAIU_PARA_ENTREGA"));

        mockMvc.perform(patch("/pedidos/{id}/avancar-status", pedidoId)
                        .header("Authorization", bearer(balcao.token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AvancarStatusPedidoRequest(StatusPedido.ENTREGUE)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ENTREGUE"));

        // 6. Admin consulta relatório gerencial e verifica o pedido contabilizado
        AuthTokenResponse admin = autenticar("admin.demo", "Lanche123!");
        mockMvc.perform(get("/relatorios")
                        .header("Authorization", bearer(admin.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pedidosPagos", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.faturamentoPago").isNumber());
    }

    @Test
    void devePermitirCancelamentoPeloClienteAntesDaConfirmacao() throws Exception {
        Long produtoId = buscarPrimeiroProdutoId();

        CriarPedidoRequest request = new CriarPedidoRequest(
                OrigemPedido.ONLINE,
                FormaConsumo.RETIRADA,
                new CriarPedidoRequest.ClienteInput("Carlos Cancelamento", "83977665544"),
                List.of(new CriarPedidoRequest.ItemPedidoInput(produtoId, 1, null)),
                null,
                FormaPagamento.CARTAO,
                null,
                null,
                null
        );

        MvcResult criadoResult = mockMvc.perform(post("/pedidos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn();

        Long pedidoId = objectMapper.readTree(criadoResult.getResponse().getContentAsString())
                .get("id").asLong();

        mockMvc.perform(post("/pedidos/{id}/cancelar-cliente", pedidoId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new CancelarPedidoClienteRequest("83977665544")
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADO"))
                .andExpect(jsonPath("$.pagamento.status").value("CANCELADO"));
    }

    @Test
    void devePermitirAtendenteCriarEncaminharEListarPedidoPresencialPaginado() throws Exception {
        Long produtoId = buscarPrimeiroProdutoId();
        AuthTokenResponse atendente = autenticar("atendente.demo", "Lanche123!");

        CriarPedidoRequest presencial = new CriarPedidoRequest(
                OrigemPedido.PRESENCIAL,
                FormaConsumo.LOCAL,
                new CriarPedidoRequest.ClienteInput("Mesa 7", null),
                List.of(new CriarPedidoRequest.ItemPedidoInput(produtoId, 1, "Molho à parte")),
                null,
                FormaPagamento.DINHEIRO,
                null,
                7,
                null
        );

        MvcResult criadoResult = mockMvc.perform(post("/pedidos")
                        .header("Authorization", bearer(atendente.token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(presencial)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.origem").value("PRESENCIAL"))
                .andExpect(jsonPath("$.mesaNumero").value(7))
                .andExpect(jsonPath("$.status").value("CONFIRMADO"))
                .andExpect(jsonPath("$.horaChegadaCozinha").isEmpty())
                .andReturn();

        Long pedidoId = objectMapper.readTree(criadoResult.getResponse().getContentAsString())
                .get("id").asLong();

        mockMvc.perform(patch("/pedidos/{id}/encaminhar-cozinha", pedidoId)
                        .header("Authorization", bearer(atendente.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.horaChegadaCozinha").isNotEmpty());

        mockMvc.perform(get("/pedidos")
                        .param("apenasMeus", "true")
                        .param("page", "0")
                        .param("size", "10")
                        .header("Authorization", bearer(atendente.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id == " + pedidoId + ")]").isNotEmpty())
                .andExpect(jsonPath("$.page.totalElements", greaterThanOrEqualTo(1)));
    }
}
