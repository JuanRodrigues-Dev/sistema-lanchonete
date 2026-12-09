import { type FormEvent, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Ban,
  Bell,
  Bike,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Eye,
  HandCoins,
  MessageCircle,
  PackageCheck,
  Radio,
  RefreshCw,
  Search,
  Send,
  Store,
  UserCheck,
  Utensils,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { conectarSseAutenticado, type StatusConexaoSse } from '../../api/sse'
import { BadgeStatus } from '../../shared/BadgeStatus'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Modal } from '../../shared/feedback/Modal'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import {
  calcularEsperaPedido,
  gerarLinkWhatsAppCliente,
  isPedidoEmAndamento,
  lerAlertaSilenciado,
  mesclarPedidoNaLista,
  obterProximaAcaoPosConclusao,
  podeCancelarInternamente,
  salvarAlertaSilenciado,
  tocarAlertaSonoro,
  useRelogioMinutos,
} from '../../shared/operacional'
import { extrairDigitosTelefone, formatarTelefone } from '../../shared/telefone'
import type { Pedido } from '../../types/pedido'
import { useAuth } from '../auth/useAuth'
import { PedidoDetalhesModal } from '../pedidos/PedidoDetalhesModal'
import {
  assumirPedido,
  avancarStatusPedido,
  cancelarPedidoInterno,
  confirmarPedido,
  encaminharPedidoCozinha,
  listarPedidos,
  marcarPagamentoFiado,
  registrarPagamentoPedido,
} from '../pedidos/pedidoOperacionalService'

type AbaBalcao =
  | 'EM_ANDAMENTO'
  | 'TRIAGEM'
  | 'COZINHA'
  | 'EXPEDICAO'
  | 'FINANCEIRO'
  | 'HISTORICO'

const FORMATADOR_MOEDA = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatarMoeda(valor: number): string {
  return FORMATADOR_MOEDA.format(Number(valor) || 0)
}

function isTriagem(pedido: Pedido): boolean {
  return pedido.status === 'NOVO_PEDIDO' || pedido.status === 'AGUARDANDO_CONFIRMACAO'
}

function isNaCozinha(pedido: Pedido): boolean {
  return pedido.status === 'CONFIRMADO' || pedido.status === 'EM_PREPARO'
}

function isExpedicao(pedido: Pedido): boolean {
  return (
    pedido.status === 'CONCLUIDO' ||
    pedido.status === 'SAIU_PARA_ENTREGA' ||
    pedido.status === 'AGUARDANDO_RETIRADA'
  )
}

function isFinanceiroPendente(pedido: Pedido): boolean {
  return (
    pedido.status !== 'CANCELADO' &&
    (pedido.pagamento.status === 'PENDENTE' || pedido.pagamento.status === 'FIADO')
  )
}

function correspondeAba(pedido: Pedido, aba: AbaBalcao): boolean {
  switch (aba) {
    case 'EM_ANDAMENTO':
      return isPedidoEmAndamento(pedido.status)
    case 'TRIAGEM':
      return isTriagem(pedido)
    case 'COZINHA':
      return isNaCozinha(pedido)
    case 'EXPEDICAO':
      return isExpedicao(pedido)
    case 'FINANCEIRO':
      return isFinanceiroPendente(pedido)
    case 'HISTORICO':
      return !isPedidoEmAndamento(pedido.status)
  }
}

function correspondeBusca(pedido: Pedido, termoBruto: string): boolean {
  const termo = termoBruto.trim().toLowerCase()
  if (!termo) return true

  if (`#${pedido.id}`.includes(termo) || String(pedido.id) === termo) {
    return true
  }
  if (pedido.cliente.nome.toLowerCase().includes(termo)) {
    return true
  }
  const digitosBusca = extrairDigitosTelefone(termo)
  if (digitosBusca && pedido.cliente.telefone.includes(digitosBusca)) {
    return true
  }
  return false
}

