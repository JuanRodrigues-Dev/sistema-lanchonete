import type { EventoPedidoSse } from '../types/pedido'
import { renovarAccessToken } from './http'
import { getAccessToken } from './tokenStorage'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'
const ATRASO_INICIAL_MS = 1500
const ATRASO_MAXIMO_MS = 15000

export type StatusConexaoSse = 'conectando' | 'conectado' | 'reconectando' | 'desconectado' | 'erro'

export interface FrameSse {
  evento: string
  dados: string
}

export interface OpcoesSseAutenticado {
  caminho: '/eventos/balcao' | '/eventos/cozinha'
  onPedidoAtualizado: (evento: EventoPedidoSse) => void
  onStatusChange?: (status: StatusConexaoSse) => void
  fetchImpl?: typeof fetch
}

export interface OpcoesSsePedidoCliente {
  pedidoId: number
  telefoneDigitos: string
  onPedidoAtualizado: (evento: EventoPedidoSse) => void
  onStatusChange?: (status: StatusConexaoSse) => void
}

/**
 * Extrai frames SSE completos (separados por linha em branco) de um buffer acumulado,
 * preservando qualquer trecho final incompleto para o próximo chunk de rede.
 */
export function extrairEventosSseDeBuffer(bufferAcumulado: string): {
  frames: FrameSse[]
  restante: string
} {
  const normalizado = bufferAcumulado.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const blocos = normalizado.split('\n\n')
  const restante = blocos.pop() ?? ''
  const frames: FrameSse[] = []

  for (const bloco of blocos) {
    const limpo = bloco.trim()
    if (!limpo) continue

    let evento = 'message'
    const linhasDados: string[] = []

    for (const linha of bloco.split('\n')) {
      if (!linha || linha.startsWith(':')) continue
      if (linha.startsWith('event:')) {
        evento = linha.slice('event:'.length).trim() || 'message'
      } else if (linha.startsWith('data:')) {
        const valor = linha.slice('data:'.length)
        linhasDados.push(valor.startsWith(' ') ? valor.slice(1) : valor)
      }
    }

    if (linhasDados.length > 0) {
      frames.push({
        evento,
        dados: linhasDados.join('\n'),
      })
    }
  }

  return { frames, restante }
}

/**
 * Conecta a um canal SSE protegido por JWT (Balcão ou Cozinha) usando fetch + ReadableStream.
 * Em caso de expiração do access token (401), executa Refresh Token Rotation automaticamente
 * antes de reconectar.
 */
export function conectarSseAutenticado({
  caminho,
  onPedidoAtualizado,
  onStatusChange,
  fetchImpl = fetch,
}: OpcoesSseAutenticado): () => void {
  let cancelado = false
  let abortController: AbortController | null = null
  let timerReconexao: ReturnType<typeof setTimeout> | null = null
  let atrasoAtual = ATRASO_INICIAL_MS

  function agendarReconexao() {
    if (cancelado) return
    onStatusChange?.('reconectando')
    const espera = atrasoAtual
    atrasoAtual = Math.min(atrasoAtual * 2, ATRASO_MAXIMO_MS)
    timerReconexao = setTimeout(() => {
      void iniciarLoop()
    }, espera)
  }

  async function iniciarLoop() {
    if (cancelado) return
    onStatusChange?.('conectando')

    let token = getAccessToken()
    if (!token) {
      token = await renovarAccessToken()
      if (!token || cancelado) {
        onStatusChange?.('desconectado')
        return
      }
    }

    abortController = new AbortController()

    try {
      const resposta = await fetchImpl(`${API_BASE_URL}${caminho}`, {
        method: 'GET',
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
          'X-API-Version': '1',
        },
        signal: abortController.signal,
      })

      if (cancelado) return

      if (resposta.status === 401) {
        const novoToken = await renovarAccessToken()
        if (!novoToken || cancelado) {
          onStatusChange?.('desconectado')
          return
        }
        atrasoAtual = ATRASO_INICIAL_MS
        void iniciarLoop()
        return
      }

      if (resposta.status === 403) {
        onStatusChange?.('erro')
        return
      }

      if (!resposta.ok || !resposta.body) {
        agendarReconexao()
        return
      }

      atrasoAtual = ATRASO_INICIAL_MS
      onStatusChange?.('conectado')

      const leitor = resposta.body.getReader()
      const decodificador = new TextDecoder()
      let buffer = ''

      while (!cancelado) {
        const { done, value } = await leitor.read()
        if (done) break

        buffer += decodificador.decode(value, { stream: true })
        const extraido = extrairEventosSseDeBuffer(buffer)
        buffer = extraido.restante

        for (const frame of extraido.frames) {
          if (frame.evento === 'conectado') {
            onStatusChange?.('conectado')
          } else if (frame.evento === 'pedido-atualizado') {
            try {
              const payload = JSON.parse(frame.dados) as EventoPedidoSse
              onPedidoAtualizado(payload)
            } catch {
              // Ignora frame malformado sem derrubar o stream
            }
          }
        }
      }

      if (!cancelado) {
        agendarReconexao()
      }
    } catch {
      if (!cancelado) {
        agendarReconexao()
      }
    }
  }

  void iniciarLoop()

  return () => {
    cancelado = true
    if (timerReconexao !== null) {
      clearTimeout(timerReconexao)
    }
    abortController?.abort()
  }
}

/**
 * Conecta ao canal SSE público de acompanhamento de um pedido do cliente
 * (/eventos/pedidos/{id}?telefone=...).
 */
export function conectarSsePedidoCliente({
  pedidoId,
  telefoneDigitos,
  onPedidoAtualizado,
  onStatusChange,
}: OpcoesSsePedidoCliente): () => void {
  onStatusChange?.('conectando')

  const url = `${API_BASE_URL}/eventos/pedidos/${pedidoId}?telefone=${encodeURIComponent(telefoneDigitos)}`
  const eventSource = new EventSource(url)

  eventSource.onopen = () => {
    onStatusChange?.('conectado')
  }

  eventSource.addEventListener('conectado', () => {
    onStatusChange?.('conectado')
  })

  eventSource.addEventListener('pedido-atualizado', (event) => {
    if (!(event instanceof MessageEvent) || typeof event.data !== 'string') return
    try {
      const payload = JSON.parse(event.data) as EventoPedidoSse
      onPedidoAtualizado(payload)
    } catch {
      // Ignora payload inválido
    }
  })

  eventSource.onerror = () => {
    if (eventSource.readyState === EventSource.CLOSED) {
      onStatusChange?.('desconectado')
    } else {
      onStatusChange?.('reconectando')
    }
  }

  return () => {
    eventSource.close()
  }
}
