import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bike,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  ListOrdered,
  Play,
  Radio,
  RefreshCw,
  Store,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { conectarSseAutenticado, type StatusConexaoSse } from '../../api/sse'
import { BadgeStatus } from '../../shared/BadgeStatus'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import {
  calcularEsperaPedido,
  isPedidoAtivoNaCozinha,
  lerAlertaSilenciado,
  ordenarFilaCozinha,
  salvarAlertaSilenciado,
  sincronizarFilaCozinha,
  tocarAlertaSonoro,
  useRelogioMinutos,
} from '../../shared/operacional'
import type { Pedido } from '../../types/pedido'
import {
  concluirPreparoPedido,
  iniciarPreparoPedido,
  listarFilaCozinha,
} from '../pedidos/pedidoOperacionalService'

type FiltroKds = 'TODOS' | 'AGUARDANDO' | 'EM_PREPARO'

const FORMATADOR_HORA = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
})

function formatarHoraChegada(iso?: string | null): string {
  if (!iso) return ''
  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? '' : FORMATADOR_HORA.format(data)
}

export default function FilaCozinhaPage() {
  const { notificar } = useToast()
  const agoraMs = useRelogioMinutos(30_000)

  const [fila, setFila] = useState<Pedido[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [statusSse, setStatusSse] = useState<StatusConexaoSse>('conectando')
  const [chaveRecarga, setChaveRecarga] = useState(0)

  const [filtro, setFiltro] = useState<FiltroKds>('TODOS')
  const [processandoId, setProcessandoId] = useState<number | null>(null)

  const [somSilenciado, setSomSilenciado] = useState<boolean>(() => lerAlertaSilenciado())
  const somSilenciadoRef = useRef<boolean>(somSilenciado)
  const idsConhecidosRef = useRef<Set<number>>(new Set())

  useEffect(() => {
    let ativo = true
    listarFilaCozinha()
      .then((dados) => {
        if (!ativo) return
        const ordenada = ordenarFilaCozinha(dados)
        idsConhecidosRef.current = new Set(ordenada.map((p) => p.id))
        setFila(ordenada)
        setErro(null)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Não foi possível carregar a fila da cozinha.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [chaveRecarga])

  useEffect(() => {
    const desconectar = conectarSseAutenticado({
      caminho: '/eventos/cozinha',
      onStatusChange: (novo) => setStatusSse(novo),
      onPedidoAtualizado: (evento) => {
        const ativoNaCozinha = isPedidoAtivoNaCozinha(evento.pedido)
        const jaConhecido = idsConhecidosRef.current.has(evento.pedido.id)

        if (ativoNaCozinha && !jaConhecido) {
          idsConhecidosRef.current.add(evento.pedido.id)
          if (!somSilenciadoRef.current) {
            tocarAlertaSonoro('cozinha')
          }
          notificar(`Novo pedido #${evento.pedidoId} chegou na fila da cozinha!`)
        } else if (!ativoNaCozinha && jaConhecido) {
          idsConhecidosRef.current.delete(evento.pedido.id)
          if (evento.status === 'CANCELADO') {
            notificar(`Pedido #${evento.pedidoId} foi cancelado e removido da fila.`, 'info')
          }
        }

        setFila((atual) => sincronizarFilaCozinha(atual, evento.pedido).fila)
      },
    })

    return () => {
      desconectar()
    }
  }, [notificar])

  function alternarSom() {
    const proximo = !somSilenciado
    somSilenciadoRef.current = proximo
    setSomSilenciado(proximo)
    salvarAlertaSilenciado(proximo)
    if (!proximo) {
      tocarAlertaSonoro('cozinha')
    }
  }

  function recarregarManual() {
    setCarregando(true)
    setChaveRecarga((atual) => atual + 1)
  }

  async function handleIniciarPreparo(pedidoId: number) {
    setProcessandoId(pedidoId)
    try {
      const atualizado = await iniciarPreparoPedido(pedidoId)
      setFila((atual) => sincronizarFilaCozinha(atual, atualizado).fila)
      notificar(`Preparo do pedido #${pedidoId} iniciado!`)
    } catch (err) {
      notificar(extrairMensagemErro(err, 'Não foi possível iniciar o preparo.'), 'erro')
      recarregarManual()
    } finally {
      setProcessandoId(null)
    }
  }

  async function handleConcluirPedido(pedidoId: number) {
    setProcessandoId(pedidoId)
    try {
      const concluido = await concluirPreparoPedido(pedidoId)
      idsConhecidosRef.current.delete(pedidoId)
      setFila((atual) => sincronizarFilaCozinha(atual, concluido).fila)
      notificar(`Pedido #${pedidoId} concluído e liberado para o balcão!`)
    } catch (err) {
      notificar(extrairMensagemErro(err, 'Não foi possível concluir o pedido.'), 'erro')
      recarregarManual()
    } finally {
      setProcessandoId(null)
    }
  }

  const qtdAguardando = fila.filter((p) => p.status === 'CONFIRMADO').length
  const qtdEmPreparo = fila.filter((p) => p.status === 'EM_PREPARO').length
  const totalUnidades = fila.reduce(
    (acc, pedido) => acc + pedido.itens.reduce((soma, item) => soma + item.quantidade, 0),
    0,
  )
  const qtdAtrasoCritico = fila.filter(
    (p) => calcularEsperaPedido(p.horaChegadaCozinha ?? p.dataCriacao, agoraMs).nivel === 'critico',
  ).length

  const pedidosVisiveis = fila.filter((pedido) => {
    if (filtro === 'AGUARDANDO') return pedido.status === 'CONFIRMADO'
    if (filtro === 'EM_PREPARO') return pedido.status === 'EM_PREPARO'
    return true
  })

  return (
    <div className="space-y-6">
      {/* Barra superior KDS: SSE, Som, Filtros e Recarga */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
              statusSse === 'conectado'
                ? 'bg-alface-100 text-alface-700 ring-alface-600/30'
                : 'bg-cheddar-100 text-ink-900 ring-cheddar-500/40'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                statusSse === 'conectado' ? 'animate-pulse bg-alface-600' : 'bg-cheddar-500'
              }`}
              aria-hidden="true"
            />
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            {statusSse === 'conectado' ? 'KDS ao vivo' : 'Reconectando...'}
          </span>

          <button
            type="button"
            onClick={alternarSom}
            aria-pressed={!somSilenciado}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              somSilenciado
                ? 'border-surface-border bg-surface-bg text-ink-500 hover:text-ink-900'
                : 'border-cheddar-500/50 bg-cheddar-100 text-ink-900 hover:bg-cheddar-500/30'
            }`}
          >
            {somSilenciado ? (
              <>
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                Alerta silenciado
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                Alerta sonoro ativo
              </>
            )}
          </button>

          {qtdAtrasoCritico > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-extrabold text-white">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {qtdAtrasoCritico} acima de 25 min
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filtrar fila da cozinha"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: 'TODOS', rotulo: `Todos (${fila.length})` },
                { id: 'AGUARDANDO', rotulo: `Aguardando (${qtdAguardando})` },
                { id: 'EM_PREPARO', rotulo: `Em preparo (${qtdEmPreparo})` },
              ] as const
            ).map((opcao) => {
              const ativo = filtro === opcao.id
              return (
                <button
                  key={opcao.id}
                  type="button"
                  role="tab"
                  aria-selected={ativo}
                  onClick={() => setFiltro(opcao.id)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    ativo
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'border border-surface-border bg-surface-bg text-ink-700 hover:border-brand-600/40 hover:text-brand-600'
                  }`}
                >
                  {opcao.rotulo}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={recarregarManual}
            disabled={carregando}
            title="Atualizar fila agora"
            aria-label="Atualizar fila agora"
            className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg p-2 text-ink-600 transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* KPIs da Cozinha */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-500">Pedidos na Fila (FIFO)</span>
            <span className="rounded-xl bg-surface-bg p-2 text-ink-700">
              <ListOrdered className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">
            {fila.length}{' '}
            <span className="text-xs font-semibold text-ink-500">({totalUnidades} itens)</span>
          </p>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-500">Aguardando Início</span>
            <span className="rounded-xl bg-cheddar-100 p-2 text-ink-900">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">{qtdAguardando}</p>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-500">Em Preparo na Chapa</span>
            <span className="rounded-xl bg-brasa-100 p-2 text-brasa-600">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-brasa-600">{qtdEmPreparo}</p>
        </div>
      </div>

      {erro && <AlertMessage tipo="erro" mensagem={erro} />}

      {/* Grade de Comandas KDS */}
      {carregando && fila.length === 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      ) : pedidosVisiveis.length === 0 ? (
        <EmptyState
          icone={<ChefHat className="h-6 w-6" aria-hidden="true" />}
          titulo="Cozinha em dia!"
          descricao="Nenhum pedido aguardando preparo no momento. Assim que o balcão confirmar ou o atendente encaminhar um pedido, ele aparecerá aqui com alerta sonoro."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {pedidosVisiveis.map((pedido) => {
            const posicaoReal = fila.findIndex((item) => item.id === pedido.id) + 1
            const espera = calcularEsperaPedido(
              pedido.horaChegadaCozinha ?? pedido.dataCriacao,
              agoraMs,
            )
            const processando = processandoId === pedido.id

            const bordaCard =
              espera.nivel === 'critico'
                ? 'border-brand-600 ring-2 ring-brand-600/20'
                : espera.nivel === 'atencao'
                  ? 'border-cheddar-500 ring-2 ring-cheddar-500/25'
                  : pedido.status === 'EM_PREPARO'
                    ? 'border-brasa-500/60 ring-2 ring-brasa-500/15'
                    : 'border-surface-border'

            const badgeCronometro =
              espera.nivel === 'critico'
                ? 'animate-pulse bg-brand-600 text-white'
                : espera.nivel === 'atencao'
                  ? 'bg-cheddar-500 text-ink-900'
                  : 'bg-surface-bg text-ink-700 ring-1 ring-surface-border ring-inset'

            return (
              <article
                key={pedido.id}
                className={`flex flex-col justify-between rounded-2xl border-2 bg-surface-card p-5 shadow-xs transition ${bordaCard}`}
              >
                <div className="space-y-4">
                  {/* Cabeçalho da Comanda KDS */}
                  <div className="flex items-start justify-between gap-2 border-b border-surface-border pb-3.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-brand-950 px-2 py-0.5 text-xs font-extrabold text-cheddar-400">
                          {posicaoReal}º
                        </span>
                        <span className="text-2xl font-extrabold tracking-tight text-ink-900">
                          #{pedido.id}
                        </span>
                        <BadgeStatus status={pedido.status} />
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-bold text-ink-600">
                        <span className="inline-flex items-center gap-1 rounded-md bg-surface-bg px-2 py-0.5 text-ink-800">
                          {pedido.formaConsumo === 'LOCAL' ? (
                            <>
                              <Utensils className="h-3.5 w-3.5 text-brand-600" />
                              Mesa #{pedido.mesaNumero}
                            </>
                          ) : pedido.formaConsumo === 'RETIRADA' ? (
                            <>
                              <Store className="h-3.5 w-3.5 text-brand-600" />
                              Retirada
                            </>
                          ) : (
                            <>
                              <Bike className="h-3.5 w-3.5 text-brand-600" />
                              Entrega
                            </>
                          )}
                        </span>
                        <span>• {pedido.cliente.nome}</span>
                      </div>
                    </div>

                    {/* Cronômetro de espera em destaque */}
                    <div className="text-right">
                      <span
                        className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold ${badgeCronometro}`}
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {espera.rotulo}
                      </span>
                      {pedido.horaChegadaCozinha && (
                        <span className="mt-1 block text-[11px] font-semibold text-ink-400">
                          Chegou às {formatarHoraChegada(pedido.horaChegadaCozinha)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Lista de Itens KDS com Quantidades e Observações em Alto Contraste */}
                  <ul className="space-y-2.5">
                    {pedido.itens.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-surface-border bg-surface-bg p-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`inline-flex min-w-[2.25rem] shrink-0 items-center justify-center rounded-lg px-2 py-1 text-sm font-extrabold text-white ${
                              item.quantidade > 1 ? 'bg-brand-600' : 'bg-brand-950'
                            }`}
                          >
                            {item.quantidade}x
                          </span>
                          <span className="pt-0.5 text-base leading-snug font-extrabold text-ink-900">
                            {item.produtoNome}
                          </span>
                        </div>

                        {item.observacao && (
                          <div className="mt-2 flex items-start gap-2 rounded-lg border-l-4 border-cheddar-500 bg-cheddar-100 px-3 py-2 text-xs font-extrabold text-ink-900">
                            <AlertTriangle
                              className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                              aria-hidden="true"
                            />
                            <span>OBS.: {item.observacao}</span>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Ação Principal KDS de Toque Rápido */}
                <div className="mt-5 pt-2">
                  {pedido.status === 'CONFIRMADO' ? (
                    <button
                      type="button"
                      disabled={processando}
                      onClick={() => void handleIniciarPreparo(pedido.id)}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brasa-500 px-4 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-brasa-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      {processando ? 'Iniciando...' : 'Iniciar preparo'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={processando}
                      onClick={() => void handleConcluirPedido(pedido.id)}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-alface-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-alface-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {processando ? 'Concluindo...' : 'Concluir pedido'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
