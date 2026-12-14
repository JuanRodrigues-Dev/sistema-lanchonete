import {
  ArrowRight,
  Ban,
  Bike,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  HandCoins,
  MessageCircle,
  Send,
  Store,
  UserCheck,
  Utensils,
  Wallet,
} from 'lucide-react'
import { BadgeStatus } from '../../../shared/BadgeStatus'
import { cn } from '../../../shared/cn'
import { formatarMoeda, formatarTelefoneExibicao } from '../../../shared/formatacao'
import {
  calcularEsperaPedido,
  gerarLinkWhatsAppCliente,
  isPedidoEmAndamento,
  obterProximaAcaoPosConclusao,
  podeCancelarInternamente,
} from '../../../shared/operacional'
import { Button } from '../../../shared/ui/Button'
import type { UsuarioAuth } from '../../../types/auth'
import type { Pedido } from '../../../types/pedido'
import {
  assumirPedido,
  avancarStatusPedido,
  confirmarPedido,
  encaminharPedidoCozinha,
  marcarPagamentoFiado,
  registrarPagamentoPedido,
} from '../../pedidos/pedidoOperacionalService'

interface PedidoBalcaoCardProps {
  pedido: Pedido
  usuario: UsuarioAuth | null
  agoraMs: number
  processando: boolean
  onExecutarAcao: (
    pedidoId: number,
    acao: () => Promise<Pedido>,
    mensagemSucesso: string,
  ) => Promise<void>
  onVerFicha: (pedido: Pedido) => void
  onSolicitarCancelamento: (pedido: Pedido) => void
}

