import {
  Ban,
  Clock,
  CreditCard,
  MapPin,
  MessageCircle,
  Store,
  UserCheck,
  Utensils,
} from 'lucide-react'
import { BadgeStatus } from '../../shared/BadgeStatus'
import { Modal } from '../../shared/feedback/Modal'
import { gerarLinkWhatsAppCliente } from '../../shared/operacional'
import { formatarTelefone } from '../../shared/telefone'
import type { Pedido } from '../../types/pedido'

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

function formatarTelefoneCliente(telefone: string): string {
  if (!telefone || telefone.startsWith('PRES-')) {
    return 'Não informado (presencial)'
  }
  return formatarTelefone(telefone)
}

interface PedidoDetalhesModalProps {
  pedido: Pedido | null
  onFechar: () => void
}

export function PedidoDetalhesModal({ pedido, onFechar }: PedidoDetalhesModalProps) {
  const linkWhatsApp = pedido ? gerarLinkWhatsAppCliente(pedido) : null

  return (
    <Modal
      aberto={pedido !== null}
      titulo={pedido ? `Ficha Completa — Pedido #${pedido.id}` : 'Ficha do Pedido'}
      onFechar={onFechar}
      largura="lg"
    >
      {pedido && (
        <div className="space-y-5 text-sm">
          {/* Cabeçalho de status e origem */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface-bg p-4">
            <div className="flex flex-wrap items-center gap-2">
              <BadgeStatus status={pedido.status} />
              <span className="rounded-full bg-surface-card px-2.5 py-0.5 text-xs font-bold text-ink-700 ring-1 ring-surface-border ring-inset">
                {pedido.origem === 'ONLINE' ? 'Pedido Online' : 'PDV Presencial'}
              </span>
              <span className="rounded-full bg-surface-card px-2.5 py-0.5 text-xs font-bold text-ink-700 ring-1 ring-surface-border ring-inset">
                {pedido.formaConsumo === 'ENTREGA'
                  ? 'Entrega'
                  : pedido.formaConsumo === 'RETIRADA'
                    ? 'Retirada'
                    : `Mesa ${pedido.mesaNumero ?? ''}`}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Criado em {formatarDataHora(pedido.dataCriacao)}
            </div>
          </div>

          {/* Motivo de cancelamento, se aplicável */}
          {pedido.status === 'CANCELADO' && (
            <div className="rounded-2xl border border-brand-600/25 bg-brand-50 p-4">
              <div className="flex items-start gap-2.5">
                <Ban className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-extrabold text-brand-700">Pedido Cancelado</p>
                  {pedido.motivoCancelamento && (
                    <p className="text-xs text-ink-700">
                      <strong>Motivo:</strong> {pedido.motivoCancelamento}
                    </p>
                  )}
                  <p className="text-xs text-ink-500">
                    Em {formatarDataHora(pedido.dataCancelamento)}
                    {pedido.usuarioCancelamento
                      ? ` • Responsável: ${pedido.usuarioCancelamento.nome}`
                      : ''}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Cliente, Consumo e Equipe */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-2xl border border-surface-border p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold tracking-wide text-ink-500 uppercase">
                  Cliente & Destino
                </h3>
                {linkWhatsApp && (
                  <a
                    href={linkWhatsApp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-alface-100 px-2.5 py-1 text-xs font-bold text-alface-700 transition hover:bg-alface-600 hover:text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    WhatsApp
                  </a>
                )}
              </div>

              <p className="font-extrabold text-ink-900">{pedido.cliente.nome}</p>
              <p className="text-xs text-ink-500">
                Tel.: {formatarTelefoneCliente(pedido.cliente.telefone)}
              </p>

              <div className="flex items-start gap-2 border-t border-surface-border pt-2 text-xs text-ink-700">
                {pedido.formaConsumo === 'ENTREGA' ? (
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                ) : pedido.formaConsumo === 'RETIRADA' ? (
                  <Store className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                ) : (
                  <Utensils className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                )}
                <div>
                  {pedido.formaConsumo === 'ENTREGA' ? (
                    <>
                      <span className="font-semibold">
                        {pedido.enderecoRua}, {pedido.enderecoNumero} — {pedido.enderecoBairro}
                      </span>
                      {pedido.enderecoComplemento && (
                        <span className="block text-ink-500">
                          Compl.: {pedido.enderecoComplemento}
                        </span>
                      )}
                      {pedido.pontoReferencia && (
                        <span className="block text-ink-500">Ref.: {pedido.pontoReferencia}</span>
                      )}
                    </>
                  ) : pedido.formaConsumo === 'RETIRADA' ? (
                    <span className="font-semibold">Retirada presencial no balcão</span>
                  ) : (
                    <span className="font-semibold">
                      Consumo no salão — Mesa #{pedido.mesaNumero}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-surface-border p-4">
              <h3 className="text-xs font-extrabold tracking-wide text-ink-500 uppercase">
                Pagamento & Rastreabilidade
              </h3>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-ink-900">
                  <CreditCard className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  {pedido.pagamento.formaPagamento}
                </span>
                <BadgeStatus status={pedido.pagamento.status} />
              </div>

              {pedido.pagamento.trocoPara && (
                <p className="rounded-lg bg-cheddar-100 px-2.5 py-1 text-xs font-bold text-ink-900">
                  Troco para {formatarMoeda(pedido.pagamento.trocoPara)} (levar{' '}
                  {formatarMoeda(Number(pedido.pagamento.trocoPara) - Number(pedido.total))})
                </p>
              )}

              <div className="space-y-1 border-t border-surface-border pt-2 text-xs text-ink-500">
                <p className="flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-ink-400" aria-hidden="true" />
                  Balcão: <strong className="text-ink-800">{pedido.usuarioBalcao?.nome ?? '—'}</strong>
                </p>
                {pedido.usuarioAtendente && (
                  <p>
                    Atendente PDV:{' '}
                    <strong className="text-ink-800">{pedido.usuarioAtendente.nome}</strong>
                  </p>
                )}
                <p>
                  Chegada na cozinha:{' '}
                  <strong className="text-ink-800">
                    {formatarDataHora(pedido.horaChegadaCozinha)}
                  </strong>
                </p>
                {pedido.pagamento.dataConfirmacao && (
                  <p>
                    Quitado em:{' '}
                    <strong className="text-ink-800">
                      {formatarDataHora(pedido.pagamento.dataConfirmacao)}
                    </strong>
                    {pedido.pagamento.usuarioResponsavel
                      ? ` (${pedido.pagamento.usuarioResponsavel.nome})`
                      : ''}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Lista completa de itens com observações destacadas */}
          <div className="rounded-2xl border border-surface-border p-4">
            <h3 className="mb-3 text-xs font-extrabold tracking-wide text-ink-500 uppercase">
              Itens do Pedido ({pedido.itens.reduce((acc, item) => acc + item.quantidade, 0)} un.)
            </h3>

            <ul className="divide-y divide-surface-border">
              {pedido.itens.map((item) => (
                <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-extrabold text-brand-600">{item.quantidade}x</span>{' '}
                      <span className="font-bold text-ink-900">{item.produtoNome}</span>
                      <span className="ml-2 text-xs text-ink-400">
                        ({formatarMoeda(item.precoUnitario)} un.)
                      </span>
                      {item.observacao && (
                        <p className="mt-1 rounded-lg bg-cheddar-100 px-2.5 py-1 text-xs font-bold text-ink-900">
                          Observação: {item.observacao}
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

            <div className="mt-4 space-y-1.5 border-t border-surface-border pt-3 text-xs">
              <div className="flex justify-between text-ink-500">
                <span>Subtotal</span>
                <span>{formatarMoeda(pedido.subtotal)}</span>
              </div>
              {Number(pedido.desconto) > 0 && (
                <div className="flex justify-between font-bold text-alface-700">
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
          </div>
        </div>
      )}
    </Modal>
  )
}
