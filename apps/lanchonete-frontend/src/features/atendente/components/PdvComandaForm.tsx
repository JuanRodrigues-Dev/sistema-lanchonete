import { type FormEvent } from 'react'
import {
  Banknote,
  Bike,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Send,
  ShoppingBag,
  Store,
  TicketPercent,
  Trash2,
  Utensils,
} from 'lucide-react'
import { cn } from '../../../shared/cn'
import { formatarMoeda } from '../../../shared/formatacao'
import { AlertMessage } from '../../../shared/feedback/AlertMessage'
import { formatarTelefone } from '../../../shared/telefone'
import type { ItemCarrinho } from '../../../types/catalogo'
import type { FormaConsumo, FormaPagamento } from '../../../types/pedido'

interface PdvComandaFormProps {
  itens: ItemCarrinho[]
  qtdTotalItens: number
  subtotal: number
  taxaEntrega: number
  descontoEfetivo: number
  totalEstimado: number
  formaConsumo: FormaConsumo
  mesaNumero: string
  nomeCliente: string
  telefoneCliente: string
  rua: string
  numero: string
  bairro: string
  complemento: string
  pontoReferencia: string
  formaPagamento: FormaPagamento
  precisaTroco: boolean
  trocoPara: string
  cupomInput: string
  cupomCodigo: string | null
  validandoCupom: boolean
  encaminharImediatamente: boolean
  enviando: boolean
  erroFormulario: string | null
  onAumentar: (id: number) => void
  onDiminuir: (id: number) => void
  onRemover: (id: number) => void
  onObservacao: (id: number, obs: string) => void
  onLimpar: () => void
  onSelectConsumo: (forma: FormaConsumo) => void
  onChangeMesa: (valor: string) => void
  onChangeNome: (valor: string) => void
  onChangeTelefone: (valor: string) => void
  onChangeRua: (valor: string) => void
  onChangeNumero: (valor: string) => void
  onChangeBairro: (valor: string) => void
  onChangeComplemento: (valor: string) => void
  onChangePontoReferencia: (valor: string) => void
  onSelectPagamento: (forma: FormaPagamento) => void
  onChangePrecisaTroco: (valor: boolean) => void
  onChangeTrocoPara: (valor: string) => void
  onChangeCupomInput: (valor: string) => void
  onAplicarCupom: () => Promise<void>
  onRemoverCupom: () => void
  onChangeEncaminhar: (valor: boolean) => void
  onSubmit: (event: FormEvent) => Promise<void>
}

