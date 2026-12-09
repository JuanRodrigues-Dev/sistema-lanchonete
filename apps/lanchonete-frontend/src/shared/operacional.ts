import { useEffect, useState } from 'react'
import type { Pedido, StatusPedido } from '../types/pedido'
import { extrairDigitosTelefone } from './telefone'

const CHAVE_SOM_SILENCIADO = 'lanchonete:som_silenciado'

export type NivelEspera = 'normal' | 'atencao' | 'critico'

export interface InfoEsperaPedido {
  minutos: number
  rotulo: string
  nivel: NivelEspera
}

export interface AcaoPosConclusao {
  proximoStatus: StatusPedido
  rotuloBotao: string
}

/**
 * Calcula o tempo decorrido de espera em minutos e classifica a criticidade:
 * - normal: <= 15 min
 * - atencao: > 15 min (amarelo)
 * - critico: > 25 min (vermelho)
 */
export function calcularEsperaPedido(
  isoReferencia: string | null | undefined,
  agoraMs: number,
): InfoEsperaPedido {
  if (!isoReferencia) {
    return { minutos: 0, rotulo: 'agora', nivel: 'normal' }
  }
  const inicioMs = new Date(isoReferencia).getTime()
  if (Number.isNaN(inicioMs)) {
    return { minutos: 0, rotulo: 'agora', nivel: 'normal' }
  }

  const diffMin = Math.max(0, Math.floor((agoraMs - inicioMs) / 60_000))
  const nivel: NivelEspera = diffMin > 25 ? 'critico' : diffMin > 15 ? 'atencao' : 'normal'

  if (diffMin === 0) {
    return { minutos: 0, rotulo: 'agora', nivel }
  }
  if (diffMin < 60) {
    return { minutos: diffMin, rotulo: `há ${diffMin} min`, nivel }
  }

  const horas = Math.floor(diffMin / 60)
  const resto = diffMin % 60
  const rotulo = resto > 0 ? `há ${horas}h ${resto}m` : `há ${horas}h`
  return { minutos: diffMin, rotulo, nivel }
}

/**
 * Hook puro de relógio que atualiza o timestamp de referência periodicamente
 * sem chamar funções impuras durante o render.
 */
export function useRelogioMinutos(intervaloMs = 30_000): number {
  const [agoraMs, setAgoraMs] = useState<number>(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => {
      setAgoraMs(Date.now())
    }, intervaloMs)
    return () => window.clearInterval(id)
  }, [intervaloMs])

  return agoraMs
}

export function lerAlertaSilenciado(): boolean {
  try {
    return localStorage.getItem(CHAVE_SOM_SILENCIADO) === '1'
  } catch {
    return false
  }
}

export function salvarAlertaSilenciado(silenciado: boolean): void {
  try {
    if (silenciado) {
      localStorage.setItem(CHAVE_SOM_SILENCIADO, '1')
    } else {
      localStorage.removeItem(CHAVE_SOM_SILENCIADO)
    }
  } catch {
    // Ignora falha de storage em modo restrito
  }
}

/**
 * Emite um alerta sonoro discreto em duas notas usando a Web Audio API nativa.
 */
export function tocarAlertaSonoro(tipo: 'balcao' | 'cozinha'): void {
  if (typeof window === 'undefined') return
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return

  try {
    const ctx = new AudioCtx()
    const inicio = ctx.currentTime
    const notas = tipo === 'balcao' ? [523.25, 783.99] : [659.25, 880]

    notas.forEach((frequencia, indice) => {
      const osc = ctx.createOscillator()
      const ganho = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(frequencia, inicio + indice * 0.14)

      ganho.gain.setValueAtTime(0.001, inicio + indice * 0.14)
      ganho.gain.exponentialRampToValueAtTime(0.16, inicio + indice * 0.14 + 0.02)
      ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + indice * 0.14 + 0.28)

      osc.connect(ganho)
      ganho.connect(ctx.destination)

      osc.start(inicio + indice * 0.14)
      osc.stop(inicio + indice * 0.14 + 0.3)
    })

    window.setTimeout(() => {
      void ctx.close().catch(() => {})
    }, 900)
  } catch {
    // Bloqueio de autoplay do navegador até primeira interação do operador
  }
}

/**
 * Gera link wa.me pré-preenchido caso o cliente possua telefone real válido (ignora placeholders PRES-*).
 */
export function gerarLinkWhatsAppCliente(pedido: Pick<Pedido, 'id' | 'cliente'>): string | null {
  const telefoneBruto = pedido.cliente.telefone ?? ''
  if (telefoneBruto.startsWith('PRES-')) return null

  const digitos = extrairDigitosTelefone(telefoneBruto)
  if (digitos.length < 10 || digitos.length > 15) return null

  const numeroComDdi = digitos.length <= 11 ? `55${digitos}` : digitos
  const texto = `Olá, ${pedido.cliente.nome}! Aqui é da Explosão de Sabor sobre o seu pedido #${pedido.id}.`
  return `https://wa.me/${numeroComDdi}?text=${encodeURIComponent(texto)}`
}

export function obterProximaAcaoPosConclusao(
  pedido: Pick<Pedido, 'formaConsumo' | 'status'>,
): AcaoPosConclusao | null {
  if (pedido.formaConsumo === 'ENTREGA') {
    if (pedido.status === 'CONCLUIDO') {
      return { proximoStatus: 'SAIU_PARA_ENTREGA', rotuloBotao: 'Despachar entrega' }
    }
    if (pedido.status === 'SAIU_PARA_ENTREGA') {
      return { proximoStatus: 'ENTREGUE', rotuloBotao: 'Confirmar entrega' }
    }
    return null
  }

  if (pedido.formaConsumo === 'RETIRADA') {
    if (pedido.status === 'CONCLUIDO') {
      return { proximoStatus: 'AGUARDANDO_RETIRADA', rotuloBotao: 'Chamar p/ retirada' }
    }
    if (pedido.status === 'AGUARDANDO_RETIRADA') {
      return { proximoStatus: 'RETIRADO', rotuloBotao: 'Confirmar retirada' }
    }
    return null
  }

  if (pedido.formaConsumo === 'LOCAL' && pedido.status === 'CONCLUIDO') {
    return { proximoStatus: 'SERVIDO', rotuloBotao: 'Marcar como servido' }
  }

  return null
}

export function podeCancelarInternamente(status: StatusPedido): boolean {
  return (
    status === 'NOVO_PEDIDO' ||
    status === 'AGUARDANDO_CONFIRMACAO' ||
    status === 'CONFIRMADO' ||
    status === 'EM_PREPARO'
  )
}

export function isPedidoEmAndamento(status: StatusPedido): boolean {
  return (
    status !== 'ENTREGUE' &&
    status !== 'RETIRADO' &&
    status !== 'SERVIDO' &&
    status !== 'CANCELADO'
  )
}

export function mesclarPedidoNaLista(listaAtual: Pedido[], atualizado: Pedido): Pedido[] {
  const indice = listaAtual.findIndex((item) => item.id === atualizado.id)
  if (indice === -1) {
    return [atualizado, ...listaAtual]
  }
  const copia = [...listaAtual]
  copia[indice] = atualizado
  return copia
}
