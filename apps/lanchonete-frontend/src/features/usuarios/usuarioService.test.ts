import { describe, expect, it, vi } from 'vitest'
import { http } from '../../api/http'
import { atualizarUsuario, criarUsuario, listarUsuariosAdmin } from './usuarioService'

vi.mock('../../api/http', () => ({
  http: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}))

const usuario = {
  id: 1,
  nome: 'Ana',
  login: 'ana',
  papel: 'ATENDENTE' as const,
  ativo: true,
  criadoEm: '2026-12-10T10:00:00Z',
}

describe('usuarioService', () => {
  it('lista usuários pelo endpoint administrativo', async () => {
    vi.mocked(http.get).mockResolvedValueOnce({ data: [usuario] })
    await expect(listarUsuariosAdmin()).resolves.toEqual([usuario])
    expect(http.get).toHaveBeenCalledWith('/auth/usuarios')
  })

  it('cria usuário com o DTO real', async () => {
    const payload = { nome: 'Ana', login: 'ana', senha: 'segredo', papel: 'ATENDENTE' as const }
    vi.mocked(http.post).mockResolvedValueOnce({ data: usuario })
    await expect(criarUsuario(payload)).resolves.toEqual(usuario)
    expect(http.post).toHaveBeenCalledWith('/auth/usuarios', payload)
  })

  it('atualiza usuário pelo endpoint PATCH', async () => {
    const payload = { ativo: false }
    vi.mocked(http.patch).mockResolvedValueOnce({ data: { ...usuario, ativo: false } })
    await expect(atualizarUsuario(1, payload)).resolves.toEqual({ ...usuario, ativo: false })
    expect(http.patch).toHaveBeenCalledWith('/auth/usuarios/1', payload)
  })
})
