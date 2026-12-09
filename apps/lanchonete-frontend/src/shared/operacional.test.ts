import { describe, expect, it } from 'vitest'
import type { Pedido } from '../types/pedido'
import {
  calcularEsperaPedido,
  gerarLinkWhatsAppCliente,
  mesclarPedidoNaLista,
  obterProximaAcaoPosConclusao,
  sincronizarFilaCozinha,
} from './operacional'

describe('utilitarios operacionais do balcao e cozinha', () => {
  it('classifica o tempo de espera nos limiares normal (<=15m), atencao (>15m) e critico (>25m)', () => {
    const base = new Date('2026-12-09T20:00:00Z').getTime()

    expect(calcularEsperaPedido('2026-12-09T20:00:10Z', base)).toEqual({
      minutos: 0,
      rotulo: 'agora',
      nivel: 'normal',
    })

    expect(calcularEsperaPedido('2026-12-09T20:00:00Z', base + 15 * 60_000)).toEqual({
      minutos: 15,
      rotulo: 'há 15 min',
      nivel: 'normal',
    })

    expect(calcularEsperaPedido('2026-12-09T20:00:00Z', base + 16 * 60_000)).toEqual({
      minutos: 16,
      rotulo: 'há 16 min',
      nivel: 'atencao',
    })

    expect(calcularEsperaPedido('2026-12-09T20:00:00Z', base + 26 * 60_000)).toEqual({
      minutos: 26,
      rotulo: 'há 26 min',
      nivel: 'critico',
    })
  })

  it('gera link WhatsApp para telefone real e retorna null para placeholder presencial PRES-*', () => {
    const online = {
      id: 42,
      cliente: { id: 1, nome: 'Ana Clara', telefone: '83988887777' },
    }
    const link = gerarLinkWhatsAppCliente(online)
    expect(link).toContain('https://wa.me/5583988887777?text=')
    expect(decodeURIComponent(link ?? '')).toContain('pedido #42')

    const presencialSemTel = {
      id: 43,
      cliente: { id: 2, nome: 'Mesa 3', telefone: 'PRES-A1B2C3D4E5F6' },
    }
    expect(gerarLinkWhatsAppCliente(presencialSemTel)).toBeNull()
  })

  it('determina corretamente o proximo status pos-conclusao por forma de consumo', () => {
    expect(
      obterProximaAcaoPosConclusao({ formaConsumo: 'ENTREGA', status: 'CONCLUIDO' })?.proximoStatus,
    ).toBe('SAIU_PARA_ENTREGA')
    expect(
      obterProximaAcaoPosConclusao({ formaConsumo: 'ENTREGA', status: 'SAIU_PARA_ENTREGA' })
        ?.proximoStatus,
    ).toBe('ENTREGUE')
    expect(
      obterProximaAcaoPosConclusao({ formaConsumo: 'RETIRADA', status: 'CONCLUIDO' })
        ?.proximoStatus,
    ).toBe('AGUARDANDO_RETIRADA')
    expect(
      obterProximaAcaoPosConclusao({ formaConsumo: 'LOCAL', status: 'CONCLUIDO' })?.proximoStatus,
    ).toBe('SERVIDO')
    expect(obterProximaAcaoPosConclusao({ formaConsumo: 'LOCAL', status: 'SERVIDO' })).toBeNull()
  })

  it('mescla pedido atualizado na lista ou insere novo pedido no topo', () => {
    const p1 = { id: 1, status: 'NOVO_PEDIDO' } as Pedido
    const p2 = { id: 2, status: 'CONFIRMADO' } as Pedido

    const comNovo = mesclarPedidoNaLista([p1], p2)
    expect(comNovo.map((p) => p.id)).toEqual([2, 1])

    const atualizado = mesclarPedidoNaLista(comNovo, { id: 1, status: 'CONFIRMADO' } as Pedido)
    expect(atualizado.map((p) => p.status)).toEqual(['CONFIRMADO', 'CONFIRMADO'])
  })

  it('sincroniza a fila da cozinha em ordem FIFO de chegada (RN03) e remove ao concluir/cancelar', () => {
    const presencialSemChegada = {
      id: 10,
      status: 'CONFIRMADO',
      horaChegadaCozinha: null,
    } as Pedido

    // Pedido presencial ainda não encaminhado não entra na fila
    expect(sincronizarFilaCozinha([], presencialSemChegada)).toEqual({
      fila: [],
      entrouNovoNaFila: false,
    })

    const pMaisTarde = {
      id: 11,
      status: 'CONFIRMADO',
      horaChegadaCozinha: '2026-12-09T20:10:00Z',
    } as Pedido
    const pMaisCedo = {
      id: 12,
      status: 'CONFIRMADO',
      horaChegadaCozinha: '2026-12-09T20:03:00Z',
    } as Pedido

    const r1 = sincronizarFilaCozinha([], pMaisTarde)
    expect(r1.entrouNovoNaFila).toBe(true)

    const r2 = sincronizarFilaCozinha(r1.fila, pMaisCedo)
    expect(r2.entrouNovoNaFila).toBe(true)
    expect(r2.fila.map((p) => p.id)).toEqual([12, 11])

    // Iniciar preparo de um pedido já presente não sinaliza novo pedido
    const r3 = sincronizarFilaCozinha(r2.fila, { ...pMaisCedo, status: 'EM_PREPARO' })
    expect(r3.entrouNovoNaFila).toBe(false)
    expect(r3.fila[0].status).toBe('EM_PREPARO')

    // Concluir pedido remove imediatamente da fila
    const r4 = sincronizarFilaCozinha(r3.fila, { ...pMaisCedo, status: 'CONCLUIDO' })
    expect(r4.fila.map((p) => p.id)).toEqual([11])
  })
})
