import { describe, expect, it, vi } from 'vitest'
import { http } from '../../api/http'
import {
  atualizarCategoria,
  criarCategoria,
  listarCategoriasAdmin,
  removerCategoria,
} from './categoriaService'

vi.mock('../../api/http', () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('categoriaService', () => {
  it('lista categorias pelo endpoint administrativo', async () => {
    const categorias = [{ id: 1, nome: 'Hambúrgueres' }]
    vi.mocked(http.get).mockResolvedValueOnce({ data: categorias })

    await expect(listarCategoriasAdmin()).resolves.toEqual(categorias)
    expect(http.get).toHaveBeenCalledWith('/categorias')
  })

  it('cria categoria com o DTO real', async () => {
    const criada = { id: 2, nome: 'Bebidas' }
    vi.mocked(http.post).mockResolvedValueOnce({ data: criada })

    await expect(criarCategoria({ nome: 'Bebidas' })).resolves.toEqual(criada)
    expect(http.post).toHaveBeenCalledWith('/categorias', { nome: 'Bebidas' })
  })

  it('atualiza categoria pelo id', async () => {
    const atualizada = { id: 2, nome: 'Bebidas geladas' }
    vi.mocked(http.put).mockResolvedValueOnce({ data: atualizada })

    await expect(atualizarCategoria(2, { nome: 'Bebidas geladas' })).resolves.toEqual(atualizada)
    expect(http.put).toHaveBeenCalledWith('/categorias/2', { nome: 'Bebidas geladas' })
  })

  it('remove categoria pelo id sem inventar corpo de resposta', async () => {
    vi.mocked(http.delete).mockResolvedValueOnce({ status: 204 })

    await expect(removerCategoria(3)).resolves.toBeUndefined()
    expect(http.delete).toHaveBeenCalledWith('/categorias/3')
  })
})
