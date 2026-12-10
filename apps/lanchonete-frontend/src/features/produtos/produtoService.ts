import { http } from '../../api/http'
import type {
  Produto,
  ProdutoDisponibilidadeRequest,
  ProdutoRequest,
} from '../../types/catalogo'

export async function listarProdutosAdmin(
  apenasDisponiveis = false,
  categoriaId?: number,
): Promise<Produto[]> {
  const { data } = await http.get<Produto[]>('/produtos', {
    params: {
      apenasDisponiveis,
      categoriaId,
    },
  })
  return data
}

export async function buscarProdutoAdmin(id: number): Promise<Produto> {
  const { data } = await http.get<Produto>(`/produtos/${id}`)
  return data
}

export async function criarProduto(payload: ProdutoRequest): Promise<Produto> {
  const { data } = await http.post<Produto>('/produtos', payload)
  return data
}

export async function atualizarProduto(
  id: number,
  payload: ProdutoRequest,
): Promise<Produto> {
  const { data } = await http.put<Produto>(`/produtos/${id}`, payload)
  return data
}

export async function alterarDisponibilidadeProduto(
  id: number,
  payload: ProdutoDisponibilidadeRequest,
): Promise<Produto> {
  const { data } = await http.patch<Produto>(`/produtos/${id}/disponibilidade`, payload)
  return data
}

export async function removerProduto(id: number): Promise<void> {
  await http.delete(`/produtos/${id}`)
}
