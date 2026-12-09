package br.com.lanchonete.service;

import br.com.lanchonete.model.dto.CategoriaRequest;
import br.com.lanchonete.model.dto.CategoriaResponse;
import br.com.lanchonete.model.entity.Categoria;
import br.com.lanchonete.repository.CategoriaRepository;
import br.com.lanchonete.repository.ProdutoRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;
    private final ProdutoRepository produtoRepository;

    public CategoriaService(CategoriaRepository categoriaRepository, ProdutoRepository produtoRepository) {
        this.categoriaRepository = categoriaRepository;
        this.produtoRepository = produtoRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listar() {
        return categoriaRepository.findAllByOrderByNomeAsc()
                .stream()
                .map(CategoriaResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoriaResponse buscarPorId(Long id) {
        Categoria categoria = obterEntidadeOu404(id);
        return CategoriaResponse.fromEntity(categoria);
    }

    @Transactional
    public CategoriaResponse criar(CategoriaRequest request) {
        String nomeLimpo = request.nome().trim();
        if (categoriaRepository.existsByNomeIgnoreCase(nomeLimpo)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma categoria com este nome.");
        }
        Categoria salva = categoriaRepository.save(new Categoria(nomeLimpo));
        return CategoriaResponse.fromEntity(salva);
    }

    @Transactional
    public CategoriaResponse atualizar(Long id, CategoriaRequest request) {
        Categoria categoria = obterEntidadeOu404(id);
        String nomeLimpo = request.nome().trim();

        if (categoriaRepository.existsByNomeIgnoreCaseAndIdNot(nomeLimpo, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe outra categoria com este nome.");
        }

        categoria.setNome(nomeLimpo);
        Categoria salva = categoriaRepository.save(categoria);
        return CategoriaResponse.fromEntity(salva);
    }

    @Transactional
    public void remover(Long id) {
        Categoria categoria = obterEntidadeOu404(id);
        if (produtoRepository.existsByCategoriaId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Não é possível remover esta categoria pois existem produtos vinculados a ela."
            );
        }
        categoriaRepository.delete(categoria);
    }

    Categoria obterEntidadeOu404(Long id) {
        return categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Categoria não encontrada."));
    }
}
