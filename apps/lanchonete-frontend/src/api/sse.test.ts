import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EventoPedidoSse } from '../types/pedido'
import { conectarSseAutenticado, extrairEventosSseDeBuffer } from './sse'
import { clearSession, getAccessToken, saveSession } from './tokenStorage'

function criarStorageMock() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => store.clear(),
  }
}

function criarStreamDeTexto(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk))
      }
    },
  })
}

describe('sse helper + Refresh Token Rotation (RTR)', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', criarStorageMock())
    clearSession()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('extrai frames SSE completos com CRLF, comentarios e preserva sufixo incompleto', () => {
    const parcial1 =
      ': comentario ignorado\r\nevent: conectado\r\ndata: {"canal":"balcao"}\r\n\r\nevent: pedido-atualizado\r\ndata: {"acao":"CRI'
    const r1 = extrairEventosSseDeBuffer(parcial1)

    expect(r1.frames).toEqual([{ evento: 'conectado', dados: '{"canal":"balcao"}' }])
    expect(r1.restante).toContain('event: pedido-atualizado')

    const r2 = extrairEventosSseDeBuffer(r1.restante + 'ADO","pedidoId":10}\n\n')
    expect(r2.frames).toEqual([
      { evento: 'pedido-atualizado', dados: '{"acao":"CRIADO","pedidoId":10}' },
    ])
    expect(r2.restante).toBe('')
  })

  it('renova o access token via RTR ao receber 401 no stream SSE e reconecta com o novo token', async () => {
    saveSession({
      token: 'jwt-expirado',
      refreshToken: 'refresh-valido',
      usuario: { id: 2, nome: 'Balcão', login: 'balcao.demo', papel: 'BALCAO', ativo: true },
    })

    const refreshSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: {
        token: 'jwt-renovado',
        refreshToken: 'refresh-rotacionado',
        usuario: { id: 2, nome: 'Balcão', login: 'balcao.demo', papel: 'BALCAO', ativo: true },
      },
    })

    const eventosRecebidos: EventoPedidoSse[] = []
    let chamadaFetch = 0

    let resolverEventoRecebido: (() => void) | null = null
    const aguardarEvento = new Promise<void>((resolve) => {
      resolverEventoRecebido = resolve
    })

    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      chamadaFetch++
      const headers = init?.headers as Record<string, string>

      if (chamadaFetch === 1) {
        expect(headers.Authorization).toBe('Bearer jwt-expirado')
        return new Response(null, { status: 401 })
      }

      expect(headers.Authorization).toBe('Bearer jwt-renovado')
      const frame =
        'event: conectado\ndata: {"canal":"balcao"}\n\n' +
        'event: pedido-atualizado\ndata: {"acao":"CONFIRMADO","pedidoId":25,"status":"CONFIRMADO","origem":"ONLINE","timestamp":"2026-12-09T20:00:00Z","pedido":{"id":25}}\n\n'

      return new Response(criarStreamDeTexto([frame]), {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })
    }) as unknown as typeof fetch

    const desconectar = conectarSseAutenticado({
      caminho: '/eventos/balcao',
      fetchImpl: fetchMock,
      onPedidoAtualizado: (ev) => {
        eventosRecebidos.push(ev)
        resolverEventoRecebido?.()
      },
    })

    await aguardarEvento
    desconectar()

    expect(refreshSpy).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBe('jwt-renovado')
    expect(eventosRecebidos).toHaveLength(1)
    expect(eventosRecebidos[0].pedidoId).toBe(25)
    expect(eventosRecebidos[0].acao).toBe('CONFIRMADO')
  })

  it('encerra reconexao com status desconectado quando o refresh token falha em 401', async () => {
    saveSession({
      token: 'jwt-expirado',
      refreshToken: 'refresh-revogado',
      usuario: { id: 2, nome: 'Balcão', login: 'balcao.demo', papel: 'BALCAO', ativo: true },
    })

    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('Refresh inválido'))

    const statusHistorico: string[] = []
    let resolverDesconectado: (() => void) | null = null
    const aguardarDesconectado = new Promise<void>((resolve) => {
      resolverDesconectado = resolve
    })

    const fetchMock = vi.fn(async () => new Response(null, { status: 401 })) as unknown as typeof fetch

    const desconectar = conectarSseAutenticado({
      caminho: '/eventos/cozinha',
      fetchImpl: fetchMock,
      onPedidoAtualizado: () => {},
      onStatusChange: (st) => {
        statusHistorico.push(st)
        if (st === 'desconectado') resolverDesconectado?.()
      },
    })

    await aguardarDesconectado
    desconectar()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(statusHistorico).toContain('desconectado')
  })
})
