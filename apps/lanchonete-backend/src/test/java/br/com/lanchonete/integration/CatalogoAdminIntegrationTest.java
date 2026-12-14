package br.com.lanchonete.integration;

import br.com.lanchonete.model.dto.AuthTokenResponse;
import br.com.lanchonete.model.dto.CategoriaRequest;
import br.com.lanchonete.model.dto.CriarUsuarioRequest;
import br.com.lanchonete.model.dto.ProdutoRequest;
import br.com.lanchonete.model.dto.ValidarCupomRequest;
import br.com.lanchonete.model.entity.PapelUsuario;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CatalogoAdminIntegrationTest extends AbstractIntegrationTest {

    @Test
    void deveServirCatalogoPublicoEValidarCupomDemo() throws Exception {
        mockMvc.perform(get("/categorias"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(5))));

        mockMvc.perform(get("/produtos").param("apenasDisponiveis", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(10))));

        mockMvc.perform(get("/configuracoes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lojaAberta").value(true))
                .andExpect(jsonPath("$.taxaEntregaPadrao").value(5.0));

        mockMvc.perform(post("/cupons/validar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ValidarCupomRequest("DEMO10", new BigDecimal("50.00"))
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codigo").value("DEMO10"))
                .andExpect(jsonPath("$.desconto").value(5.0));
    }

    @Test
    void devePermitirAdminCriarCategoriaProdutoEImpedirFotoUrlMaliciosa() throws Exception {
        AuthTokenResponse admin = autenticar("admin.demo", "Lanche123!");

        MvcResult catResult = mockMvc.perform(post("/categorias")
                        .header("Authorization", bearer(admin.token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CategoriaRequest("Sucos Naturais"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("Sucos Naturais"))
                .andReturn();

        Long categoriaId = objectMapper.readTree(catResult.getResponse().getContentAsString())
                .get("id").asLong();

        // Esquema javascript: deve ser rejeitado pelo @Pattern de ProdutoRequest (422)
        ProdutoRequest produtoMalicioso = new ProdutoRequest(
                "Suco XSS",
                "Teste de segurança",
                "javascript:alert(1)",
                new BigDecimal("12.00"),
                categoriaId,
                true
        );
        mockMvc.perform(post("/produtos")
                        .header("Authorization", bearer(admin.token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(produtoMalicioso)))
                .andExpect(status().isUnprocessableContent());

        // URL relativa /images/... válida -> 201 Created
        ProdutoRequest produtoValido = new ProdutoRequest(
                "Suco de Laranja 400ml",
                "Natural da fruta",
                "/images/suco-laranja.jpg",
                new BigDecimal("11.50"),
                categoriaId,
                true
        );
        mockMvc.perform(post("/produtos")
                        .header("Authorization", bearer(admin.token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(produtoValido)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nome").value("Suco de Laranja 400ml"));
    }

    @Test
    void deveGerenciarUsuariosEImpedirAutoDesativacaoDoAdmin() throws Exception {
        AuthTokenResponse admin = autenticar("admin.demo", "Lanche123!");

        // Cria novo usuário interno
        CriarUsuarioRequest novoUsuario = new CriarUsuarioRequest(
                "Operador Integração",
                "operador.it",
                "SenhaForte123!",
                PapelUsuario.BALCAO
        );
        mockMvc.perform(post("/auth/usuarios")
                        .header("Authorization", bearer(admin.token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(novoUsuario)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.login").value("operador.it"))
                .andExpect(jsonPath("$.papel").value("BALCAO"));

        // Tentar desativar a própria conta admin -> 409 Conflict
        mockMvc.perform(patch("/auth/usuarios/{id}", admin.usuario().id())
                        .header("Authorization", bearer(admin.token()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ativo\": false}"))
                .andExpect(status().isConflict());
    }
}
