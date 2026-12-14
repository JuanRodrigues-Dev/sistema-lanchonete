import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Ban,
  Bike,
  Check,
  ChefHat,
  Clock,
  CreditCard,
  Hash,
  MapPin,
  PackageCheck,
  Phone,
  Radio,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Utensils,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { conectarSsePedidoCliente, type StatusConexaoSse } from '../../api/sse'
import { BadgeStatus } from '../../shared/BadgeStatus'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { Modal } from '../../shared/feedback/Modal'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import { extrairDigitosTelefone, formatarTelefone } from '../../shared/telefone'
import type { FormaConsumo, Pedido, StatusPedido } from '../../types/pedido'
import {
  cancelarPedidoPeloCliente,
  consultarStatusPedidoCliente,
} from '../checkout/pedidoClienteService'

interface EtapaTimeline {
  chave: string
  titulo: string
  descricao: string
}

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

function isStatusTerminal(status: StatusPedido): boolean {
  return (
    status === 'ENTREGUE' ||
    status === 'RETIRADO' ||
    status === 'SERVIDO' ||
    status === 'CANCELADO'
  )
}

function podeCancelarPeloCliente(status: StatusPedido): boolean {
  return status === 'NOVO_PEDIDO' || status === 'AGUARDANDO_CONFIRMACAO'
}

function construirEtapasTimeline(formaConsumo: FormaConsumo, statusAtual: StatusPedido): {
  etapas: EtapaTimeline[]
  indiceAtual: number
} {
  const etapasBase: EtapaTimeline[] = [
    {
      chave: 'RECEBIDO',
      titulo: 'Pedido recebido',
      descricao:
        statusAtual === 'AGUARDANDO_CONFIRMACAO'
          ? 'Um atendente do balcão já assumiu e está conferindo o seu pedido.'
          : 'Aguardando conferência inicial pelo balcão da lanchonete.',
    },
    {
      chave: 'CONFIRMADO',
      titulo: 'Confirmado pela lanchonete',
      descricao: 'Pedido aprovado e encaminhado para a fila da cozinha.',
    },
    {
      chave: 'EM_PREPARO',
      titulo: 'Em preparo na cozinha',
      descricao: 'Nossa equipe já está preparando os seus itens no capricho.',
    },
    {
      chave: 'CONCLUIDO',
      titulo: 'Preparo concluído',
      descricao: 'Tudo pronto na cozinha! Preparando a etapa final de entrega/retirada.',
    },
  ]

  const etapasFinais: EtapaTimeline[] =
    formaConsumo === 'ENTREGA'
      ? [
          {
            chave: 'SAIU_PARA_ENTREGA',
            titulo: 'Saiu para entrega',
            descricao: 'O entregador já está a caminho do seu endereço.',
          },
          {
            chave: 'ENTREGUE',
            titulo: 'Pedido entregue',
            descricao: 'Bom apetite! Obrigado por pedir na Explosão de Sabor.',
          },
        ]
      : formaConsumo === 'RETIRADA'
        ? [
            {
              chave: 'AGUARDANDO_RETIRADA',
              titulo: 'Pronto para retirada',
              descricao: 'Dirija-se ao balcão informando o número do seu pedido.',
            },
            {
              chave: 'RETIRADO',
              titulo: 'Pedido retirado',
              descricao: 'Bom apetite! Obrigado por pedir na Explosão de Sabor.',
            },
          ]
        : [
            {
              chave: 'SERVIDO',
              titulo: 'Servido na mesa',
              descricao: 'Bom apetite! Aproveite a sua refeição.',
            },
          ]

  const etapas = [...etapasBase, ...etapasFinais]

  const mapaIndice: Record<StatusPedido, number> = {
    NOVO_PEDIDO: 0,
    AGUARDANDO_CONFIRMACAO: 0,
    CONFIRMADO: 1,
    EM_PREPARO: 2,
    CONCLUIDO: 3,
    SAIU_PARA_ENTREGA: 4,
    AGUARDANDO_RETIRADA: 4,
    SERVIDO: 4,
    ENTREGUE: 5,
    RETIRADO: 5,
    CANCELADO: -1,
  }

  return {
    etapas,
    indiceAtual: mapaIndice[statusAtual] ?? 0,
  }
}

interface ConteudoProps {
  idUrl?: string
  telefoneUrl: string
}