export default function PainelBalcaoPage() {
  const { usuario } = useAuth()
  const { notificar } = useToast()
  const agoraMs = useRelogioMinutos(30_000)

  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [statusSse, setStatusSse] = useState<StatusConexaoSse>('conectando')
  const [chaveRecarga, setChaveRecarga] = useState(0)

  const [abaAtiva, setAbaAtiva] = useState<AbaBalcao>('EM_ANDAMENTO')
  const [busca, setBusca] = useState('')
  const [somSilenciado, setSomSilenciado] = useState<boolean>(() => lerAlertaSilenciado())
  const somSilenciadoRef = useRef<boolean>(somSilenciado)

  const [processandoId, setProcessandoId] = useState<number | null>(null)
  const [pedidoDetalhes, setPedidoDetalhes] = useState<Pedido | null>(null)

  const [pedidoParaCancelar, setPedidoParaCancelar] = useState<Pedido | null>(null)
  const [motivoCancelamento, setMotivoCancelamento] = useState('')
  const [erroCancelamento, setErroCancelamento] = useState<string | null>(null)
  const [cancelando, setCancelando] = useState(false)

  useEffect(() => {
    let ativo = true
    listarPedidos({ size: 100, sort: 'dataCriacao,desc' })
      .then((pagina) => {
        if (!ativo) return
        setPedidos(pagina.content)
        setErro(null)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Não foi possível carregar os pedidos do balcão.'))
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
      caminho: '/eventos/balcao',
      onStatusChange: (novo) => setStatusSse(novo),
      onPedidoAtualizado: (evento) => {
        setPedidos((atual) => mesclarPedidoNaLista(atual, evento.pedido))
        setPedidoDetalhes((aberto) => (aberto?.id === evento.pedido.id ? evento.pedido : aberto))

        if (evento.acao === 'CRIADO' && evento.origem === 'ONLINE') {
          if (!somSilenciadoRef.current) {
            tocarAlertaSonoro('balcao')
          }
          notificar(`Novo pedido online #${evento.pedidoId} recebido!`)
        } else if (evento.acao === 'CONCLUIDO') {
          if (!somSilenciadoRef.current) {
            tocarAlertaSonoro('balcao')
          }
          notificar(`Pedido #${evento.pedidoId} pronto na cozinha!`)
        }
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
      tocarAlertaSonoro('balcao')
    }
  }

  function recarregarManual() {
    setCarregando(true)
    setChaveRecarga((atual) => atual + 1)
  }

  async function executarAcaoCard(
    pedidoId: number,
    acao: () => Promise<Pedido>,
    mensagemSucesso: string,
  ) {
    setProcessandoId(pedidoId)
    try {
      const atualizado = await acao()
      setPedidos((atual) => mesclarPedidoNaLista(atual, atualizado))
      setPedidoDetalhes((aberto) => (aberto?.id === atualizado.id ? atualizado : aberto))
      notificar(mensagemSucesso)
    } catch (err) {
      notificar(extrairMensagemErro(err, 'Não foi possível concluir a operação.'), 'erro')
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
      notificar(`Pedido #${atualizado.id} cancelado.`)
    } catch (err) {
      setErroCancelamento(extrairMensagemErro(err, 'Não foi possível cancelar o pedido.'))
      recarregarManual()
    } finally {
      setCancelando(false)
    }
  }

  const qtdEmAndamento = pedidos.filter((p) => isPedidoEmAndamento(p.status)).length
  const qtdTriagem = pedidos.filter(isTriagem).length
  const qtdCozinha = pedidos.filter(isNaCozinha).length
  const qtdExpedicao = pedidos.filter(isExpedicao).length
  const qtdFinanceiro = pedidos.filter(isFinanceiroPendente).length
  const qtdHistorico = pedidos.filter((p) => !isPedidoEmAndamento(p.status)).length

  const abas: Array<{ id: AbaBalcao; rotulo: string; contador: number; destaque?: boolean }> = [
    { id: 'EM_ANDAMENTO', rotulo: 'Em andamento', contador: qtdEmAndamento },
    { id: 'TRIAGEM', rotulo: 'Novos / Triagem', contador: qtdTriagem, destaque: qtdTriagem > 0 },
    { id: 'COZINHA', rotulo: 'Na Cozinha', contador: qtdCozinha },
    {
      id: 'EXPEDICAO',
      rotulo: 'Prontos / Expedição',
      contador: qtdExpedicao,
      destaque: qtdExpedicao > 0,
    },
    { id: 'FINANCEIRO', rotulo: 'A Receber / Fiado', contador: qtdFinanceiro },
    { id: 'HISTORICO', rotulo: 'Finalizados', contador: qtdHistorico },
  ]

  const pedidosVisiveis = pedidos.filter(
    (pedido) => correspondeAba(pedido, abaAtiva) && correspondeBusca(pedido, busca),
  )

  return (
    <div className="space-y-6">
      {/* Barra de controle: Status SSE, Alerta Sonoro, Busca e Atualização */}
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
            {statusSse === 'conectado' ? 'Balcão ao vivo' : 'Reconectando...'}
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
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5 sm:max-w-md">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar #pedido, cliente ou telefone..."
              className="w-full rounded-xl border border-surface-border bg-surface-bg py-2 pr-3 pl-9 text-xs font-semibold text-ink-900 transition outline-none focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15"
            />
          </div>

          <button
            type="button"
            onClick={recarregarManual}
            disabled={carregando}
            title="Recarregar lista"
            aria-label="Recarregar lista"
            className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg p-2 text-ink-600 transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* KPIs Operacionais Rápidos */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-500">Novos / Triagem</span>
            <span className="rounded-xl bg-cheddar-100 p-2 text-ink-900">
              <Bell className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">{qtdTriagem}</p>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-500">Na Cozinha</span>
            <span className="rounded-xl bg-brasa-100 p-2 text-brasa-600">
              <ChefHat className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">{qtdCozinha}</p>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-500">Prontos / Expedição</span>
            <span className="rounded-xl bg-alface-100 p-2 text-alface-700">
              <PackageCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">{qtdExpedicao}</p>
        </div>

        <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-500">A Receber / Fiado</span>
            <span className="rounded-xl bg-brand-50 p-2 text-brand-700">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink-900">{qtdFinanceiro}</p>
        </div>
      </div>

      {/* Abas Rápidas */}
      <div
        role="tablist"
        aria-label="Filtros rápidos do balcão"
        className="flex flex-wrap gap-2"
      >
        {abas.map((aba) => {
          const ativa = abaAtiva === aba.id
          return (
            <button
              key={aba.id}
              type="button"
              role="tab"
              aria-selected={ativa}
              onClick={() => setAbaAtiva(aba.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                ativa
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600/40 hover:text-brand-600'
              }`}
            >
              <span>{aba.rotulo}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                  ativa
                    ? 'bg-white/20 text-white'
                    : aba.destaque
                      ? 'bg-brand-600 text-white'
                      : 'bg-surface-bg text-ink-600'
                }`}
              >
                {aba.contador}
              </span>
            </button>
          )
        })}
      </div>

      {erro && <AlertMessage tipo="erro" mensagem={erro} />}

      {/* Lista de Cards Operacionais */}
      {carregando && pedidos.length === 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : pedidosVisiveis.length === 0 ? (
        <EmptyState
          icone={<Bell className="h-6 w-6" aria-hidden="true" />}
          titulo="Nenhum pedido nesta aba"
          descricao="Novos pedidos e atualizações da cozinha aparecerão aqui automaticamente em tempo real."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {pedidosVisiveis.map((pedido) => {
            const espera = calcularEsperaPedido(pedido.dataCriacao, agoraMs)
            const emAndamento = isPedidoEmAndamento(pedido.status)
            const linkWhatsApp = gerarLinkWhatsAppCliente(pedido)
            const acaoPosConclusao = obterProximaAcaoPosConclusao(pedido)
            const processando = processandoId === pedido.id

            const assumidoPorOutroOperador =
              pedido.usuarioBalcao !== null &&
              pedido.usuarioBalcao !== undefined &&
              usuario !== null &&
              pedido.usuarioBalcao.id !== usuario.id &&
              usuario.papel !== 'ADMIN'

            const estiloEspera =
              espera.nivel === 'critico'
                ? 'bg-brand-600 text-white'
                : espera.nivel === 'atencao'
                  ? 'bg-cheddar-500 text-ink-900'
                  : 'bg-surface-bg text-ink-600 ring-1 ring-surface-border ring-inset'

            return (
              <article
                key={pedido.id}
                className={`flex flex-col justify-between rounded-2xl border bg-surface-card p-5 shadow-xs transition ${
                  pedido.status === 'NOVO_PEDIDO'
                    ? 'border-brand-600/50 ring-2 ring-brand-600/10'
                    : pedido.status === 'CONCLUIDO'
                      ? 'border-alface-600/50 ring-2 ring-alface-600/10'
                      : 'border-surface-border'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Topo do Card */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-extrabold text-ink-900">#{pedido.id}</span>
                      <BadgeStatus status={pedido.status} />
                      <span className="rounded-full bg-surface-bg px-2.5 py-0.5 text-[11px] font-bold text-ink-700 ring-1 ring-surface-border ring-inset">
                        {pedido.origem === 'ONLINE' ? 'Online' : 'Presencial'}
                      </span>
                    </div>

                    {emAndamento && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${estiloEspera}`}
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {espera.rotulo}
                      </span>
                    )}
                  </div>

                  {/* Cliente, modalidade e WhatsApp */}
                  <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-surface-bg p-3 text-xs">
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-ink-900">{pedido.cliente.nome}</p>
                      <p className="text-ink-500">
                        {pedido.cliente.telefone.startsWith('PRES-')
                          ? 'Sem telefone'
                          : formatarTelefone(pedido.cliente.telefone)}
                      </p>
                      <p className="inline-flex items-center gap-1.5 font-bold text-ink-700">
                        {pedido.formaConsumo === 'ENTREGA' ? (
                          <>
                            <Bike className="h-3.5 w-3.5 text-brand-600" />
                            Entrega:{' '}
                            <span className="font-medium">
                              {pedido.enderecoRua}, {pedido.enderecoNumero} ({pedido.enderecoBairro})
                            </span>
                          </>
                        ) : pedido.formaConsumo === 'RETIRADA' ? (
                          <>
                            <Store className="h-3.5 w-3.5 text-brand-600" />
                            Retirada no balcão
                          </>
                        ) : (
                          <>
                            <Utensils className="h-3.5 w-3.5 text-brand-600" />
                            Mesa #{pedido.mesaNumero}
                          </>
                        )}
                      </p>
                      {pedido.usuarioBalcao && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500">
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Atendido por: {pedido.usuarioBalcao.nome}
                        </p>
                      )}
                    </div>

                    {linkWhatsApp && (
                      <a
                        href={linkWhatsApp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-alface-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-alface-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        WhatsApp
                      </a>
                    )}
                  </div>

                  {/* Resumo dos itens com destaque para observações */}
                  <ul className="space-y-1.5 text-xs">
                    {pedido.itens.map((item) => (
                      <li key={item.id} className="flex flex-col">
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

                {/* Rodapé: Financeiro + Botões de Ação */}
                <div className="mt-4 space-y-3 border-t border-surface-border pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-base font-extrabold text-ink-900">
                        {formatarMoeda(pedido.total)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-ink-600">
                        <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                        {pedido.pagamento.formaPagamento}
                      </span>
                      <BadgeStatus status={pedido.pagamento.status} />
                    </div>

                    {pedido.pagamento.trocoPara && (
                      <span className="rounded-lg bg-cheddar-100 px-2 py-0.5 text-[11px] font-extrabold text-ink-900">
                        Troco p/ {formatarMoeda(pedido.pagamento.trocoPara)}
                      </span>
                    )}
                  </div>

                  {/* Ações operacionais e financeiras */}
                  <div className="flex flex-wrap items-center gap-2">
                    {pedido.status === 'NOVO_PEDIDO' && (
                      <button
                        type="button"
                        disabled={processando}
                        onClick={() =>
                          void executarAcaoCard(
                            pedido.id,
                            () => assumirPedido(pedido.id),
                            `Atendimento do pedido #${pedido.id} assumido.`,
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-50"
                      >
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Assumir atendimento
                      </button>
                    )}

                    {pedido.status === 'AGUARDANDO_CONFIRMACAO' && (
                      <button
                        type="button"
                        disabled={processando || assumidoPorOutroOperador}
                        title={
                          assumidoPorOutroOperador
                            ? `Em atendimento por ${pedido.usuarioBalcao?.nome}`
                            : 'Confirmar e enviar para a fila da cozinha'
                        }
                        onClick={() =>
                          void executarAcaoCard(
                            pedido.id,
                            () => confirmarPedido(pedido.id),
                            `Pedido #${pedido.id} confirmado e enviado à cozinha!`,
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-alface-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-alface-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Confirmar e enviar p/ cozinha
                      </button>
                    )}

                    {pedido.status === 'CONFIRMADO' && !pedido.horaChegadaCozinha && (
                      <button
                        type="button"
                        disabled={processando}
                        onClick={() =>
                          void executarAcaoCard(
                            pedido.id,
                            () => encaminharPedidoCozinha(pedido.id),
                            `Pedido #${pedido.id} encaminhado à cozinha!`,
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brasa-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brasa-600 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Enviar p/ cozinha
                      </button>
                    )}

                    {acaoPosConclusao && (
                      <button
                        type="button"
                        disabled={processando}
                        onClick={() =>
                          void executarAcaoCard(
                            pedido.id,
                            () => avancarStatusPedido(pedido.id, acaoPosConclusao.proximoStatus),
                            `Status do pedido #${pedido.id} atualizado!`,
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-50"
                      >
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        {acaoPosConclusao.rotuloBotao}
                      </button>
                    )}

                    {/* Ações de pagamento */}
                    {pedido.status !== 'CANCELADO' && pedido.pagamento.status === 'PENDENTE' && (
                      <>
                        <button
                          type="button"
                          disabled={processando}
                          onClick={() =>
                            void executarAcaoCard(
                              pedido.id,
                              () => registrarPagamentoPedido(pedido.id),
                              `Pagamento do pedido #${pedido.id} registrado como PAGO.`,
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-alface-600/40 bg-alface-100 px-3 py-2 text-xs font-bold text-alface-700 transition hover:bg-alface-600 hover:text-white disabled:opacity-50"
                        >
                          <HandCoins className="h-3.5 w-3.5" aria-hidden="true" />
                          Receber
                        </button>

                        <button
                          type="button"
                          disabled={processando}
                          onClick={() =>
                            void executarAcaoCard(
                              pedido.id,
                              () => marcarPagamentoFiado(pedido.id),
                              `Pedido #${pedido.id} marcado como FIADO.`,
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-bold text-ink-700 transition hover:border-ink-500 disabled:opacity-50"
                        >
                          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                          Fiado
                        </button>
                      </>
                    )}

                    {pedido.status !== 'CANCELADO' && pedido.pagamento.status === 'FIADO' && (
                      <button
                        type="button"
                        disabled={processando}
                        onClick={() =>
                          void executarAcaoCard(
                            pedido.id,
                            () => registrarPagamentoPedido(pedido.id),
                            `Fiado do pedido #${pedido.id} quitado com sucesso!`,
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-alface-600/40 bg-alface-100 px-3 py-2 text-xs font-bold text-alface-700 transition hover:bg-alface-600 hover:text-white disabled:opacity-50"
                      >
                        <HandCoins className="h-3.5 w-3.5" aria-hidden="true" />
                        Quitar fiado
                      </button>
                    )}

                    {/* Ficha completa e Cancelar */}
                    <div className="ml-auto flex items-center gap-1.5">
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
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Modal de Ficha Completa */}
      <PedidoDetalhesModal pedido={pedidoDetalhes} onFechar={() => setPedidoDetalhes(null)} />

      {/* Modal de Cancelamento Justificado (UC22 / RN08) */}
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
            Informe o motivo do cancelamento (obrigatório — RN08). O status do pedido e do pagamento
            serão atualizados para <strong>Cancelado</strong> imediatamente.
          </p>

          <div>
            <label
              htmlFor="motivo-cancelamento-balcao"
              className="mb-1.5 block text-xs font-bold tracking-wide text-ink-700 uppercase"
            >
              Motivo do cancelamento
            </label>
            <textarea
              id="motivo-cancelamento-balcao"
              rows={3}
              maxLength={500}
              required
              value={motivoCancelamento}
              onChange={(e) => setMotivoCancelamento(e.target.value)}
              placeholder="Ex.: Cliente solicitou cancelamento por WhatsApp / falta de insumo..."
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
