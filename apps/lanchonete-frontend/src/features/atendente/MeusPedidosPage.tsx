import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Ban,
  Bike,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Eye,
  PlusCircle,
  RefreshCw,
  Send,
  Store,
  Utensils,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { BadgeStatus } from '../../shared/BadgeStatus'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Modal } from '../../shared/feedback/Modal'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import {
  calcularEsperaPedido,
  isPedidoEmAndamento,
  mesclarPedidoNaLista,
  podeCancelarInternamente,
  useRelogioMinutos,
} from '../../shared/operacional'
import { formatarTelefone } from '../../shared/telefone'
import type { Pedido, StatusPedido } from '../../types/pedido'
import { PedidoDetalhesModal } from '../pedidos/PedidoDetalhesModal'
import {
  cancelarPedidoInterno,
  encaminharPedidoCozinha,
  listarPedidos,
} from '../pedidos/pedidoOperacionalService'

const TAMANHO_PAGINA = 12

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
  if (!iso) return ''
  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? '' : FORMATADOR_DATA_HORA.format(data)
}

export default function MeusPedidosPage() {
  const { notificar } = useToast()
  const agoraMs = useRelogioMinutos(30_000)

  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [paginaAtual, setPaginaAtual] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [totalElementos, setTotalElementos] = useState(0)
  const [statusFiltro, setStatusFiltro] = useState<StatusPedido | ''>('')

  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [chaveRecarga, setChaveRecarga] = useState(0)
  const [processandoId, setProcessandoId] = useState<number | null>(null)

  const [pedidoDetalhes, setPedidoDetalhes] = useState<Pedido | null>(null)
  const [pedidoParaCancelar, setPedidoParaCancelar] = useState<Pedido | null>(null)
  const [motivoCancelamento, setMotivoCancelamento] = useState('')
  const [erroCancelamento, setErroCancelamento] = useState<string | null>(null)
  const [cancelando, setCancelando] = useState(false)

  useEffect(() => {
    let ativo = true
    listarPedidos({
      apenasMeus: true,
      status: statusFiltro || undefined,
      page: paginaAtual,
      size: TAMANHO_PAGINA,
      sort: 'dataCriacao,desc',
    })
      .then((res) => {
        if (!ativo) return
        setPedidos(res.content)
        setTotalPaginas(res.page.totalPages)
        setTotalElementos(res.page.totalElements)
        setErro(null)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Não foi possível carregar os seus pedidos presenciais.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [paginaAtual, statusFiltro, chaveRecarga])

  function recarregarManual() {
    setCarregando(true)
    setChaveRecarga((atual) => atual + 1)
  }

  function alterarStatusFiltro(novo: StatusPedido | '') {
    setCarregando(true)
    setPaginaAtual(0)
    setStatusFiltro(novo)
  }

  function irParaPagina(novaPagina: number) {
    setCarregando(true)
    setPaginaAtual(novaPagina)
  }

  async function handleEncaminharCozinha(pedidoId: number) {
    setProcessandoId(pedidoId)
    try {
      const atualizado = await encaminharPedidoCozinha(pedidoId)
      setPedidos((atual) => mesclarPedidoNaLista(atual, atualizado))
      setPedidoDetalhes((aberto) => (aberto?.id === atualizado.id ? atualizado : aberto))
      notificar(`Pedido #${pedidoId} encaminhado para a fila da cozinha!`)
    } catch (err) {
      notificar(extrairMensagemErro(err, 'Não foi possível encaminhar o pedido.'), 'erro')
      recarregarManual()
    } finally {
      setProcessandoId(null)
    }
  }

  async function handleConfirmarCancelamento(event: FormEvent) {
    event.preventDefault()
    if (!pedidoParaCancelar) return

    const motivoLimpo = motivoCancelamento.trim()
    if (motivoLimpo.length < 3) {
      setErroCancelamento('Informe uma justificativa clara (mínimo de 3 caracteres).')
      return
    }

    setCancelando(true)
    setErroCancelamento(null)
    try {
      const atualizado = await cancelarPedidoInterno(pedidoParaCancelar.id, motivoLimpo)
      setPedidos((atual) => mesclarPedidoNaLista(atual, atualizado))
      setPedidoDetalhes((aberto) => (aberto?.id === atualizado.id ? atualizado : aberto))
      setPedidoParaCancelar(null)
      setMotivoCancelamento('')
      notificar(`Pedido #${atualizado.id} cancelado com sucesso.`)
    } catch (err) {
      setErroCancelamento(extrairMensagemErro(err, 'Não foi possível cancelar o pedido.'))
      recarregarManual()
    } finally {
      setCancelando(false)
    }
  }

  const filtrosRapidos: Array<{ valor: StatusPedido | ''; rotulo: string }> = [
    { valor: '', rotulo: 'Todos' },
    { valor: 'CONFIRMADO', rotulo: 'Confirmados' },
    { valor: 'EM_PREPARO', rotulo: 'Em preparo' },
    { valor: 'CONCLUIDO', rotulo: 'Concluídos' },
    { valor: 'SERVIDO', rotulo: 'Servidos' },
    { valor: 'CANCELADO', rotulo: 'Cancelados' },
  ]

  return (
    <div className="space-y-6">
      {/* Barra de ações e filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {filtrosRapidos.map((item) => {
            const ativo = statusFiltro === item.valor
            return (
              <button
                key={item.rotulo}
                type="button"
                onClick={() => alterarStatusFiltro(item.valor)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  ativo
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-surface-bg text-ink-700 hover:text-brand-600'
                }`}
              >
                {item.rotulo}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-ink-500">
            {totalElementos} {totalElementos === 1 ? 'pedido' : 'pedidos'}
          </span>

          <button
            type="button"
            onClick={recarregarManual}
            disabled={carregando}
            title="Atualizar lista"
            aria-label="Atualizar lista"
            className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg p-2 text-ink-600 transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>

          <Link
            to="/atendente/novo-pedido"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Novo pedido PDV
          </Link>
        </div>
      </div>

      {erro && <AlertMessage tipo="erro" mensagem={erro} />}

      {/* Lista de Pedidos do Atendente */}
      {carregando && pedidos.length === 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      ) : pedidos.length === 0 ? (
        <EmptyState
          icone={<ClipboardList className="h-6 w-6" aria-hidden="true" />}
          titulo="Nenhum pedido presencial encontrado"
          descricao="Os pedidos registrados por você no PDV aparecerão aqui para encaminhamento à cozinha e acompanhamento."
          acao={
            <Link
              to="/atendente/novo-pedido"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Lançar pedido presencial
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {pedidos.map((pedido) => {
            const aguardandoEnvioCozinha =
              pedido.status === 'CONFIRMADO' && !pedido.horaChegadaCozinha
            const emAndamento = isPedidoEmAndamento(pedido.status)
            const espera = calcularEsperaPedido(pedido.dataCriacao, agoraMs)
            const processando = processandoId === pedido.id

            return (
              <article
                key={pedido.id}
                className={`flex flex-col justify-between rounded-2xl border bg-surface-card p-5 shadow-xs ${
                  aguardandoEnvioCozinha
                    ? 'border-cheddar-500 ring-2 ring-cheddar-500/20'
                    : 'border-surface-border'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-extrabold text-ink-900">#{pedido.id}</span>
                      <BadgeStatus status={pedido.status} />
                      <BadgeStatus status={pedido.pagamento.status} />
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-500">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {emAndamento ? espera.rotulo : formatarDataHora(pedido.dataCriacao)}
                    </span>
                  </div>

                  {aguardandoEnvioCozinha ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-cheddar-100 px-3 py-2 text-xs font-bold text-ink-900">
                      <span>Comanda ainda não encaminhada para a cozinha</span>
                    </div>
                  ) : (
                    pedido.horaChegadaCozinha &&
                    pedido.status !== 'CANCELADO' && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500">
                        <ChefHat className="h-3.5 w-3.5 text-brasa-500" aria-hidden="true" />
                        Na cozinha desde {formatarDataHora(pedido.horaChegadaCozinha)}
                      </p>
                    )
                  )}

                  <div className="rounded-xl bg-surface-bg p-3 text-xs">
                    <p className="font-extrabold text-ink-900">{pedido.cliente.nome}</p>
                    {!pedido.cliente.telefone.startsWith('PRES-') && (
                      <p className="text-ink-500">{formatarTelefone(pedido.cliente.telefone)}</p>
                    )}
                    <p className="mt-1 inline-flex items-center gap-1.5 font-bold text-ink-700">
                      {pedido.formaConsumo === 'LOCAL' ? (
                        <>
                          <Utensils className="h-3.5 w-3.5 text-brand-600" />
                          Mesa #{pedido.mesaNumero}
                        </>
                      ) : pedido.formaConsumo === 'RETIRADA' ? (
                        <>
                          <Store className="h-3.5 w-3.5 text-brand-600" />
                          Retirada no balcão
                        </>
                      ) : (
                        <>
                          <Bike className="h-3.5 w-3.5 text-brand-600" />
                          Entrega: {pedido.enderecoRua}, {pedido.enderecoNumero} (
                          {pedido.enderecoBairro})
                        </>
                      )}
                    </p>
                  </div>

                  <ul className="space-y-1.5 text-xs">
                    {pedido.itens.map((item) => (
                      <li key={item.id}>
                        <div className="flex justify-between gap-2">
                          <span>
                            <strong className="font-extrabold text-brand-600">
                              {item.quantidade}x
                            </strong>{' '}
                            <span className="font-semibold text-ink-900">{item.produtoNome}</span>
                          </span>
                          <span className="text-ink-500">
                            {formatarMoeda(item.quantidade * Number(item.precoUnitario))}
                          </span>
                        </div>
                        {item.observacao && (
                          <span className="mt-0.5 inline-block rounded-md bg-cheddar-100 px-2 py-0.5 text-[11px] font-bold text-ink-900">
                            Obs.: {item.observacao}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3.5">
                  <div>
                    <span className="text-base font-extrabold text-ink-900">
                      {formatarMoeda(pedido.total)}
                    </span>
                    <span className="ml-2 text-xs font-semibold text-ink-500">
                      ({pedido.pagamento.formaPagamento})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {aguardandoEnvioCozinha && (
                      <button
                        type="button"
                        disabled={processando}
                        onClick={() => void handleEncaminharCozinha(pedido.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brasa-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brasa-600 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        {processando ? 'Enviando...' : 'Encaminhar p/ cozinha'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPedidoDetalhes(pedido)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Ficha
                    </button>

                    {podeCancelarInternamente(pedido.status) && (
                      <button
                        type="button"
                        disabled={processando}
                        onClick={() => {
                          setErroCancelamento(null)
                          setMotivoCancelamento('')
                          setPedidoParaCancelar(pedido)
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-brand-600/25 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-600 hover:text-white disabled:opacity-50"
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Paginação no Servidor */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-surface-border bg-surface-card px-4 py-3 text-xs">
          <span className="font-semibold text-ink-500">
            Página <strong className="text-ink-900">{paginaAtual + 1}</strong> de{' '}
            <strong className="text-ink-900">{totalPaginas}</strong>
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={carregando || paginaAtual <= 0}
              onClick={() => irParaPagina(paginaAtual - 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-surface-border bg-surface-bg px-3 py-1.5 font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Anterior
            </button>
            <button
              type="button"
              disabled={carregando || paginaAtual + 1 >= totalPaginas}
              onClick={() => irParaPagina(paginaAtual + 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-surface-border bg-surface-bg px-3 py-1.5 font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Próxima
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Modal de Ficha Completa */}
      <PedidoDetalhesModal pedido={pedidoDetalhes} onFechar={() => setPedidoDetalhes(null)} />

      {/* Modal de Cancelamento Justificado pelo Atendente (UC22 / RN08) */}
      <Modal
        aberto={pedidoParaCancelar !== null}
        titulo={
          pedidoParaCancelar ? `Cancelar Pedido #${pedidoParaCancelar.id}` : 'Cancelar Pedido'
        }
        onFechar={() => {
          if (!cancelando) setPedidoParaCancelar(null)
        }}
        largura="sm"
      >
        <form onSubmit={(e) => void handleConfirmarCancelamento(e)} className="space-y-4">
          <p className="text-xs leading-relaxed text-ink-600">
            Informe o motivo do cancelamento (obrigatório — UC22 / RN08). Caso o pedido já esteja na
            fila da cozinha, ele será removido imediatamente do KDS.
          </p>

          <div>
            <label
              htmlFor="motivo-cancelamento-atendente"
              className="mb-1.5 block text-xs font-bold tracking-wide text-ink-700 uppercase"
            >
              Justificativa
            </label>
            <textarea
              id="motivo-cancelamento-atendente"
              rows={3}
              maxLength={500}
              required
              value={motivoCancelamento}
              onChange={(e) => setMotivoCancelamento(e.target.value)}
              placeholder="Ex.: Cliente da mesa solicitou troca completa do pedido..."
              className="w-full rounded-xl border border-surface-border bg-surface-bg p-3 text-sm text-ink-900 transition outline-none focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15"
            />
          </div>

          {erroCancelamento && <AlertMessage tipo="erro" mensagem={erroCancelamento} />}

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={cancelando}
              onClick={() => setPedidoParaCancelar(null)}
              className="cursor-pointer rounded-xl border border-surface-border bg-surface-card px-4 py-2 text-xs font-bold text-ink-700 transition hover:bg-surface-bg disabled:opacity-50"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={cancelando}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-60"
            >
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              {cancelando ? 'Cancelando...' : 'Confirmar cancelamento'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
