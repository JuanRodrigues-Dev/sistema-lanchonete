import type { Pedido } from '../../types/pedido'
import type { AtalhoPeriodoRelatorio } from '../../types/relatorio'

export interface IntervaloDatasFiltro {
  dataInicio: string
  dataFim: string
}

export interface ResumoFinanceiroPagina {
  qtdValidos: number
  qtdCancelados: number
  somaValidos: number
  somaPago: number
  somaEmAberto: number
  somaCancelados: number
}

/**
 * Formata um objeto Date no padrão ISO local YYYY-MM-DD sem deslocamento de fuso UTC.
 */
export function formatarDataIsoLocal(data: Date): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function calcularIntervaloAtalho(
  atalho: Exclude<AtalhoPeriodoRelatorio, 'PERSONALIZADO'>,
  referencia: Date = new Date(),
): IntervaloDatasFiltro {
  if (atalho === 'TUDO') {
    return { dataInicio: '', dataFim: '' }
  }

  const fim = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate())
  const inicio = new Date(fim)

  if (atalho === '7D') {
    inicio.setDate(fim.getDate() - 6)
  } else if (atalho === '30D') {
    inicio.setDate(fim.getDate() - 29)
  }

  return {
    dataInicio: formatarDataIsoLocal(inicio),
    dataFim: formatarDataIsoLocal(fim),
  }
}

export function calcularResumoFinanceiroPagina(pedidos: Pedido[]): ResumoFinanceiroPagina {
  let qtdValidos = 0
  let qtdCancelados = 0
  let somaValidos = 0
  let somaPago = 0
  let somaEmAberto = 0
  let somaCancelados = 0

  for (const pedido of pedidos) {
    const valor = Number(pedido.total) || 0

    if (pedido.status === 'CANCELADO') {
      qtdCancelados++
      somaCancelados += valor
      continue
    }

    qtdValidos++
    somaValidos += valor

    if (pedido.pagamento.status === 'PAGO') {
      somaPago += valor
    } else if (pedido.pagamento.status === 'PENDENTE' || pedido.pagamento.status === 'FIADO') {
      somaEmAberto += valor
    }
  }

  const arredondar = (n: number) => Math.round(n * 100) / 100

  return {
    qtdValidos,
    qtdCancelados,
    somaValidos: arredondar(somaValidos),
    somaPago: arredondar(somaPago),
    somaEmAberto: arredondar(somaEmAberto),
    somaCancelados: arredondar(somaCancelados),
  }
}