function AcompanharPedidoConteudo({ idUrl, telefoneUrl }: ConteudoProps) {
  const navigate = useNavigate()
  const { notificar } = useToast()

  const idInicialValido = idUrl && /^\d+$/.test(idUrl) && Number(idUrl) > 0 ? Number(idUrl) : null
  const digitosUrl = extrairDigitosTelefone(telefoneUrl)
  const temConsultaUrlValida =
    idInicialValido !== null && digitosUrl.length >= 10 && digitosUrl.length <= 15

  const [numeroInput, setNumeroInput] = useState(idInicialValido ? String(idInicialValido) : '')
  const [telefoneInput, setTelefoneInput] = useState(
    digitosUrl ? formatarTelefone(digitosUrl) : '',
  )
  const [erroBusca, setErroBusca] = useState<string | null>(null)

  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [carregando, setCarregando] = useState<boolean>(temConsultaUrlValida)
  const [erroConsulta, setErroConsulta] = useState<string | null>(null)
  const [statusSse, setStatusSse] = useState<StatusConexaoSse>('desconectado')
  const [chaveRecarga, setChaveRecarga] = useState(0)
  const [exibirFormularioBusca, setExibirFormularioBusca] = useState(!temConsultaUrlValida)

  const [modalCancelarAberto, setModalCancelarAberto] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const [erroCancelamento, setErroCancelamento] = useState<string | null>(null)

  useEffect(() => {
    if (!temConsultaUrlValida || idInicialValido === null) return

    let ativo = true
    consultarStatusPedidoCliente(idInicialValido, digitosUrl)
      .then((dados) => {
        if (!ativo) return
        setPedido(dados)
        setErroConsulta(null)
        setExibirFormularioBusca(false)
      })
      .catch((err) => {
        if (!ativo) return
        setPedido(null)
        setErroConsulta(
          extrairMensagemErro(
            err,
            'Pedido não encontrado. Confira o número e o telefone informados.',
          ),
        )
        setExibirFormularioBusca(true)
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false)
        }
      })

    return () => {
      ativo = false
    }
  }, [temConsultaUrlValida, idInicialValido, digitosUrl, chaveRecarga])

  const pedidoIdAtivo = pedido?.id ?? null
  const pedidoFinalizado = pedido ? isStatusTerminal(pedido.status) : true

  useEffect(() => {
    if (!temConsultaUrlValida || pedidoIdAtivo === null || pedidoFinalizado) {
      return
    }

    const desconectar = conectarSsePedidoCliente({
      pedidoId: pedidoIdAtivo,
      telefoneDigitos: digitosUrl,
      onStatusChange: (novoStatus) => {
        setStatusSse(novoStatus)
      },
      onPedidoAtualizado: (evento) => {
        setPedido(evento.pedido)
      },
    })

    return () => {
      desconectar()
    }
  }, [temConsultaUrlValida, pedidoIdAtivo, digitosUrl, pedidoFinalizado])

  function handleBuscar(event: FormEvent) {
    event.preventDefault()
    const numeroLimpo = numeroInput.replace(/\D/g, '')
    const idNumerico = Number(numeroLimpo)
    if (!numeroLimpo || !Number.isInteger(idNumerico) || idNumerico <= 0) {
      setErroBusca('Informe um número de pedido válido.')
      return
    }

    const digitos = extrairDigitosTelefone(telefoneInput)
    if (digitos.length < 10 || digitos.length > 15) {
      setErroBusca('Informe o mesmo telefone com DDD usado no pedido (10 ou 11 dígitos).')
      return
    }

    setErroBusca(null)
    const destino = `/pedido/${idNumerico}/acompanhar?tel=${encodeURIComponent(digitos)}`

    if (idInicialValido === idNumerico && digitosUrl === digitos) {
      setCarregando(true)
      setErroConsulta(null)
      setChaveRecarga((atual) => atual + 1)
    } else {
      navigate(destino)
    }
  }

  function handleAtualizarManualmente() {
    if (!temConsultaUrlValida) return
    setCarregando(true)
    setErroConsulta(null)
    setChaveRecarga((atual) => atual + 1)
  }

  async function handleConfirmarCancelamento() {
    if (!pedido) return
    setCancelando(true)
    setErroCancelamento(null)

    try {
      const atualizado = await cancelarPedidoPeloCliente(pedido.id, digitosUrl)
      setPedido(atualizado)
      setModalCancelarAberto(false)
      notificar(`Pedido #${atualizado.id} cancelado com sucesso.`)
    } catch (err) {
      setErroCancelamento(
        extrairMensagemErro(
          err,
          'Não foi possível cancelar o pedido. Ele pode já ter sido confirmado pela lanchonete.',
        ),
      )
      handleAtualizarManualmente()
    } finally {
      setCancelando(false)
    }
  }

  const timeline = pedido ? construirEtapasTimeline(pedido.formaConsumo, pedido.status) : null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
            Acompanhar Pedido
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Consulte o andamento do preparo e da entrega em tempo real usando o número do pedido e
            seu telefone.
          </p>
        </div>

        {pedido && !exibirFormularioBusca && (
          <button
            type="button"
            onClick={() => setExibirFormularioBusca(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-surface-border bg-surface-card px-4 py-2 text-xs font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Consultar outro pedido
          </button>
        )}
      </div>

      {/* Formulário de busca por Número + Telefone */}
      {exibirFormularioBusca && (
        <section className="rounded-3xl border border-surface-border bg-surface-card p-6 shadow-xs sm:p-7">
          <form onSubmit={handleBuscar} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="numero-pedido"
                  className="mb-1.5 block text-xs font-bold tracking-wide text-ink-700 uppercase"
                >
                  Número do pedido
                </label>
                <div className="relative">
                  <Hash
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="numero-pedido"
                    type="text"
                    inputMode="numeric"
                    placeholder="Ex.: 12"
                    value={numeroInput}
                    onChange={(e) => setNumeroInput(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-surface-border bg-surface-bg py-2.5 pr-4 pl-10 text-sm font-semibold text-ink-900 transition outline-none focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="telefone-pedido"
                  className="mb-1.5 block text-xs font-bold tracking-wide text-ink-700 uppercase"
                >
                  Telefone informado no pedido
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="telefone-pedido"
                    type="tel"
                    placeholder="(83) 98888-7777"
                    value={telefoneInput}
                    onChange={(e) => setTelefoneInput(formatarTelefone(e.target.value))}
                    className="w-full rounded-xl border border-surface-border bg-surface-bg py-2.5 pr-4 pl-10 text-sm font-semibold text-ink-900 transition outline-none focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15"
                    required
                  />
                </div>
              </div>
            </div>

            {erroBusca && <AlertMessage tipo="erro" mensagem={erroBusca} />}
            {erroConsulta && <AlertMessage tipo="erro" mensagem={erroConsulta} />}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              {pedido && (
                <button
                  type="button"
                  onClick={() => setExibirFormularioBusca(false)}
                  className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-ink-500 transition hover:bg-surface-bg hover:text-ink-900"
                >
                  Ocultar busca
                </button>
              )}
              <button
                type="submit"
                disabled={carregando}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                {carregando ? 'Consultando...' : 'Buscar pedido'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Skeleton de carregamento */}
      {carregando && !pedido && (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
      )}

      {/* Painel do Pedido Encontrado */}
      {pedido && timeline && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Coluna principal: Status + Timeline */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-3xl border border-surface-border bg-surface-card p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xl font-extrabold text-ink-900">
                      Pedido #{pedido.id}
                    </span>
                    <BadgeStatus status={pedido.status} />
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-500">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Realizado em {formatarDataHora(pedido.dataCriacao)}
                  </p>
                </div>

                {/* Indicador Ao Vivo (SSE) + botão Atualizar */}
                <div className="flex items-center gap-2">
                  {!pedidoFinalizado ? (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${
                        statusSse === 'conectado'
                          ? 'bg-alface-100 text-alface-700 ring-alface-600/30'
                          : 'bg-cheddar-100 text-ink-900 ring-cheddar-500/40'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          statusSse === 'conectado'
                            ? 'animate-pulse bg-alface-600'
                            : 'bg-cheddar-500'
                        }`}
                        aria-hidden="true"
                      />
                      <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                      {statusSse === 'conectado' ? 'Ao vivo' : 'Sincronizando...'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-bg px-3 py-1 text-xs font-bold text-ink-500 ring-1 ring-surface-border ring-inset">
                      {pedido.status === 'CANCELADO' ? 'Encerrado' : 'Finalizado'}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleAtualizarManualmente}
                    disabled={carregando}
                    title="Atualizar status agora"
                    aria-label="Atualizar status agora"
                    className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg p-2 text-ink-600 transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {/* Banner de pedido cancelado */}
              {pedido.status === 'CANCELADO' ? (
                <div className="mt-5 rounded-2xl border border-brand-600/25 bg-brand-50 p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                      <Ban className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-base font-extrabold text-brand-700">
                        Este pedido foi cancelado
                      </h2>
                      {pedido.motivoCancelamento && (
                        <p className="text-sm text-ink-700">
                          <strong>Motivo:</strong> {pedido.motivoCancelamento}
                        </p>
                      )}
                      {pedido.dataCancelamento && (
                        <p className="text-xs text-ink-500">
                          Cancelado em {formatarDataHora(pedido.dataCancelamento)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* Timeline vertical completa */
                <ol className="mt-6 space-y-5" aria-label="Progresso do pedido">
                  {timeline.etapas.map((etapa, index) => {
                    const concluida =
                      index < timeline.indiceAtual ||
                      (index === timeline.indiceAtual && isStatusTerminal(pedido.status))
                    const atual = index === timeline.indiceAtual && !isStatusTerminal(pedido.status)
                    const ultima = index === timeline.etapas.length - 1

                    return (
                      <li key={etapa.chave} className="relative flex gap-4">
                        {!ultima && (
                          <span
                            aria-hidden="true"
                            className={`absolute top-9 -bottom-5 left-4 w-0.5 -translate-x-1/2 ${
                              index < timeline.indiceAtual ? 'bg-alface-600' : 'bg-surface-border'
                            }`}
                          />
                        )}

                        <div
                          className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition ${
                            concluida
                              ? 'bg-alface-600 text-white'
                              : atual
                                ? 'bg-brand-600 text-white ring-4 ring-brand-50'
                                : 'border border-surface-border bg-surface-bg text-ink-400'
                          }`}
                        >
                          {concluida ? (
                            <Check className="h-4 w-4" aria-hidden="true" />
                          ) : etapa.chave === 'EM_PREPARO' ? (
                            <ChefHat className="h-4 w-4" aria-hidden="true" />
                          ) : etapa.chave === 'SAIU_PARA_ENTREGA' ? (
                            <Bike className="h-4 w-4" aria-hidden="true" />
                          ) : etapa.chave === 'CONCLUIDO' ? (
                            <PackageCheck className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            index + 1
                          )}
                        </div>

                        <div className="pt-0.5 pb-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              className={`text-sm font-extrabold ${
                                concluida || atual ? 'text-ink-900' : 'text-ink-400'
                              }`}
                            >
                              {etapa.titulo}
                            </h3>
                            {atual && (
                              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700">
                                Etapa atual
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-0.5 text-xs leading-relaxed ${
                              concluida || atual ? 'text-ink-500' : 'text-ink-400'
                            }`}
                          >
                            {etapa.descricao}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}

              {/* Ação de cancelamento pelo cliente antes da confirmação (UC11) */}
              {podeCancelarPeloCliente(pedido.status) && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface-bg p-4">
                  <div className="text-xs text-ink-600">
                    <strong className="block font-bold text-ink-900">
                      Precisa desistir ou corrigir algo?
                    </strong>
                    Você pode cancelar enquanto o pedido ainda não foi confirmado pela lanchonete.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setErroCancelamento(null)
                      setModalCancelarAberto(true)
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-brand-600/30 bg-surface-card px-4 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-600 hover:text-white"
                  >
                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                    Cancelar pedido
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Coluna lateral: Entrega/Consumo, Itens com Observação e Resumo Financeiro */}
          <div className="space-y-6 lg:col-span-5">
            {/* Dados do cliente, consumo e pagamento */}
            <section className="space-y-4 rounded-3xl border border-surface-border bg-surface-card p-6 shadow-xs">
              <h2 className="text-sm font-extrabold tracking-wide text-ink-900 uppercase">
                Detalhes da Entrega & Pagamento
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  {pedido.formaConsumo === 'ENTREGA' ? (
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  ) : pedido.formaConsumo === 'RETIRADA' ? (
                    <Store className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  ) : (
                    <Utensils
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <p className="font-bold text-ink-900">
                      {pedido.formaConsumo === 'ENTREGA'
                        ? 'Entrega em domicílio'
                        : pedido.formaConsumo === 'RETIRADA'
                          ? 'Retirada no balcão'
                          : `Consumo no local — Mesa ${pedido.mesaNumero ?? ''}`}
                    </p>
                    <p className="text-xs text-ink-500">
                      {pedido.cliente.nome} • {formatarTelefone(pedido.cliente.telefone)}
                    </p>
                    {pedido.formaConsumo === 'ENTREGA' && pedido.enderecoRua && (
                      <p className="mt-1 text-xs leading-relaxed text-ink-600">
                        {pedido.enderecoRua}, {pedido.enderecoNumero} — {pedido.enderecoBairro}
                        {pedido.enderecoComplemento ? ` (${pedido.enderecoComplemento})` : ''}
                        {pedido.pontoReferencia ? ` • Ref.: ${pedido.pontoReferencia}` : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3 border-t border-surface-border pt-3">
                  <div className="flex items-start gap-3">
                    <CreditCard
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-bold text-ink-900">
                        Pagamento via {pedido.pagamento.formaPagamento}
                      </p>
                      {pedido.pagamento.trocoPara && (
                        <p className="text-xs text-ink-500">
                          Troco para {formatarMoeda(pedido.pagamento.trocoPara)}
                        </p>
                      )}
                    </div>
                  </div>
                  <BadgeStatus status={pedido.pagamento.status} />
                </div>
              </div>
            </section>

            {/* Itens e valores */}
            <section className="space-y-4 rounded-3xl border border-surface-border bg-surface-card p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold tracking-wide text-ink-900 uppercase">
                  Itens do Pedido
                </h2>
                <span className="text-xs font-semibold text-ink-500">
                  {pedido.itens.reduce((soma, item) => soma + item.quantidade, 0)} un.
                </span>
              </div>

              <ul className="divide-y divide-surface-border">
                {pedido.itens.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3 text-sm">
                      <div>
                        <span className="font-extrabold text-brand-600">{item.quantidade}x</span>{' '}
                        <span className="font-bold text-ink-900">{item.produtoNome}</span>
                        {item.observacao && (
                          <p className="mt-1 rounded-lg bg-cheddar-100/70 px-2.5 py-1 text-xs font-medium text-ink-700">
                            Obs.: {item.observacao}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-bold text-ink-900">
                        {formatarMoeda(item.quantidade * Number(item.precoUnitario))}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="space-y-1.5 border-t border-surface-border pt-3 text-sm">
                <div className="flex justify-between text-ink-500">
                  <span>Subtotal</span>
                  <span>{formatarMoeda(pedido.subtotal)}</span>
                </div>
                {Number(pedido.desconto) > 0 && (
                  <div className="flex justify-between font-semibold text-alface-700">
                    <span>
                      Desconto {pedido.cupomCodigo ? `(${pedido.cupomCodigo})` : ''}
                    </span>
                    <span>- {formatarMoeda(pedido.desconto)}</span>
                  </div>
                )}
                {Number(pedido.taxaEntrega) > 0 && (
                  <div className="flex justify-between text-ink-500">
                    <span>Taxa de entrega</span>
                    <span>{formatarMoeda(pedido.taxaEntrega)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-surface-border pt-2 text-base font-extrabold text-ink-900">
                  <span>Total</span>
                  <span>{formatarMoeda(pedido.total)}</span>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  to="/"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-surface-border bg-surface-bg px-4 py-2.5 text-xs font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  Fazer novo pedido
                </Link>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Modal de confirmação de cancelamento pelo cliente (UC11) */}
      <Modal
        aberto={modalCancelarAberto}
        titulo={`Cancelar Pedido #${pedido?.id ?? ''}`}
        onFechar={() => {
          if (!cancelando) setModalCancelarAberto(false)
        }}
        largura="sm"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-600">
            Tem certeza de que deseja cancelar o seu pedido? Essa ação é irreversível e só está
            disponível enquanto o pedido ainda não foi confirmado pelo balcão.
          </p>

          {erroCancelamento && <AlertMessage tipo="erro" mensagem={erroCancelamento} />}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={cancelando}
              onClick={() => setModalCancelarAberto(false)}
              className="cursor-pointer rounded-xl border border-surface-border bg-surface-card px-4 py-2 text-xs font-bold text-ink-700 transition hover:bg-surface-bg disabled:opacity-50"
            >
              Manter pedido
            </button>
            <button
              type="button"
              disabled={cancelando}
              onClick={() => void handleConfirmarCancelamento()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              {cancelando ? 'Cancelando...' : 'Sim, cancelar pedido'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default function AcompanharPedidoPage() {
  const { id } = useParams<{ id?: string }>()
  const [searchParams] = useSearchParams()
  const telefoneUrl = searchParams.get('tel') ?? ''

  return (
    <AcompanharPedidoConteudo
      key={`${id ?? 'busca'}-${telefoneUrl}`}
      idUrl={id}
      telefoneUrl={telefoneUrl}
    />
  )
}
