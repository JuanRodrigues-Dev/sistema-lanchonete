import { afterEach, describe, expect, it, vi } from 'vitest'
import { http } from '../../api/http'
import type { Pedido } from '../../types/pedido'
import { consultarRelatorioVendas } from './relatorioService'
import {
  calcularIntervaloAtalho,
  calcularResumoFinanceiroPagina,
  formatarDataIsoLocal,
} from './relatorioUtils'

describe('relatorioUtils e relatorioService', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('calcula intervalos de datas locais para HOJE, 7D, 30D e TUDO sem erro de fuso', () => {
    const ref = new Date(2026, 11, 11, 22, 30, 0) // 11/12/2026

    expect(formatarDataIsoLocal(ref)).toBe('2026-12-11')
    expect(calcularIntervaloAtalho('HOJE', ref)).toEqual({
      dataInicio: '2026-12-11',
      dataFim: '2026-12-11',
    })
    expect(calcularIntervaloAtalho('7D', ref)).toEqual({
      dataInicio: '2026-12-05',
      dataFim: '2026-12-11',
    })
    expect(calcularIntervaloAtalho('30D', ref)).toEqual({
      dataInicio: '2026-11-12',
      dataFim: '2026-12-11',
    })
    expect(calcularIntervaloAtalho('TUDO', ref)).toEqual({
      dataInicio: '',
      dataFim: '',
    })
  })

  it('calcula o resumo financeiro da pagina separando validos, pagos, em aberto e cancelados', () => {
    const pedidos = [
      { id: 1, status: 'ENTREGUE', total: 45.5, pagamento: { status: 'PAGO' } },
      { id: 2, status: 'EM_PREPARO', total: 30.0, pagamento: { status: 'PENDENTE' } },
      { id: 3, status: 'SERVIDO', total: 24.5, pagamento: { status: 'FIADO' } },
      { id: 4, status: 'CANCELADO', total: 60.0, pagamento: { status: 'CANCELADO' } },
    ] as Pedido[]

    expect(calcularResumoFinanceiroPagina(pedidos)).toEqual({
      qtdValidos: 3,
      qtdCancelados: 1,
      somaValidos: 100,
      somaPago: 45.5,
      somaEmAberto: 54.5,
      somaCancelados: 60,
    })
  })

  it('envia parametros dataInicio e dataFim opcionais para GET /relatorios', async () => {
    const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({
      data: { totalPedidos: 10 },
    })

    await consultarRelatorioVendas('2026-12-01', '2026-12-11')
    expect(spy).toHaveBeenCalledWith('/relatorios', {
      params: { dataInicio: '2026-12-01', dataFim: '2026-12-11' },
    })
  })
})
