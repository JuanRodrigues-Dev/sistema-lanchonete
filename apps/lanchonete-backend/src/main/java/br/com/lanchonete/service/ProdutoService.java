package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.ProdutoDisponibilidadeRequest;
import br.com.lanchonete.model.dto.ProdutoRequest;
import br.com.lanchonete.model.dto.ProdutoResponse;
import br.com.lanchonete.model.entity.Categoria;
import br.com.lanchonete.model.entity.Produto;
import br.com.lanchonete.repository.ProdutoRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProdutoService {

    private final ProdutoRepository produtoRepository;
    private final CategoriaService categoriaService;

    public ProdutoService(ProdutoRepository produtoRepository, CategoriaService categoriaService) {
        this.produtoRepository = produtoRepository;
        this.categoriaService = categoriaService;
    }

    @Transactional(readOnly = true)
    public List<ProdutoResponse> listar(boolean apenasDisponiveis, Long categoriaId) {
        return produtoRepository.buscarComFiltros(apenasDisponiveis, categoriaId)
                .stream()
                .map(ProdutoResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProdutoResponse buscarPorId(Long id) {
        Produto produto = obterComCategoriaOu404(id);
        return ProdutoResponse.fromEntity(produto);
    }

    @Transactional
    public ProdutoResponse criar(ProdutoRequest request) {
        Categoria categoria = categoriaService.obterEntidadeOu404(request.categoriaId());
        boolean disponivel = request.disponivel() == null || request.disponivel();

        Produto novo = new Produto(
                request.nome().trim(),
                limparOpcional(request.descricao()),
                limparOpcional(request.fotoUrl()),
                request.preco(),
                disponivel,
                categoria
        );

        Produto salvo = produtoRepository.save(novo);
        return ProdutoResponse.fromEntity(salvo);
    }

    @Transactional
    public ProdutoResponse atualizar(Long id, ProdutoRequest request) {
        Produto produto = obterComCategoriaOu404(id);
        Categoria categoria = categoriaService.obterEntidadeOu404(request.categoriaId());

        produto.setNome(request.nome().trim());
        produto.setDescricao(limparOpcional(request.descricao()));
        produto.setFotoUrl(limparOpcional(request.fotoUrl()));
        produto.setPreco(request.preco());
        produto.setCategoria(categoria);
        if (request.disponivel() != null) {
            produto.setDisponivel(request.disponivel());
        }

        Produto salvo = produtoRepository.save(produto);
        return ProdutoResponse.fromEntity(salvo);
    }

    @Transactional
    public ProdutoResponse alterarDisponibilidade(Long id, ProdutoDisponibilidadeRequest request) {
        Produto produto = obterComCategoriaOu404(id);
        produto.setDisponivel(request.disponivel());
        Produto salvo = produtoRepository.save(produto);
        return ProdutoResponse.fromEntity(salvo);
    }

    @Transactional
    public void removerOuDesativar(Long id) {
        Produto produto = obterComCategoriaOu404(id);
        if (produtoRepository.possuiHistoricoEmPedidos(id)) {
            produto.setDisponivel(false);
            produtoRepository.save(produto);
            return;
        }
        produtoRepository.delete(produto);
    }

    private Produto obterComCategoriaOu404(Long id) {
        return produtoRepository.findByIdWithCategoria(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto não encontrado."));
    }

    private String limparOpcional(String valor) {
        if (valor == null) return null;
        String limpo = valor.trim();
        return limpo.isEmpty() ? null : limpo;
    }
}
