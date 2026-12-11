import { type FormEvent, useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  Filter,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { BadgeStatus } from '../../shared/BadgeStatus'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { extrairDigitosTelefone, formatarTelefone } from '../../shared/telefone'
import type {
  FiltroListarPedidos,
  FormaConsumo,
  OrigemPedido,
  Pedido,
  StatusPagamento,
  StatusPedido,
} from '../../types/pedido'
import { PedidoDetalhesModal } from '../pedidos/PedidoDetalhesModal'
import { listarPedidos } from '../pedidos/pedidoOperacionalService'
import { calcularResumoFinanceiroPagina } from './relatorioUtils'

interface EstadoFormularioFiltros {
  status: StatusPedido | ''
  statusPagamento: StatusPagamento | ''
  formaConsumo: FormaConsumo | ''
  origem: OrigemPedido | ''
  clienteTelefone: string
  dataInicio: string
  dataFim: string
}

const FILTROS_VAZIOS: EstadoFormularioFiltros = {
  status: '',
  statusPagamento: '',
  formaConsumo: '',
  origem: '',
  clienteTelefone: '',
  dataInicio: '',
  dataFim: '',
}

const OPCOES_STATUS_PEDIDO: Array<{ valor: StatusPedido; rotulo: string }> = [
  { valor: 'NOVO_PEDIDO', rotulo: 'Novo pedido' },
  { valor: 'AGUARDANDO_CONFIRMACAO', rotulo: 'Aguardando confirmação' },
  { valor: 'CONFIRMADO', rotulo: 'Confirmado' },
  { valor: 'EM_PREPARO', rotulo: 'Em preparo' },
  { valor: 'CONCLUIDO', rotulo: 'Concluído' },
  { valor: 'SAIU_PARA_ENTREGA', rotulo: 'Saiu para entrega' },
  { valor: 'ENTREGUE', rotulo: 'Entregue' },
  { valor: 'AGUARDANDO_RETIRADA', rotulo: 'Aguardando retirada' },
  { valor: 'RETIRADO', rotulo: 'Retirado' },
  { valor: 'SERVIDO', rotulo: 'Servido' },
  { valor: 'CANCELADO', rotulo: 'Cancelado' },
]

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

function formatarTelefoneTabela(telefone: string): string {
  if (!telefone || telefone.startsWith('PRES-')) return 'Presencial s/ tel.'
  return formatarTelefone(telefone)
}

export default function PedidosConsultaPage() {
  const [formFiltros, setFormFiltros] = useState<EstadoFormularioFiltros>(FILTROS_VAZIOS)
  const [filtrosAplicados, setFiltrosAplicados] = useState<EstadoFormularioFiltros>(FILTROS_VAZIOS)

  const [paginaAtual, setPaginaAtual] = useState(0)
  const [tamanhoPagina, setTamanhoPagina] = useState(20)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [totalElementos, setTotalElementos] = useState(0)

  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [chaveRecarga, setChaveRecarga] = useState(0)
  const [pedidoDetalhes, setPedidoDetalhes] = useState<Pedido | null>(null)

  useEffect(() => {
    let ativo = true
    const digitosTelefone = extrairDigitosTelefone(filtrosAplicados.clienteTelefone)

    const params: FiltroListarPedidos = {
      status: filtrosAplicados.status || undefined,
      statusPagamento: filtrosAplicados.statusPagamento || undefined,
      formaConsumo: filtrosAplicados.formaConsumo || undefined,
      origem: filtrosAplicados.origem || undefined,
      clienteTelefone: digitosTelefone || undefined,
      dataInicio: filtrosAplicados.dataInicio || undefined,
      dataFim: filtrosAplicados.dataFim || undefined,
      page: paginaAtual,
      size: tamanhoPagina,
      sort: 'dataCriacao,desc',
    }

    listarPedidos(params)
      .then((res) => {
        if (!ativo) return
        setPedidos(res.content)
        setTotalPaginas(res.page.totalPages)
        setTotalElementos(res.page.totalElements)
        setErro(null)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Não foi possível consultar o histórico de pedidos.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [filtrosAplicados, paginaAtual, tamanhoPagina, chaveRecarga])

  function handleAplicarFiltros(event: FormEvent) {
    event.preventDefault()
    if (
      formFiltros.dataInicio &&
      formFiltros.dataFim &&
      formFiltros.dataFim < formFiltros.dataInicio
    ) {
      setErro('A data final não pode ser anterior à data inicial.')
      return
    }
    setErro(null)
    setCarregando(true)
    setPaginaAtual(0)
    setFiltrosAplicados({ ...formFiltros })
  }

  function handleLimparFiltros() {
    setFormFiltros(FILTROS_VAZIOS)
    setErro(null)
    setCarregando(true)
    setPaginaAtual(0)
    setFiltrosAplicados(FILTROS_VAZIOS)
  }

  function alterarPagina(novaPagina: number) {
    setCarregando(true)
    setPaginaAtual(novaPagina)
  }

  function alterarTamanhoPagina(novoTamanho: number) {
    setCarregando(true)
    setPaginaAtual(0)
    setTamanhoPagina(novoTamanho)
  }

  function recarregar() {
    setCarregando(true)
    setChaveRecarga((atual) => atual + 1)
  }

  const resumoPagina = calcularResumoFinanceiroPagina(pedidos)
  const classeCampo =
    'w-full rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none transition focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15'

  return (
    <div className="space-y-6">
      {/* Formulário de Filtros Combinados (UC32) */}
      <section className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <h2 className="text-sm font-extrabold tracking-wide text-ink-900 uppercase">
              Filtros Combinados (UC32)
            </h2>
          </div>

          <button
            type="button"
            onClick={recarregar}
            disabled={carregando}
            title="Atualizar consulta"
            aria-label="Atualizar consulta"
            className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg p-2 text-ink-600 transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <form onSubmit={handleAplicarFiltros} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="filtro-status"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Status do pedido
              </label>
              <select
                id="filtro-status"
                value={formFiltros.status}
                onChange={(e) =>
                  setFormFiltros((a) => ({
                    ...a,
                    status: e.target.value as StatusPedido | '',
                  }))
                }
                className={classeCampo}
              >
                <option value="">Todos os status</option>
                {OPCOES_STATUS_PEDIDO.map((op) => (
                  <option key={op.valor} value={op.valor}>
                    {op.rotulo}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filtro-pagamento"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Status do pagamento
              </label>
              <select
                id="filtro-pagamento"
                value={formFiltros.statusPagamento}
                onChange={(e) =>
                  setFormFiltros((a) => ({
                    ...a,
                    statusPagamento: e.target.value as StatusPagamento | '',
                  }))
                }
                className={classeCampo}
              >
                <option value="">Todos</option>
                <option value="PAGO">Pago</option>
                <option value="PENDENTE">Pendente</option>
                <option value="FIADO">Fiado</option>
                <option value="CANCELADO">Cancelado</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filtro-consumo"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Modalidade
              </label>
              <select
                id="filtro-consumo"
                value={formFiltros.formaConsumo}
                onChange={(e) =>
                  setFormFiltros((a) => ({
                    ...a,
                    formaConsumo: e.target.value as FormaConsumo | '',
                  }))
                }
                className={classeCampo}
              >
                <option value="">Todas</option>
                <option value="ENTREGA">Entrega</option>
                <option value="RETIRADA">Retirada no balcão</option>
                <option value="LOCAL">Consumo no local (Mesa)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filtro-origem"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Origem
              </label>
              <select
                id="filtro-origem"
                value={formFiltros.origem}
                onChange={(e) =>
                  setFormFiltros((a) => ({
                    ...a,
                    origem: e.target.value as OrigemPedido | '',
                  }))
                }
                className={classeCampo}
              >
                <option value="">Online e Presencial</option>
                <option value="ONLINE">Online (Site)</option>
                <option value="PRESENCIAL">Presencial (PDV)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="filtro-telefone"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Telefone do cliente
              </label>
              <input
                id="filtro-telefone"
                type="tel"
                value={formFiltros.clienteTelefone}
                onChange={(e) =>
                  setFormFiltros((a) => ({
                    ...a,
                    clienteTelefone: formatarTelefone(e.target.value),
                  }))
                }
                placeholder="(83) 98888-7777"
                className={classeCampo}
              />
            </div>

            <div>
              <label
                htmlFor="filtro-inicio"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Data inicial
              </label>
              <input
                id="filtro-inicio"
                type="date"
                value={formFiltros.dataInicio}
                onChange={(e) =>
                  setFormFiltros((a) => ({ ...a, dataInicio: e.target.value }))
                }
                className={classeCampo}
              />
            </div>

            <div>
              <label
                htmlFor="filtro-fim"
                className="mb-1 block text-[11px] font-bold text-ink-500 uppercase"
              >
                Data final
              </label>
              <input
                id="filtro-fim"
                type="date"
                value={formFiltros.dataFim}
                onChange={(e) => setFormFiltros((a) => ({ ...a, dataFim: e.target.value }))}
                className={classeCampo}
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={carregando}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-50"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                Filtrar
              </button>

              <button
                type="button"
                onClick={handleLimparFiltros}
                disabled={carregando}
                title="Limpar todos os filtros"
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Limpar
              </button>
            </div>
          </div>
        </form>
      </section>

      {erro && <AlertMessage tipo="erro" mensagem={erro} />}

      {/* Totalizador Financeiro da Consulta / Página */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <span className="text-[11px] font-bold text-ink-500 uppercase">
            Total Encontrado (Servidor)
          </span>
          <p className="mt-1 text-xl font-black text-ink-900">
            {totalElementos}{' '}
            <span className="text-xs font-semibold text-ink-400">
              ({pedidos.length} nesta página)
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <span className="text-[11px] font-bold text-ink-500 uppercase">
            Soma Válida na Página ({resumoPagina.qtdValidos})
          </span>
          <p className="mt-1 text-xl font-black text-ink-900">
            {formatarMoeda(resumoPagina.somaValidos)}
          </p>
        </div>

        <div className="rounded-2xl border border-alface-600/25 bg-surface-card p-4 shadow-2xs">
          <span className="text-[11px] font-bold text-ink-500 uppercase">
            Quitado na Página (Pago)
          </span>
          <p className="mt-1 text-xl font-black text-alface-700">
            {formatarMoeda(resumoPagina.somaPago)}
          </p>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-2xs">
          <span className="text-[11px] font-bold text-ink-500 uppercase">
            Pendente / Fiado na Página
          </span>
          <p className="mt-1 text-xl font-black text-brasa-600">
            {formatarMoeda(resumoPagina.somaEmAberto)}
          </p>
        </div>
      </div>

      {/* Tabela / Cards Paginados */}
      {carregando && pedidos.length === 0 ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      ) : pedidos.length === 0 ? (
        <EmptyState
          icone={<Search className="h-6 w-6" aria-hidden="true" />}
          titulo="Nenhum pedido encontrado"
          descricao="Ajuste ou limpe os filtros combinados acima para consultar outros períodos ou clientes."
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-surface-border bg-surface-card shadow-xs">
          {/* Visão Desktop */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-border bg-surface-bg text-[11px] font-extrabold tracking-wide text-ink-500 uppercase">
                <tr>
                  <th className="px-4 py-3.5">Pedido</th>
                  <th className="px-4 py-3.5">Data/Hora</th>
                  <th className="px-4 py-3.5">Cliente</th>
                  <th className="px-4 py-3.5">Origem / Consumo</th>
                  <th className="px-4 py-3.5">Itens</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Pagamento</th>
                  <th className="px-4 py-3.5 text-right">Total</th>
                  <th className="px-4 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {pedidos.map((pedido) => {
                  const qtdUnidades = pedido.itens.reduce((acc, i) => acc + i.quantidade, 0)
                  const possuiObservacao = pedido.itens.some((i) => Boolean(i.observacao))

                  return (
                    <tr key={pedido.id} className="transition hover:bg-surface-bg/65">
                      <td className="px-4 py-3.5 font-extrabold text-ink-900">#{pedido.id}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-ink-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {formatarDataHora(pedido.dataCriacao)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-ink-900">{pedido.cliente.nome}</p>
                        <p className="text-[11px] text-ink-500">
                          {formatarTelefoneTabela(pedido.cliente.telefone)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-bold text-ink-800">
                          {pedido.formaConsumo === 'LOCAL'
                            ? `Mesa #${pedido.mesaNumero}`
                            : pedido.formaConsumo === 'RETIRADA'
                              ? 'Retirada'
                              : 'Entrega'}
                        </span>
                        <span className="block text-[11px] text-ink-400">{pedido.origem}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-ink-700">{qtdUnidades} un.</span>
                        {possuiObservacao && (
                          <span
                            title="Contém observações nos itens"
                            className="mt-0.5 flex w-fit items-center gap-1 rounded-md bg-cheddar-100 px-1.5 py-0.5 text-[10px] font-extrabold text-ink-900"
                          >
                            <MessageSquareText className="h-3 w-3" aria-hidden="true" />
                            Com obs.
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <BadgeStatus status={pedido.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <BadgeStatus status={pedido.pagamento.status} />
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500">
                            <CreditCard className="h-3 w-3" aria-hidden="true" />
                            {pedido.pagamento.formaPagamento}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm font-black whitespace-nowrap text-ink-900">
                        {formatarMoeda(pedido.total)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setPedidoDetalhes(pedido)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-surface-border bg-surface-bg px-3 py-1.5 font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Ficha
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Visão Mobile */}
          <div className="divide-y divide-surface-border md:hidden">
            {pedidos.map((pedido) => (
              <article key={pedido.id} className="space-y-2.5 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-ink-900">
                    #{pedido.id} • {pedido.cliente.nome}
                  </span>
                  <BadgeStatus status={pedido.status} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-ink-500">
                  <span>
                    {formatarDataHora(pedido.dataCriacao)} • {pedido.origem} •{' '}
                    {pedido.formaConsumo === 'LOCAL'
                      ? `Mesa #${pedido.mesaNumero}`
                      : pedido.formaConsumo}
                  </span>
                  <strong className="text-sm font-black text-ink-900">
                    {formatarMoeda(pedido.total)}
                  </strong>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <BadgeStatus status={pedido.pagamento.status} />
                    <span className="font-semibold text-ink-500">
                      {pedido.pagamento.formaPagamento}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPedidoDetalhes(pedido)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-surface-border bg-surface-bg px-3 py-1.5 font-bold text-ink-700"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Ver ficha
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Barra de Paginação no Servidor */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border bg-surface-bg px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <label htmlFor="tamanho-pagina" className="font-semibold text-ink-500">
                Exibir:
              </label>
              <select
                id="tamanho-pagina"
                value={tamanhoPagina}
                onChange={(e) => alterarTamanhoPagina(Number(e.target.value))}
                className="rounded-lg border border-surface-border bg-surface-card px-2.5 py-1 font-bold text-ink-900 outline-none focus:border-brand-600"
              >
                <option value={10}>10 por página</option>
                <option value={20}>20 por página</option>
                <option value={50}>50 por página</option>
              </select>

              <span className="ml-2 font-semibold text-ink-500">
                Página <strong className="text-ink-900">{paginaAtual + 1}</strong> de{' '}
                <strong className="text-ink-900">{Math.max(1, totalPaginas)}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={carregando || paginaAtual <= 0}
                onClick={() => alterarPagina(paginaAtual - 1)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-surface-border bg-surface-card px-3 py-1.5 font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Anterior
              </button>

              <button
                type="button"
                disabled={carregando || paginaAtual + 1 >= totalPaginas}
                onClick={() => alterarPagina(paginaAtual + 1)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-surface-border bg-surface-card px-3 py-1.5 font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Próxima
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      <PedidoDetalhesModal pedido={pedidoDetalhes} onFechar={() => setPedidoDetalhes(null)} />
    </div>
  )
}