export function PdvComandaForm(props: PdvComandaFormProps) {
  const {
    itens,
    qtdTotalItens,
    subtotal,
    taxaEntrega,
    descontoEfetivo,
    totalEstimado,
    formaConsumo,
    mesaNumero,
    nomeCliente,
    telefoneCliente,
    rua,
    numero,
    bairro,
    complemento,
    pontoReferencia,
    formaPagamento,
    precisaTroco,
    trocoPara,
    cupomInput,
    cupomCodigo,
    validandoCupom,
    encaminharImediatamente,
    enviando,
    erroFormulario,
  } = props

  return (
    <form
      onSubmit={(e) => void props.onSubmit(e)}
      className="space-y-5 rounded-3xl border border-surface-border bg-surface-card p-5 shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-surface-border pb-3.5">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 className="text-base font-extrabold tabular-nums text-ink-900">
            Comanda presencial ({qtdTotalItens})
          </h2>
        </div>

        {itens.length > 0 && (
          <button
            type="button"
            onClick={props.onLimpar}
            className="cursor-pointer text-xs font-bold text-ink-500 transition hover:text-brand-600"
          >
            Limpar tudo
          </button>
        )}
      </div>

      {/* Itens da comanda */}
      {itens.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-surface-border bg-surface-bg p-6 text-center text-xs text-ink-500">
          Toque nos produtos ao lado para montar a comanda do cliente.
        </div>
      ) : (
        <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {itens.map((item) => (
            <li
              key={item.produto.id}
              className="space-y-2 rounded-2xl border border-surface-border bg-surface-bg p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-ink-900">
                    {item.produto.nome}
                  </p>
                  <p className="text-[11px] font-semibold tabular-nums text-ink-500">
                    {formatarMoeda(Number(item.produto.preco) * item.quantidade)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => props.onDiminuir(item.produto.id)}
                    aria-label={`Diminuir ${item.produto.nome}`}
                    className="cursor-pointer rounded-lg border border-surface-border bg-surface-card p-1 text-ink-700 transition active:scale-[0.94] hover:border-brand-600 hover:text-brand-600"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[1.5rem] text-center text-xs font-extrabold tabular-nums text-ink-900">
                    {item.quantidade}
                  </span>
                  <button
                    type="button"
                    onClick={() => props.onAumentar(item.produto.id)}
                    aria-label={`Aumentar ${item.produto.nome}`}
                    className="cursor-pointer rounded-lg border border-surface-border bg-surface-card p-1 text-ink-700 transition active:scale-[0.94] hover:border-brand-600 hover:text-brand-600"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onRemover(item.produto.id)}
                    aria-label={`Remover ${item.produto.nome}`}
                    className="ml-1 cursor-pointer rounded-lg p-1 text-ink-400 transition hover:bg-brand-50 hover:text-brand-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                maxLength={255}
                value={item.observacao}
                onChange={(e) => props.onObservacao(item.produto.id, e.target.value)}
                placeholder="Observação do item (ex.: sem cebola, bem passado)..."
                aria-label={`Observação de ${item.produto.nome}`}
                className="w-full rounded-xl border border-surface-border bg-surface-card px-2.5 py-1.5 text-xs text-ink-800 outline-none focus:border-brand-600"
              />
            </li>
          ))}
        </ul>
      )}

      {/* Modalidade de Consumo */}
      <div className="space-y-2.5 border-t border-surface-border pt-4">
        <span className="block text-xs font-extrabold tracking-wide text-ink-700 uppercase">
          Modalidade de consumo
        </span>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { valor: 'LOCAL', rotulo: 'Mesa', icone: Utensils },
              { valor: 'RETIRADA', rotulo: 'Viagem', icone: Store },
              { valor: 'ENTREGA', rotulo: 'Entrega', icone: Bike },
            ] as const
          ).map((op) => {
            const Icone = op.icone
            const ativa = formaConsumo === op.valor
            return (
              <button
                key={op.valor}
                type="button"
                onClick={() => props.onSelectConsumo(op.valor)}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition active:scale-[0.98]',
                  ativa
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-surface-border bg-surface-bg text-ink-600 hover:border-brand-600/40',
                )}
              >
                <Icone className="h-4 w-4" aria-hidden="true" />
                {op.rotulo}
              </button>
            )
          })}
        </div>
      </div>

      {/* Dados do Cliente / Mesa / Endereço */}
      <div className="space-y-3">
        {formaConsumo === 'LOCAL' && (
          <div>
            <label htmlFor="pdv-mesa" className="mb-1 block text-xs font-bold text-ink-700">
              Número da mesa *
            </label>
            <input
              id="pdv-mesa"
              type="number"
              min={1}
              required
              value={mesaNumero}
              onChange={(e) => props.onChangeMesa(e.target.value)}
              placeholder="Ex.: 4"
              className="w-full rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
            />
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="pdv-nome" className="mb-1 block text-xs font-bold text-ink-700">
              Cliente {formaConsumo === 'LOCAL' ? '(opcional)' : '*'}
            </label>
            <input
              id="pdv-nome"
              type="text"
              required={formaConsumo !== 'LOCAL'}
              value={nomeCliente}
              onChange={(e) => props.onChangeNome(e.target.value)}
              placeholder={formaConsumo === 'LOCAL' ? 'Ex.: Carlos (ou usa Mesa)' : 'Nome do cliente'}
              className="w-full rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
            />
          </div>

          <div>
            <label htmlFor="pdv-telefone" className="mb-1 block text-xs font-bold text-ink-700">
              Telefone (opcional)
            </label>
            <input
              id="pdv-telefone"
              type="tel"
              value={telefoneCliente}
              onChange={(e) => props.onChangeTelefone(formatarTelefone(e.target.value))}
              placeholder="(83) 98888-7777"
              className="w-full rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
            />
          </div>
        </div>

        {formaConsumo === 'ENTREGA' && (
          <div className="space-y-2.5 rounded-2xl border border-surface-border bg-surface-bg p-3">
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  required
                  value={rua}
                  onChange={(e) => props.onChangeRua(e.target.value)}
                  placeholder="Rua / Avenida *"
                  aria-label="Rua"
                  className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
                />
              </div>
              <div>
                <input
                  type="text"
                  required
                  value={numero}
                  onChange={(e) => props.onChangeNumero(e.target.value)}
                  placeholder="Nº *"
                  aria-label="Número"
                  className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
                />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                value={bairro}
                onChange={(e) => props.onChangeBairro(e.target.value)}
                placeholder="Bairro *"
                aria-label="Bairro"
                className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
              />
              <input
                type="text"
                value={complemento}
                onChange={(e) => props.onChangeComplemento(e.target.value)}
                placeholder="Complemento"
                aria-label="Complemento"
                className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
              />
            </div>

            <input
              type="text"
              value={pontoReferencia}
              onChange={(e) => props.onChangePontoReferencia(e.target.value)}
              placeholder="Ponto de referência"
              aria-label="Ponto de referência"
              className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
            />
          </div>
        )}
      </div>

      {/* Forma de Pagamento + Troco */}
      <div className="space-y-2.5 border-t border-surface-border pt-4">
        <span className="block text-xs font-extrabold tracking-wide text-ink-700 uppercase">
          Pagamento
        </span>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { valor: 'PIX', rotulo: 'PIX', icone: QrCode },
              { valor: 'CARTAO', rotulo: 'Cartão', icone: CreditCard },
              { valor: 'DINHEIRO', rotulo: 'Dinheiro', icone: Banknote },
            ] as const
          ).map((op) => {
            const Icone = op.icone
            const ativa = formaPagamento === op.valor
            return (
              <button
                key={op.valor}
                type="button"
                onClick={() => props.onSelectPagamento(op.valor)}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition active:scale-[0.98]',
                  ativa
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-surface-border bg-surface-bg text-ink-600 hover:border-brand-600/40',
                )}
              >
                <Icone className="h-4 w-4" aria-hidden="true" />
                {op.rotulo}
              </button>
            )
          })}
        </div>

        {formaConsumo === 'ENTREGA' && formaPagamento === 'DINHEIRO' && (
          <div className="space-y-2 rounded-xl border border-surface-border bg-surface-bg p-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2 font-bold text-ink-800">
              <input
                type="checkbox"
                checked={precisaTroco}
                onChange={(e) => props.onChangePrecisaTroco(e.target.checked)}
                className="h-4 w-4 accent-brand-600"
              />
              Cliente precisa de troco na entrega
            </label>
            {precisaTroco && (
              <input
                type="number"
                step="0.01"
                min={totalEstimado}
                value={trocoPara}
                onChange={(e) => props.onChangeTrocoPara(e.target.value)}
                placeholder={`Troco para quanto? (mín. ${totalEstimado.toFixed(2)})`}
                className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
              />
            )}
          </div>
        )}
      </div>

      {/* Cupom promocional */}
      <div className="space-y-2 border-t border-surface-border pt-4">
        {cupomCodigo ? (
          <div className="flex items-center justify-between rounded-xl border border-alface-600/30 bg-alface-100 px-3 py-2 text-xs font-bold text-alface-700">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <TicketPercent className="h-4 w-4" aria-hidden="true" />
              Cupom {cupomCodigo} (- {formatarMoeda(descontoEfetivo)})
            </span>
            <button
              type="button"
              onClick={props.onRemoverCupom}
              className="cursor-pointer text-ink-700 hover:text-brand-600"
            >
              Remover
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={cupomInput}
              onChange={(e) => props.onChangeCupomInput(e.target.value.toUpperCase())}
              placeholder="Cupom promocional"
              aria-label="Código do cupom"
              className="flex-1 rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold uppercase text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
            />
            <button
              type="button"
              disabled={validandoCupom || !cupomInput.trim() || subtotal <= 0}
              onClick={() => void props.onAplicarCupom()}
              className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg px-3.5 py-2 text-xs font-bold text-ink-800 transition active:scale-[0.98] hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
            >
              {validandoCupom ? '...' : 'Aplicar'}
            </button>
          </div>
        )}
      </div>

      {/* Totais */}
      <div className="space-y-2 border-t border-surface-border pt-4 text-xs tabular-nums">
        <div className="flex justify-between text-ink-500">
          <span>Subtotal</span>
          <span>{formatarMoeda(subtotal)}</span>
        </div>
        {descontoEfetivo > 0 && (
          <div className="flex justify-between font-bold text-alface-700">
            <span>Desconto</span>
            <span>- {formatarMoeda(descontoEfetivo)}</span>
          </div>
        )}
        {taxaEntrega > 0 && (
          <div className="flex justify-between text-ink-500">
            <span>Taxa de entrega</span>
            <span>{formatarMoeda(taxaEntrega)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-surface-border pt-2 text-base font-extrabold text-ink-900">
          <span>Total</span>
          <span>{formatarMoeda(totalEstimado)}</span>
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-cheddar-500/40 bg-cheddar-100/70 p-3 text-xs">
        <input
          type="checkbox"
          checked={encaminharImediatamente}
          onChange={(e) => props.onChangeEncaminhar(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-brand-600"
        />
        <span>
          <strong className="block font-extrabold text-ink-900">
            Encaminhar imediatamente para a cozinha
          </strong>
          <span className="text-ink-600">
            Envia a comanda direto para o KDS com alerta sonoro ao finalizar.
          </span>
        </span>
      </label>

      {erroFormulario && <AlertMessage tipo="erro" mensagem={erroFormulario} />}

      <button
        type="submit"
        disabled={enviando || itens.length === 0}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3.5 text-sm font-extrabold whitespace-nowrap text-white shadow-sm transition active:scale-[0.98] hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        {enviando
          ? 'Registrando pedido...'
          : encaminharImediatamente
            ? 'Registrar e enviar p/ cozinha'
            : 'Registrar pedido presencial'}
      </button>
    </form>
  )
}