export function PedidoBalcaoCard({
  pedido,
  usuario,
  agoraMs,
  processando,
  onExecutarAcao,
  onVerFicha,
  onSolicitarCancelamento,
}: PedidoBalcaoCardProps) {
  const espera = calcularEsperaPedido(pedido.dataCriacao, agoraMs)
  const emAndamento = isPedidoEmAndamento(pedido.status)
  const linkWhatsApp = gerarLinkWhatsAppCliente(pedido)
  const acaoPosConclusao = obterProximaAcaoPosConclusao(pedido)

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
      className={cn(
        'flex flex-col justify-between rounded-2xl border bg-surface-card p-5 shadow-xs transition duration-200 hover:shadow-md',
        pedido.status === 'NOVO_PEDIDO'
          ? 'border-brand-600/50 ring-2 ring-brand-600/10'
          : pedido.status === 'CONCLUIDO'
            ? 'border-alface-600/50 ring-2 ring-alface-600/10'
            : 'border-surface-border',
      )}
    >
      <div className="space-y-3.5">
        {/* Topo do Card */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-extrabold tabular-nums text-ink-900">#{pedido.id}</span>
            <BadgeStatus status={pedido.status} />
            <span className="rounded-full bg-surface-bg px-2.5 py-0.5 text-[11px] font-bold text-ink-700 ring-1 ring-surface-border ring-inset">
              {pedido.origem === 'ONLINE' ? 'Online' : 'Presencial'}
            </span>
          </div>

          {emAndamento && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums',
                estiloEspera,
              )}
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
            <p className="tabular-nums text-ink-500">
              {formatarTelefoneExibicao(pedido.cliente.telefone, 'Sem telefone')}
            </p>
            <p className="inline-flex items-center gap-1.5 font-bold text-ink-700">
              {pedido.formaConsumo === 'ENTREGA' ? (
                <>
                  <Bike className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                  Entrega:{' '}
                  <span className="font-medium">
                    {pedido.enderecoRua}, {pedido.enderecoNumero} ({pedido.enderecoBairro})
                  </span>
                </>
              ) : pedido.formaConsumo === 'RETIRADA' ? (
                <>
                  <Store className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                  Retirada no balcão
                </>
              ) : (
                <>
                  <Utensils className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-alface-600 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white shadow-xs transition active:scale-[0.98] hover:bg-alface-700"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              WhatsApp
            </a>
          )}
        </div>

        {/* Itens com observações destacadas */}
        <ul className="space-y-1.5 text-xs">
          {pedido.itens.map((item) => (
            <li key={item.id} className="flex flex-col">
              <div className="flex justify-between gap-2">
                <span>
                  <strong className="font-extrabold tabular-nums text-brand-600">
                    {item.quantidade}x
                  </strong>{' '}
                  <span className="font-semibold text-ink-900">{item.produtoNome}</span>
                </span>
                <span className="tabular-nums text-ink-500">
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
            <span className="text-base font-extrabold tabular-nums text-ink-900">
              {formatarMoeda(pedido.total)}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-ink-600">
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              {pedido.pagamento.formaPagamento}
            </span>
            <BadgeStatus status={pedido.pagamento.status} />
          </div>

          {pedido.pagamento.trocoPara && (
            <span className="rounded-lg bg-cheddar-100 px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-ink-900">
              Troco p/ {formatarMoeda(pedido.pagamento.trocoPara)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pedido.status === 'NOVO_PEDIDO' && (
            <Button
              variante="primary"
              disabled={processando}
              onClick={() =>
                void onExecutarAcao(
                  pedido.id,
                  () => assumirPedido(pedido.id),
                  `Atendimento do pedido #${pedido.id} assumido`,
                )
              }
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Assumir atendimento
            </Button>
          )}

          {pedido.status === 'AGUARDANDO_CONFIRMACAO' && (
            <Button
              variante="success"
              disabled={processando || assumidoPorOutroOperador}
              title={
                assumidoPorOutroOperador
                  ? `Em atendimento por ${pedido.usuarioBalcao?.nome}`
                  : 'Confirmar e enviar para a fila da cozinha'
              }
              onClick={() =>
                void onExecutarAcao(
                  pedido.id,
                  () => confirmarPedido(pedido.id),
                  `Pedido #${pedido.id} confirmado e enviado à cozinha`,
                )
              }
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Confirmar e enviar
            </Button>
          )}

          {pedido.status === 'CONFIRMADO' && !pedido.horaChegadaCozinha && (
            <Button
              variante="brasa"
              disabled={processando}
              onClick={() =>
                void onExecutarAcao(
                  pedido.id,
                  () => encaminharPedidoCozinha(pedido.id),
                  `Pedido #${pedido.id} encaminhado à cozinha`,
                )
              }
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Enviar p/ cozinha
            </Button>
          )}

          {acaoPosConclusao && (
            <Button
              variante="primary"
              disabled={processando}
              onClick={() =>
                void onExecutarAcao(
                  pedido.id,
                  () => avancarStatusPedido(pedido.id, acaoPosConclusao.proximoStatus),
                  `Status do pedido #${pedido.id} atualizado`,
                )
              }
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              {acaoPosConclusao.rotuloBotao}
            </Button>
          )}

          {pedido.status !== 'CANCELADO' && pedido.pagamento.status === 'PENDENTE' && (
            <>
              <button
                type="button"
                disabled={processando}
                onClick={() =>
                  void onExecutarAcao(
                    pedido.id,
                    () => registrarPagamentoPedido(pedido.id),
                    `Pagamento do pedido #${pedido.id} registrado como pago`,
                  )
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-alface-600/40 bg-alface-100 px-3 py-2 text-xs font-bold whitespace-nowrap text-alface-700 transition active:scale-[0.98] hover:bg-alface-600 hover:text-white disabled:opacity-50"
              >
                <HandCoins className="h-3.5 w-3.5" aria-hidden="true" />
                Receber
              </button>

              <Button
                variante="secondary"
                disabled={processando}
                onClick={() =>
                  void onExecutarAcao(
                    pedido.id,
                    () => marcarPagamentoFiado(pedido.id),
                    `Pedido #${pedido.id} marcado como fiado`,
                  )
                }
              >
                <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                Fiado
              </Button>
            </>
          )}

          {pedido.status !== 'CANCELADO' && pedido.pagamento.status === 'FIADO' && (
            <button
              type="button"
              disabled={processando}
              onClick={() =>
                void onExecutarAcao(
                  pedido.id,
                  () => registrarPagamentoPedido(pedido.id),
                  `Fiado do pedido #${pedido.id} quitado`,
                )
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-alface-600/40 bg-alface-100 px-3 py-2 text-xs font-bold whitespace-nowrap text-alface-700 transition active:scale-[0.98] hover:bg-alface-600 hover:text-white disabled:opacity-50"
            >
              <HandCoins className="h-3.5 w-3.5" aria-hidden="true" />
              Quitar fiado
            </button>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <Button variante="secondary" tamanho="sm" onClick={() => onVerFicha(pedido)}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Ficha
            </Button>

            {podeCancelarInternamente(pedido.status) && (
              <Button
                variante="danger"
                tamanho="sm"
                disabled={processando}
                onClick={() => onSolicitarCancelamento(pedido)}
              >
                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                Cancelar
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
