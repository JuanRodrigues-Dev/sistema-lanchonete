package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.CategoriaRequest;
import br.com.lanchonete.model.dto.CategoriaResponse;
import br.com.lanchonete.model.entity.Categoria;
import br.com.lanchonete.repository.CategoriaRepository;
import br.com.lanchonete.repository.ProdutoRepository;
import java.lang.reflect.Field;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoriaServiceTest {

    @Mock
    private CategoriaRepository categoriaRepository;

    @Mock
    private ProdutoRepository produtoRepository;

    private CategoriaService categoriaService;

    @BeforeEach
    void setUp() {
        categoriaService = new CategoriaService(categoriaRepository, produtoRepository);
    }

    @Test
    void criarDeveRejeitarNomeDuplicadoCom409() {
        when(categoriaRepository.existsByNomeIgnoreCase("Hambúrgueres")).thenReturn(true);

        assertThatThrownBy(() -> categoriaService.criar(new CategoriaRequest("  Hambúrgueres  ")))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void criarDeveSalvarCategoriaNormalizada() throws Exception {
        Categoria salva = new Categoria("Bebidas");
        Field idField = Categoria.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(salva, 3L);

        when(categoriaRepository.existsByNomeIgnoreCase("Bebidas")).thenReturn(false);
        when(categoriaRepository.save(any(Categoria.class))).thenReturn(salva);

        CategoriaResponse res = categoriaService.criar(new CategoriaRequest("  Bebidas "));

        assertThat(res.id()).isEqualTo(3L);
        assertThat(res.nome()).isEqualTo("Bebidas");
    }

    @Test
    void removerDeveBloquearQuandoExistiremProdutosVinculados() {
        Categoria cat = new Categoria("Porções");
        when(categoriaRepository.findById(2L)).thenReturn(Optional.of(cat));
        when(produtoRepository.existsByCategoriaId(2L)).thenReturn(true);

        assertThatThrownBy(() -> categoriaService.remover(2L))
                .isInstanceOf(ResponseStatusException.class)
                .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        verify(categoriaRepository, never()).delete(any());
    }
}
