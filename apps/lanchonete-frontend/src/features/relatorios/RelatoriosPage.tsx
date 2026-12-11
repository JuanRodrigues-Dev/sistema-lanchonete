import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Ban,
  BarChart3,
  Calendar,
  Clock,
  CreditCard,
  DollarSign,
  Eye,
  HandCoins,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { BadgeStatus } from '../../shared/BadgeStatus'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Skeleton } from '../../shared/feedback/Skeleton'
import type { Pedido } from '../../types/pedido'
import type {
  AtalhoPeriodoRelatorio,
  ItemDistribuicaoRelatorio,
  RelatorioVendas,
} from '../../types/relatorio'
import { PedidoDetalhesModal } from '../pedidos/PedidoDetalhesModal'
import { consultarRelatorioVendas } from './relatorioService'
import { calcularIntervaloAtalho } from './relatorioUtils'

const FORMATADOR_MOEDA = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const FORMATADOR_DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

function formatarMoeda(valor: number): string {
  return FORMATADOR_MOEDA.format(Number(valor) || 0)
}

function formatarDataHora(iso?: string | null): string {
  if (!iso) return '—'
  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? '—' : FORMATADOR_DATA_HORA.format(data)
}

const CORES_BARRA_CONSUMO: Record<string, string> = {
  ENTREGA: 'bg-brand-600',
  RETIRADA: 'bg-cheddar-500',
  LOCAL: 'bg-brasa-500',
}

const CORES_BARRA_PAGAMENTO: Record<string, string> = {
  PIX: 'bg-alface-600',
  CARTAO: 'bg-brand-600',
  DINHEIRO: 'bg-cheddar-500',
}

