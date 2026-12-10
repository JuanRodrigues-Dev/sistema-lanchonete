import { describe, expect, it, vi } from 'vitest'
import { http } from '../../api/http'
import { atualizarConfiguracaoLoja } from './configuracaoLojaService'

vi.mock('../../api/http', () => ({ http: { put: vi.fn() } }))

describe('configuracaoLojaService', () => {
  it('atualiza configurações pelo endpoint administrativo', async () => {
    const payload = {
      lojaAberta: true,
      taxaEntregaPadrao: 6.5,
      tempoEstimadoMinutos: 45,
      whatsappLoja: '5585999999999',
    }
    const resposta = { ...payload, atualizadoEm: '2026-12-10T10:00:00Z' }
    vi.mocked(http.put).mockResolvedValueOnce({ data: resposta })
    await expect(atualizarConfiguracaoLoja(payload)).resolves.toEqual(resposta)
    expect(http.put).toHaveBeenCalledWith('/configuracoes', payload)
  })
})
