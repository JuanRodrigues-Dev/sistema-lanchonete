import type { Pedido } from './pedido'

export type AtalhoPeriodoRelatorio = 'HOJE' | '7D' | '30D' | 'TUDO' | 'PERSONALIZADO'

export interface ItemDistribuicaoRelatorio {
  chave: string
  rotulo: string
  quantidade: number
  valorTotal: number
  percentualPedidos: number
}

export interface RelatorioVendas {
  dataInicio?: string | null
  dataFim?: string | null
  totalPedidos: number
  pedidosValidos: number
  pedidosPagos: number
  pedidosPendentes: number
  pedidosFiado: number
  pedidosCancelados: number
  faturamentoPago: number
  ticketMedio: number
  valorPendente: number
  valorFiado: number
  valorCancelado: number
  distribuicaoPorConsumo: ItemDistribuicaoRelatorio[]
  distribuicaoPorPagamento: ItemDistribuicaoRelatorio[]
  ultimosPedidos: Pedido[]
}
