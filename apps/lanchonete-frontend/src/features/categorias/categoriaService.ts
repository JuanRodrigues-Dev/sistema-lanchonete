import { http } from '../../api/http'
import type { Categoria, CategoriaRequest } from '../../types/catalogo'

export async function listarCategoriasAdmin(): Promise<Categoria[]> {
  const { data } = await http.get<Categoria[]>('/categorias')
  return data
}

export async function criarCategoria(payload: CategoriaRequest): Promise<Categoria> {
  const { data } = await http.post<Categoria>('/categorias', payload)
  return data
}

export async function atualizarCategoria(
  id: number,
  payload: CategoriaRequest,
): Promise<Categoria> {
  const { data } = await http.put<Categoria>(`/categorias/${id}`, payload)
  return data
}

export async function removerCategoria(id: number): Promise<void> {
  await http.delete(`/categorias/${id}`)
}
