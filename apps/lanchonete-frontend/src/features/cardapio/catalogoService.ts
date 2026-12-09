import { http } from '../../api/http'
import type { Categoria, ConfiguracaoLoja, Produto } from '../../types/catalogo'

export async function listarCategorias(): Promise<Categoria[]> {
  const { data } = await http.get<Categoria[]>('/categorias')
  return data
}

export async function listarProdutos(apenasDisponiveis = false, categoriaId?: number): Promise<Produto[]> {
  const { data } = await http.get<Produto[]>('/produtos', {
    params: {
      apenasDisponiveis,
      categoriaId,
    },
  })
  return data
}

export async function buscarProdutoPorId(id: string | number): Promise<Produto> {
  const { data } = await http.get<Produto>(`/produtos/${id}`)
  return data
}

export async function obterConfiguracaoLoja(): Promise<ConfiguracaoLoja> {
  const { data } = await http.get<ConfiguracaoLoja>('/configuracoes')
  return data
}
