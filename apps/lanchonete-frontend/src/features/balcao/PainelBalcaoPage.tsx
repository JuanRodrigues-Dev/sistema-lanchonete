import {
  Bell,
  ChefHat,
  PackageCheck,
  Radio,
  RefreshCw,
  Search,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react'
import { cn } from '../../shared/cn'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useRelogioMinutos } from '../../shared/operacional'
import { KpiCard } from '../../shared/ui/KpiCard'
import { useAuth } from '../auth/useAuth'
import { CancelarPedidoModal } from '../pedidos/CancelarPedidoModal'
import { PedidoDetalhesModal } from '../pedidos/PedidoDetalhesModal'
import { PedidoBalcaoCard } from './components/PedidoBalcaoCard'
import { type AbaBalcao, usePainelBalcao } from './hooks/usePainelBalcao'

export default function PainelBalcaoPage() {
  const { usuario } = useAuth()
  const agoraMs = useRelogioMinutos(30_000)

  const {
    pedidos,
    pedidosVisiveis,
    contadores,
    carregando,
    erro,
    statusSse,
    abaAtiva,
    setAbaAtiva,
    busca,
    setBusca,
    somSilenciado,
    alternarSom,
    recarregarManual,
    processandoId,
    executarAcaoCard,
    pedidoDetalhes,
    setPedidoDetalhes,
    pedidoParaCancelar,
    abrirCancelamento,
    fecharCancelamento,
    erroCancelamento,
    cancelando,
    confirmarCancelamento,
  } = usePainelBalcao()

  const abas: Array<{ id: AbaBalcao; rotulo: string; contador: number; destaque?: boolean }> = [
    { id: 'EM_ANDAMENTO', rotulo: 'Em andamento', contador: contadores.emAndamento },
    {
      id: 'TRIAGEM',
      rotulo: 'Novos / Triagem',
      contador: contadores.triagem,
      destaque: contadores.triagem > 0,
    },
    { id: 'COZINHA', rotulo: 'Na cozinha', contador: contadores.cozinha },
    {
      id: 'EXPEDICAO',
      rotulo: 'Prontos / Expedição',
      contador: contadores.expedicao,
      destaque: contadores.expedicao > 0,
    },
    { id: 'FINANCEIRO', rotulo: 'A receber / Fiado', contador: contadores.financeiro },
    { id: 'HISTORICO', rotulo: 'Finalizados', contador: contadores.historico },
  ]

  return (
    <div className="space-y-6">
      {/* Barra de controle: SSE, Som, Busca e Atualização */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset',
              statusSse === 'conectado'
                ? 'bg-alface-100 text-alface-700 ring-alface-600/30'
                : 'bg-cheddar-100 text-ink-900 ring-cheddar-500/40',
            )}
          >
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                statusSse === 'conectado' ? 'animate-pulse bg-alface-600' : 'bg-cheddar-500',
              )}
              aria-hidden="true"
            />
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            {statusSse === 'conectado' ? 'Balcão ao vivo' : 'Reconectando...'}
          </span>

          <button
            type="button"
            onClick={alternarSom}
            aria-pressed={!somSilenciado}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-[0.98]',
              somSilenciado
                ? 'border-surface-border bg-surface-bg text-ink-500 hover:text-ink-900'
                : 'border-cheddar-500/50 bg-cheddar-100 text-ink-900 hover:bg-cheddar-500/30',
            )}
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
              aria-label="Buscar pedidos no balcão"
              className="w-full rounded-xl border border-surface-border bg-surface-bg py-2 pr-3 pl-9 text-xs font-semibold text-ink-900 transition outline-none focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15"
            />
          </div>

          <button
            type="button"
            onClick={recarregarManual}
            disabled={carregando}
            title="Recarregar lista"
            aria-label="Recarregar lista"
            className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg p-2 text-ink-600 transition active:scale-[0.96] hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
          >
            <RefreshCw
              className={cn('h-4 w-4', carregando && 'animate-spin')}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* KPIs Operacionais */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          titulo="Novos / Triagem"
          valor={contadores.triagem}
          icone={<Bell className="h-4 w-4" aria-hidden="true" />}
          classeIcone="bg-cheddar-100 text-ink-900"
        />
        <KpiCard
          titulo="Na cozinha"
          valor={contadores.cozinha}
          icone={<ChefHat className="h-4 w-4" aria-hidden="true" />}
          classeIcone="bg-brasa-100 text-brasa-600"
        />
        <KpiCard
          titulo="Prontos / Expedição"
          valor={contadores.expedicao}
          icone={<PackageCheck className="h-4 w-4" aria-hidden="true" />}
          classeIcone="bg-alface-100 text-alface-700"
        />
        <KpiCard
          titulo="A receber / Fiado"
          valor={contadores.financeiro}
          icone={<Wallet className="h-4 w-4" aria-hidden="true" />}
          classeIcone="bg-brand-50 text-brand-700"
        />
      </div>

      {/* Abas Rápidas */}
      <div role="tablist" aria-label="Filtros rápidos do balcão" className="flex flex-wrap gap-2">
        {abas.map((aba) => {
          const ativa = abaAtiva === aba.id
          return (
            <button
              key={aba.id}
              type="button"
              role="tab"
              aria-selected={ativa}
              onClick={() => setAbaAtiva(aba.id)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition active:scale-[0.98]',
                ativa
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600/40 hover:text-brand-600',
              )}
            >
              <span>{aba.rotulo}</span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums',
                  ativa
                    ? 'bg-white/20 text-white'
                    : aba.destaque
                      ? 'bg-brand-600 text-white'
                      : 'bg-surface-bg text-ink-600',
                )}
              >
                {aba.contador}
              </span>
            </button>
          )
        })}
      </div>

      {erro && <AlertMessage tipo="erro" mensagem={erro} />}

      {carregando && pedidos.length === 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-64 w-full rounded-2xl" />
          ))}
        </div>
      ) : pedidosVisiveis.length === 0 ? (
        <EmptyState
          icone={<Bell className="h-6 w-6" aria-hidden="true" />}
          titulo="Nenhum pedido nesta aba"
          descricao="Novos pedidos e atualizações da cozinha aparecerão aqui automaticamente em tempo real."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {pedidosVisiveis.map((pedido) => (
            <PedidoBalcaoCard
              key={pedido.id}
              pedido={pedido}
              usuario={usuario}
              agoraMs={agoraMs}
              processando={processandoId === pedido.id}
              onExecutarAcao={executarAcaoCard}
              onVerFicha={setPedidoDetalhes}
              onSolicitarCancelamento={abrirCancelamento}
            />
          ))}
        </div>
      )}

      <PedidoDetalhesModal pedido={pedidoDetalhes} onFechar={() => setPedidoDetalhes(null)} />

      <CancelarPedidoModal
        pedido={pedidoParaCancelar}
        cancelando={cancelando}
        erro={erroCancelamento}
        placeholder="Ex.: Cliente solicitou cancelamento por WhatsApp ou falta de insumo..."
        onConfirmar={confirmarCancelamento}
        onFechar={fecharCancelamento}
      />
    </div>
  )
}
