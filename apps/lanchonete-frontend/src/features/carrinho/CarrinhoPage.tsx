import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  MessageSquareText,
  Minus,
  Plus,
  ShoppingBag,
  TicketPercent,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { useToast } from '../../shared/feedback/useToast'
import { validarCupom } from './cupomService'
import { useCarrinho } from './useCarrinho'

export default function CarrinhoPage() {
  const {
    itens,
    quantidadeTotal,
    subtotal,
    cupomCodigo,
    desconto,
    total,
    aumentar,
    diminuir,
    atualizarObservacao,
    remover,
    aplicarCupom,
    removerCupom,
    limpar,
  } = useCarrinho()
  const { notificar } = useToast()
  const navigate = useNavigate()

  const [codigoInput, setCodigoInput] = useState('')
  const [validandoCupom, setValidandoCupom] = useState(false)
  const [erroCupom, setErroCupom] = useState<string | null>(null)
  const [fotosComErro, setFotosComErro] = useState<Record<number, boolean>>({})

  async function handleAplicarCupom(event: FormEvent) {
    event.preventDefault()
    const limpo = codigoInput.trim().toUpperCase()
    if (!limpo) return

    setErroCupom(null)
    setValidandoCupom(true)
    try {
      const res = await validarCupom(limpo, subtotal)
      aplicarCupom(res.codigo, Number(res.desconto))
      setCodigoInput('')
      notificar(`Cupom ${res.codigo} aplicado!`)
    } catch (err) {
      setErroCupom(extrairMensagemErro(err, 'Não foi possível validar o cupom.'))
    } finally {
      setValidandoCupom(false)
    }
  }

  if (itens.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <EmptyState
          icone={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
          titulo="Seu carrinho está vazio"
          descricao="Explore o cardápio Explosão de Sabor e adicione seus lanches, porções e bebidas favoritos."
          acao={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700"
            >
              <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
              Explorar cardápio
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
            Seu Carrinho
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Ajuste quantidades, adicione observações para a cozinha ou aplique um cupom promocional.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface-card px-3.5 py-2 text-xs font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
          >
            + Adicionar mais itens
          </Link>
          <button
            type="button"
            onClick={() => {
              limpar()
              notificar('Carrinho esvaziado.', 'info')
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-brand-600/25 bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-600 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Esvaziar carrinho
          </button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        {/* Lista de itens */}
        <div className="space-y-3.5">
          {itens.map((item) => {
            const exibirFoto = item.produto.fotoUrl && !fotosComErro[item.produto.id]
            const subtotalItem = Number(item.produto.preco) * item.quantidade

            return (
              <article
                key={item.produto.id}
                className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cheddar-100 text-brasa-600">
                      {exibirFoto ? (
                        <img
                          src={item.produto.fotoUrl!}
                          alt={item.produto.nome}
                          onError={() =>
                            setFotosComErro((atual) => ({ ...atual, [item.produto.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UtensilsCrossed className="h-6 w-6" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <Link
                        to={`/produto/${item.produto.id}`}
                        className="block truncate text-base font-extrabold text-ink-900 transition hover:text-brand-600"
                      >
                        {item.produto.nome}
                      </Link>
                      <span className="text-xs font-medium text-ink-500">
                        R$ {Number(item.produto.preco).toFixed(2)} cada
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="inline-flex items-center gap-2 rounded-full border border-surface-border bg-surface-bg p-1">
                      <button
                        type="button"
                        onClick={() => diminuir(item.produto.id)}
                        aria-label={`Diminuir quantidade de ${item.produto.nome}`}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white text-ink-900 shadow-2xs transition hover:bg-cheddar-500"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-6 text-center text-sm font-extrabold text-ink-900">
                        {item.quantidade}
                      </span>
                      <button
                        type="button"
                        onClick={() => aumentar(item.produto.id)}
                        aria-label={`Aumentar quantidade de ${item.produto.nome}`}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white text-ink-900 shadow-2xs transition hover:bg-cheddar-500"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="min-w-22 text-right text-base font-extrabold text-ink-900">
                      R$ {subtotalItem.toFixed(2)}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        remover(item.produto.id)
                        notificar(`${item.produto.nome} removido do carrinho.`, 'info')
                      }}
                      aria-label={`Remover ${item.produto.nome}`}
                      className="cursor-pointer rounded-lg p-1.5 text-ink-400 transition hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Campo de observação para a cozinha */}
                <div className="mt-3.5 border-t border-surface-border/70 pt-3">
                  <label
                    htmlFor={`obs-${item.produto.id}`}
                    className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink-500"
                  >
                    <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                    Observação para a cozinha (opcional)
                  </label>
                  <input
                    id={`obs-${item.produto.id}`}
                    type="text"
                    maxLength={255}
                    placeholder="Ex: sem cebola, carne bem passada, molho à parte..."
                    value={item.observacao}
                    onChange={(e) => atualizarObservacao(item.produto.id, e.target.value)}
                    className="w-full rounded-lg border border-surface-border bg-surface-bg px-3 py-2 text-xs text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-600/15 focus:outline-none"
                  />
                </div>
              </article>
            )
          })}
        </div>

        {/* Coluna lateral: Cupom + Resumo Financeiro */}
        <aside className="rounded-2xl border border-surface-border bg-surface-card p-6 shadow-xs lg:sticky lg:top-22">
          <h2 className="text-lg font-extrabold tracking-tight text-ink-900">Resumo do Pedido</h2>

          <div className="mt-4">
            {cupomCodigo ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-alface-600/30 bg-alface-100 px-3.5 py-2.5 text-xs font-bold text-alface-700">
                <span className="inline-flex items-center gap-1.5">
                  <TicketPercent className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Cupom {cupomCodigo} ativo
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removerCupom()
                    notificar('Cupom removido.', 'info')
                  }}
                  aria-label="Remover cupom"
                  className="cursor-pointer rounded-md p-0.5 text-alface-700 transition hover:bg-alface-600/15"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleAplicarCupom} className="space-y-2">
                <label
                  htmlFor="cupom"
                  className="block text-xs font-semibold uppercase tracking-wide text-ink-500"
                >
                  Cupom promocional
                </label>
                <div className="flex gap-2">
                  <input
                    id="cupom"
                    type="text"
                    maxLength={30}
                    placeholder="Ex: DEMO10"
                    value={codigoInput}
                    onChange={(e) => setCodigoInput(e.target.value.toUpperCase())}
                    className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm font-semibold uppercase text-ink-900 placeholder:font-normal placeholder:normal-case placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={validandoCupom || !codigoInput.trim()}
                    className="cursor-pointer rounded-lg border border-surface-border bg-surface-bg px-3.5 py-2 text-xs font-bold text-ink-900 transition hover:border-cheddar-500 hover:bg-cheddar-100 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {validandoCupom ? '...' : 'Aplicar'}
                  </button>
                </div>
                {erroCupom && <AlertMessage tipo="erro" mensagem={erroCupom} />}
              </form>
            )}
          </div>

          <div className="mt-5 space-y-2 border-t border-surface-border pt-4 text-sm">
            <div className="flex items-center justify-between text-ink-500">
              <span>Subtotal ({quantidadeTotal} {quantidadeTotal === 1 ? 'item' : 'itens'})</span>
              <span className="font-semibold text-ink-900">R$ {subtotal.toFixed(2)}</span>
            </div>

            {desconto > 0 && (
              <div className="flex items-center justify-between font-semibold text-alface-700">
                <span>Desconto ({cupomCodigo})</span>
                <span>− R$ {desconto.toFixed(2)}</span>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-surface-border pt-3 text-lg font-extrabold text-ink-900">
              <span>Total parcial</span>
              <span>R$ {total.toFixed(2)}</span>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-ink-500">
            A forma de consumo (entrega, retirada ou mesa) e eventual taxa de entrega são definidas
            na próxima etapa.
          </p>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700"
          >
            Avançar para finalizar
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </aside>
      </div>
    </div>
  )
}
