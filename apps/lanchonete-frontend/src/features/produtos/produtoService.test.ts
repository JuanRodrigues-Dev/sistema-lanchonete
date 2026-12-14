import { describe, expect, it, vi } from 'vitest'
import { http } from '../../api/http'
import {
  alterarDisponibilidadeProduto,
  atualizarProduto,
  buscarProdutoAdmin,
  criarProduto,
  listarProdutosAdmin,
  removerProduto,
} from './produtoService'

vi.mock('../../api/http', () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const produto = {
  id: 1,
  nome: 'X-Burger',
  descricao: 'Pão, carne e queijo',
  fotoUrl: 'https://example.com/x-burger.jpg',
  preco: 24.9,
  disponivel: true,
  categoriaId: 2,
  categoria: { id: 2, nome: 'Hambúrgueres' },
}

const payload = {
  nome: 'X-Burger',
  descricao: 'Pão, carne e queijo',
  fotoUrl: 'https://example.com/x-burger.jpg',
  preco: 24.9,
  categoriaId: 2,
  disponivel: true,
}

describe('produtoService', () => {
  it('lista produtos com os filtros suportados pelo endpoint', async () => {
    vi.mocked(http.get).mockResolvedValueOnce({ data: [produto] })

    await expect(listarProdutosAdmin(true, 2)).resolves.toEqual([produto])
    expect(http.get).toHaveBeenCalledWith('/produtos', {
      params: { apenasDisponiveis: true, categoriaId: 2 },
    })
  })

  it('busca produto pelo id', async () => {
    vi.mocked(http.get).mockResolvedValueOnce({ data: produto })

    await expect(buscarProdutoAdmin(1)).resolves.toEqual(produto)
    expect(http.get).toHaveBeenCalledWith('/produtos/1')
  })

  it('cria produto com o DTO real', async () => {
    vi.mocked(http.post).mockResolvedValueOnce({ data: produto })

    await expect(criarProduto(payload)).resolves.toEqual(produto)
    expect(http.post).toHaveBeenCalledWith('/produtos', payload)
  })

  it('atualiza produto pelo id com o DTO real', async () => {
    vi.mocked(http.put).mockResolvedValueOnce({ data: produto })

    await expect(atualizarProduto(1, payload)).resolves.toEqual(produto)
    expect(http.put).toHaveBeenCalledWith('/produtos/1', payload)
  })

  it('altera a disponibilidade pelo endpoint específico', async () => {
    const atualizado = { ...produto, disponivel: false }
    vi.mocked(http.patch).mockResolvedValueOnce({ data: atualizado })

    await expect(alterarDisponibilidadeProduto(1, { disponivel: false })).resolves.toEqual(atualizado)
    expect(http.patch).toHaveBeenCalledWith('/produtos/1/disponibilidade', {
      disponivel: false,
    })
  })

  it('remove produto sem inventar corpo de resposta', async () => {
    vi.mocked(http.delete).mockResolvedValueOnce({ status: 204 })

    await expect(removerProduto(1)).resolves.toBeUndefined()
    expect(http.delete).toHaveBeenCalledWith('/produtos/1')
  })
})
