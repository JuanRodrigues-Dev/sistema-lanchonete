package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.ProdutoRequest;
import br.com.lanchonete.model.dto.ProdutoResponse;
import br.com.lanchonete.model.entity.Categoria;
import br.com.lanchonete.model.entity.Produto;
import br.com.lanchonete.repository.ProdutoRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProdutoServiceTest {

    @Mock
    private ProdutoRepository produtoRepository;

    @Mock
    private CategoriaService categoriaService;

    private ProdutoService produtoService;
    private Categoria categoria;

    @BeforeEach
    void setUp() {
        produtoService = new ProdutoService(produtoRepository, categoriaService);
        categoria = new Categoria("Hambúrgueres");
    }

    @Test
    void criarDeveDefinirDisponivelTruePorPadraoELimparStringsVazias() {
        when(categoriaService.obterEntidadeOu404(1L)).thenReturn(categoria);
        when(produtoRepository.save(any(Produto.class))).thenAnswer(inv -> inv.getArgument(0));

        ProdutoResponse res = produtoService.criar(new ProdutoRequest(
                "  Explosão Bacon ",
                "   ",
                "",
                new BigDecimal("29.90"),
                1L,
                null
        ));

        assertThat(res.nome()).isEqualTo("Explosão Bacon");
        assertThat(res.descricao()).isNull();
        assertThat(res.fotoUrl()).isNull();
        assertThat(res.disponivel()).isTrue();
    }

    @Test
    void removerDeveApenasDesativarQuandoPossuirHistoricoEmPedidos() {
        Produto produto = new Produto("X-Salada", null, null, new BigDecimal("20.00"), true, categoria);
        when(produtoRepository.findByIdWithCategoria(10L)).thenReturn(Optional.of(produto));
        when(produtoRepository.possuiHistoricoEmPedidos(10L)).thenReturn(true);

        produtoService.removerOuDesativar(10L);

        assertThat(produto.isDisponivel()).isFalse();
        verify(produtoRepository).save(produto);
        verify(produtoRepository, never()).delete(any());
    }

    @Test
    void removerDeveExcluirFisicamenteQuandoNaoPossuirHistoricoEmPedidos() {
        Produto produto = new Produto("X-Salada", null, null, new BigDecimal("20.00"), true, categoria);
        when(produtoRepository.findByIdWithCategoria(10L)).thenReturn(Optional.of(produto));
        when(produtoRepository.possuiHistoricoEmPedidos(10L)).thenReturn(false);

        produtoService.removerOuDesativar(10L);

        verify(produtoRepository).delete(produto);
        verify(produtoRepository, never()).save(any());
    }
}
