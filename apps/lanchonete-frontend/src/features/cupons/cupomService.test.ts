import { describe, expect, it, vi } from 'vitest'
import { http } from '../../api/http'
import {
  alterarStatusCupom,
  atualizarCupom,
  buscarCupomAdmin,
  criarCupom,
  listarCuponsAdmin,
} from './cupomService'

vi.mock('../../api/http', () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
  },
}))

const cupom = {
  id: 1,
  codigo: 'DEMO10',
  tipoDesconto: 'PERCENTUAL' as const,
  valorDesconto: 10,
  dataInicio: '2026-12-01',
  dataValidade: '2026-12-31',
  valorMinimoPedido: 50,
  status: 'ATIVO' as const,
}

const payload = {
  codigo: 'DEMO10',
  tipoDesconto: 'PERCENTUAL' as const,
  valorDesconto: 10,
  dataInicio: '2026-12-01',
  dataValidade: '2026-12-31',
  valorMinimoPedido: 50,
}

describe('cupomService', () => {
  it('lista cupons pelo endpoint administrativo', async () => {
    vi.mocked(http.get).mockResolvedValueOnce({ data: [cupom] })

    await expect(listarCuponsAdmin()).resolves.toEqual([cupom])
    expect(http.get).toHaveBeenCalledWith('/cupons')
  })

  it('busca cupom pelo id', async () => {
    vi.mocked(http.get).mockResolvedValueOnce({ data: cupom })

    await expect(buscarCupomAdmin(1)).resolves.toEqual(cupom)
    expect(http.get).toHaveBeenCalledWith('/cupons/1')
  })

  it('cria cupom com o DTO real', async () => {
    vi.mocked(http.post).mockResolvedValueOnce({ data: cupom })

    await expect(criarCupom(payload)).resolves.toEqual(cupom)
    expect(http.post).toHaveBeenCalledWith('/cupons', payload)
  })

  it('atualiza cupom pelo id', async () => {
    vi.mocked(http.put).mockResolvedValueOnce({ data: cupom })

    await expect(atualizarCupom(1, payload)).resolves.toEqual(cupom)
    expect(http.put).toHaveBeenCalledWith('/cupons/1', payload)
  })

  it('altera o status do cupom pelo endpoint específico', async () => {
    const inativo = { ...cupom, status: 'INATIVO' as const }
    vi.mocked(http.patch).mockResolvedValueOnce({ data: inativo })

    await expect(alterarStatusCupom(1, { status: 'INATIVO' })).resolves.toEqual(inativo)
    expect(http.patch).toHaveBeenCalledWith('/cupons/1/status', { status: 'INATIVO' })
  })
})
