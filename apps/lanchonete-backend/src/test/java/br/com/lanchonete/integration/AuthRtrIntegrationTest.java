package br.com.lanchonete.integration;

import br.com.lanchonete.model.dto.AuthTokenResponse;
import br.com.lanchonete.model.dto.LoginRequest;
import br.com.lanchonete.model.dto.LogoutRequest;
import br.com.lanchonete.model.dto.RefreshRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthRtrIntegrationTest extends AbstractIntegrationTest {

    @Test
    void deveAutenticarConsultarMeEProtegerRotasPorRbac() throws Exception {
        AuthTokenResponse adminTokens = autenticar("admin.demo", "Lanche123!");
        assertThat(adminTokens.token()).isNotBlank();
        assertThat(adminTokens.refreshToken()).isNotBlank();

        mockMvc.perform(get("/auth/me")
                        .header("Authorization", bearer(adminTokens.token())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value("admin.demo"))
                .andExpect(jsonPath("$.papel").value("ADMIN"));

        // Rota protegida sem token -> 401
        mockMvc.perform(get("/pedidos"))
                .andExpect(status().isUnauthorized());

        // Login com senha inválida -> 401
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin.demo", "SenhaErrada!"))))
                .andExpect(status().isUnauthorized());

        // COZINHA tentando acessar endpoint exclusivo de ADMIN -> 403
        AuthTokenResponse cozinhaTokens = autenticar("cozinha.demo", "Lanche123!");
        mockMvc.perform(get("/relatorios")
                        .header("Authorization", bearer(cozinhaTokens.token())))
                .andExpect(status().isForbidden());
    }

    @Test
    void deveRotacionarRefreshTokenERevogarSessoesEmCasoDeReuso() throws Exception {
        AuthTokenResponse inicial = autenticar("balcao.demo", "Lanche123!");

        // 1. Rotaciona refresh token inicial -> novo par válido
        MvcResult refreshResult = mockMvc.perform(post("/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RefreshRequest(inicial.refreshToken()))))
                .andExpect(status().isOk())
                .andReturn();

        AuthTokenResponse rotacionado = objectMapper.readValue(
                refreshResult.getResponse().getContentAsString(),
                AuthTokenResponse.class
        );
        assertThat(rotacionado.refreshToken()).isNotEqualTo(inicial.refreshToken());

        // 2. Tentativa de reuso do refresh token antigo (já revogado) -> 401 + revoga todas as sessões
        mockMvc.perform(post("/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RefreshRequest(inicial.refreshToken()))))
                .andExpect(status().isUnauthorized());

        // 3. O token recém-emitido também deve ter sido revogado pela proteção anti-reuso
        mockMvc.perform(post("/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RefreshRequest(rotacionado.refreshToken()))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveRevogarRefreshTokenNoLogout() throws Exception {
        AuthTokenResponse tokens = autenticar("atendente.demo", "Lanche123!");

        mockMvc.perform(post("/auth/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LogoutRequest(tokens.refreshToken()))))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RefreshRequest(tokens.refreshToken()))))
                .andExpect(status().isUnauthorized());
    }
}