function CardDistribuicao({
  titulo,
  subtitulo,
  itens,
  mapaCores,
}: {
  titulo: string
  subtitulo: string
  itens: ItemDistribuicaoRelatorio[]
  mapaCores: Record<string, string>
}) {
  return (
    <section className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-xs sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-extrabold text-ink-900">{titulo}</h2>
        <p className="text-xs text-ink-500">{subtitulo}</p>
      </div>

      <div className="space-y-4">
        {itens.map((item) => {
          const pct = Math.min(100, Math.max(0, Number(item.percentualPedidos) || 0))
          const corBarra = mapaCores[item.chave] ?? 'bg-brand-600'

          return (
            <div key={item.chave} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-extrabold text-ink-900">{item.rotulo}</span>
                <span className="font-semibold text-ink-600">
                  <strong className="text-ink-900">{item.quantidade}</strong> ped. ({pct.toFixed(1)}
                  %) • <strong className="text-ink-900">{formatarMoeda(item.valorTotal)}</strong>
                </span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-surface-bg ring-1 ring-surface-border ring-inset">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${corBarra}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default function RelatoriosPage() {
  const [atalhoAtivo, setAtalhoAtivo] = useState<AtalhoPeriodoRelatorio>('30D')
  const [intervaloInput, setIntervaloInput] = useState(() => calcularIntervaloAtalho('30D'))
  const [filtroAplicado, setFiltroAplicado] = useState(() => calcularIntervaloAtalho('30D'))

  const [relatorio, setRelatorio] = useState<RelatorioVendas | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [chaveRecarga, setChaveRecarga] = useState(0)
  const [pedidoDetalhes, setPedidoDetalhes] = useState<Pedido | null>(null)

  useEffect(() => {
    let ativo = true
    consultarRelatorioVendas(
      filtroAplicado.dataInicio || undefined,
      filtroAplicado.dataFim || undefined,
    )
      .then((dados) => {
        if (!ativo) return
        setRelatorio(dados)
        setErro(null)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Não foi possível carregar o relatório de vendas.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [filtroAplicado.dataInicio, filtroAplicado.dataFim, chaveRecarga])

  function selecionarAtalho(novo: Exclude<AtalhoPeriodoRelatorio, 'PERSONALIZADO'>) {
    const intervalo = calcularIntervaloAtalho(novo)
    setAtalhoAtivo(novo)
    setIntervaloInput(intervalo)
    setErro(null)
    setCarregando(true)
    setFiltroAplicado(intervalo)
  }

  function handleAplicarDatas(event: FormEvent) {
    event.preventDefault()
    if (
      intervaloInput.dataInicio &&
      intervaloInput.dataFim &&
      intervaloInput.dataFim < intervaloInput.dataInicio
    ) {
      setErro('A data final não pode ser anterior à data inicial.')
      return
    }
    setAtalhoAtivo('PERSONALIZADO')
    setErro(null)
    setCarregando(true)
    setFiltroAplicado({ ...intervaloInput })
  }

  function recarregar() {
    setCarregando(true)
    setChaveRecarga((atual) => atual + 1)
  }

  const atalhos: Array<{
    id: Exclude<AtalhoPeriodoRelatorio, 'PERSONALIZADO'>
    rotulo: string
  }> = [
    { id: 'HOJE', rotulo: 'Hoje' },
    { id: '7D', rotulo: '7 dias' },
    { id: '30D', rotulo: '30 dias' },
    { id: 'TUDO', rotulo: 'Tudo' },
  ]

  return (
    <div className="space-y-6">
      {/* Barra de Período: Atalhos Rápidos + Intervalo Personalizado */}
      <section className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <span className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-ink-500 uppercase">
              <Calendar className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              Período de análise
            </span>
            <div className="flex flex-wrap gap-2">
              {atalhos.map((item) => {
                const ativo = atalhoAtivo === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selecionarAtalho(item.id)}
                    className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                      ativo
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'border border-surface-border bg-surface-bg text-ink-700 hover:border-brand-600 hover:text-brand-600'
                    }`}
                  >
                    {item.rotulo}
                  </button>
                )
              })}
            </div>
          </div>

          <form
            onSubmit={handleAplicarDatas}
            className="flex flex-wrap items-end gap-2.5"
          >
            <div>
              <label
                htmlFor="rel-data-inicio"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Data inicial
              </label>
              <input
                id="rel-data-inicio"
                type="date"
                value={intervaloInput.dataInicio}
                onChange={(e) =>
                  setIntervaloInput((atual) => ({ ...atual, dataInicio: e.target.value }))
                }
                className="rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
              />
            </div>

            <div>
              <label
                htmlFor="rel-data-fim"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Data final
              </label>
              <input
                id="rel-data-fim"
                type="date"
                value={intervaloInput.dataFim}
                onChange={(e) =>
                  setIntervaloInput((atual) => ({ ...atual, dataFim: e.target.value }))
                }
                className="rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
              />
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="cursor-pointer rounded-xl bg-brand-950 px-4 py-2 text-xs font-extrabold text-cheddar-400 transition hover:bg-ink-900 disabled:opacity-50"
            >
              Aplicar filtro
            </button>

            <button
              type="button"
              onClick={recarregar}
              disabled={carregando}
              title="Atualizar indicadores"
              aria-label="Atualizar indicadores"
              className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg p-2 text-ink-600 transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </form>
        </div>
      </section>

      {erro && <AlertMessage tipo="erro" mensagem={erro} />}

      {carregando && !relatorio ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Skeleton key={n} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-56 w-full rounded-2xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
          </div>
        </div>
      ) : (
        relatorio && (
          <>
            {/* Cards de KPIs Financeiros e Operacionais */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <div className="rounded-2xl border border-alface-600/25 bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-500">Faturamento Pago</span>
                  <span className="rounded-xl bg-alface-100 p-2.5 text-alface-700">
                    <DollarSign className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black text-alface-700">
                  {formatarMoeda(relatorio.faturamentoPago)}
                </p>
                <p className="mt-1 text-xs font-medium text-ink-500">
                  {relatorio.pedidosPagos}{' '}
                  {relatorio.pedidosPagos === 1 ? 'pedido quitado' : 'pedidos quitados'}
                </p>
              </div>

              <div className="rounded-2xl border border-cheddar-500/40 bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-500">Ticket Médio (Pagos)</span>
                  <span className="rounded-xl bg-cheddar-100 p-2.5 text-ink-900">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black text-ink-900">
                  {formatarMoeda(relatorio.ticketMedio)}
                </p>
                <p className="mt-1 text-xs font-medium text-ink-500">
                  Média por venda efetivamente recebida
                </p>
              </div>

              <div className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-500">Volume de Pedidos</span>
                  <span className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black text-ink-900">
                  {relatorio.pedidosValidos}{' '}
                  <span className="text-sm font-bold text-ink-400">
                    válidos / {relatorio.totalPedidos} total
                  </span>
                </p>
                <p className="mt-1 text-xs font-medium text-ink-500">
                  Excluindo cancelamentos nas distribuições
                </p>
              </div>

              <div className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-500">Pagamento Pendente</span>
                  <span className="rounded-xl bg-brasa-100 p-2.5 text-brasa-600">
                    <HandCoins className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black text-brasa-600">
                  {formatarMoeda(relatorio.valorPendente)}
                </p>
                <p className="mt-1 text-xs font-medium text-ink-500">
                  {relatorio.pedidosPendentes} em aberto aguardando baixa
                </p>
              </div>

              <div className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-500">Registrado em Fiado</span>
                  <span className="rounded-xl bg-sky-100 p-2.5 text-sky-800">
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black text-sky-800">
                  {formatarMoeda(relatorio.valorFiado)}
                </p>
                <p className="mt-1 text-xs font-medium text-ink-500">
                  {relatorio.pedidosFiado}{' '}
                  {relatorio.pedidosFiado === 1 ? 'conta pendente' : 'contas pendentes'} de quitação
                </p>
              </div>

              <div className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-500">Pedidos Cancelados</span>
                  <span className="rounded-xl bg-brand-50 p-2.5 text-brand-700">
                    <Ban className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black text-brand-700">
                  {relatorio.pedidosCancelados}{' '}
                  <span className="text-sm font-bold text-ink-500">
                    ({formatarMoeda(relatorio.valorCancelado)})
                  </span>
                </p>
                <p className="mt-1 text-xs font-medium text-ink-500">
                  Cancelados pelo cliente ou equipe
                </p>
              </div>
            </div>

            {/* Gráficos de Barras Horizontais: Consumo e Pagamento */}
            <div className="grid gap-6 lg:grid-cols-2">
              <CardDistribuicao
                titulo="Distribuição por Modalidade de Consumo"
                subtitulo="Participação sobre os pedidos válidos do período"
                itens={relatorio.distribuicaoPorConsumo}
                mapaCores={CORES_BARRA_CONSUMO}
              />

              <CardDistribuicao
                titulo="Distribuição por Forma de Pagamento"
                subtitulo="Preferência de pagamento nos pedidos válidos"
                itens={relatorio.distribuicaoPorPagamento}
                mapaCores={CORES_BARRA_PAGAMENTO}
              />
            </div>

            {/* Últimos Pedidos do Período */}
            <section className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-xs sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-ink-900">
                    Últimos Pedidos no Período
                  </h2>
                  <p className="text-xs text-ink-500">
                    Até 10 registros mais recentes conforme o intervalo selecionado
                  </p>
                </div>

                <Link
                  to="/admin/pedidos"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface-bg px-3.5 py-2 text-xs font-extrabold text-ink-800 transition hover:border-brand-600 hover:text-brand-600"
                >
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  Abrir consulta completa
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {relatorio.ultimosPedidos.length === 0 ? (
                <EmptyState
                  icone={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
                  titulo="Nenhum pedido no período"
                  descricao="Altere o atalho de datas acima para visualizar movimentações anteriores."
                />
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-surface-border bg-surface-bg text-[11px] font-extrabold tracking-wide text-ink-500 uppercase">
                        <tr>
                          <th className="px-4 py-3">Pedido</th>
                          <th className="px-4 py-3">Data/Hora</th>
                          <th className="px-4 py-3">Cliente</th>
                          <th className="px-4 py-3">Consumo</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Pagamento</th>
                          <th className="px-4 py-3 text-right">Total</th>
                          <th className="px-4 py-3 text-right">Ficha</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-border">
                        {relatorio.ultimosPedidos.map((pedido) => (
                          <tr key={pedido.id} className="hover:bg-surface-bg/60">
                            <td className="px-4 py-3 font-extrabold text-ink-900">#{pedido.id}</td>
                            <td className="px-4 py-3 text-ink-500">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {formatarDataHora(pedido.dataCriacao)}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-bold text-ink-900">
                              {pedido.cliente.nome}
                            </td>
                            <td className="px-4 py-3 text-ink-700">
                              {pedido.formaConsumo === 'LOCAL'
                                ? `Mesa #${pedido.mesaNumero}`
                                : pedido.formaConsumo}
                            </td>
                            <td className="px-4 py-3">
                              <BadgeStatus status={pedido.status} />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <CreditCard className="h-3.5 w-3.5 text-ink-400" />
                                <span className="font-semibold text-ink-700">
                                  {pedido.pagamento.formaPagamento}
                                </span>
                                <BadgeStatus status={pedido.pagamento.status} />
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold text-ink-900">
                              {formatarMoeda(pedido.total)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setPedidoDetalhes(pedido)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-surface-border bg-surface-card px-2.5 py-1.5 font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                Ver
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid gap-3 md:hidden">
                    {relatorio.ultimosPedidos.map((pedido) => (
                      <article
                        key={pedido.id}
                        className="space-y-2 rounded-xl border border-surface-border bg-surface-bg p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-ink-900">
                            #{pedido.id} • {pedido.cliente.nome}
                          </span>
                          <BadgeStatus status={pedido.status} />
                        </div>
                        <div className="flex items-center justify-between text-ink-500">
                          <span>{formatarDataHora(pedido.dataCriacao)}</span>
                          <strong className="text-sm text-ink-900">
                            {formatarMoeda(pedido.total)}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <BadgeStatus status={pedido.pagamento.status} />
                          <button
                            type="button"
                            onClick={() => setPedidoDetalhes(pedido)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-surface-border bg-surface-card px-3 py-1.5 font-bold text-ink-700"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Ficha completa
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
          </>
        )
      )}

      <PedidoDetalhesModal pedido={pedidoDetalhes} onFechar={() => setPedidoDetalhes(null)} />
    </div>
  )
}
