import { Plus, Search, UtensilsCrossed } from 'lucide-react'
import { cn } from '../../../shared/cn'
import { formatarMoeda } from '../../../shared/formatacao'
import { EmptyState } from '../../../shared/feedback/EmptyState'
import { Skeleton } from '../../../shared/feedback/Skeleton'
import type { Categoria, Produto } from '../../../types/catalogo'

interface PdvCatalogoGridProps {
  categorias: Categoria[]
  produtos: Produto[]
  quantidadePorProduto: Map<number, number>
  categoriaAtiva: number | null
  busca: string
  carregando: boolean
  onSelectCategoria: (id: number | null) => void
  onChangeBusca: (valor: string) => void
  onAdicionarProduto: (produto: Produto) => void
}

export function PdvCatalogoGrid({
  categorias,
  produtos,
  quantidadePorProduto,
  categoriaAtiva,
  busca,
  carregando,
  onSelectCategoria,
  onChangeBusca,
  onAdicionarProduto,
}: PdvCatalogoGridProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busca}
            onChange={(e) => onChangeBusca(e.target.value)}
            placeholder="Buscar produto no PDV..."
            aria-label="Buscar produto no PDV"
            className="w-full rounded-xl border border-surface-border bg-surface-bg py-2.5 pr-4 pl-10 text-sm font-semibold text-ink-900 transition outline-none focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Categorias do PDV">
          <button
            type="button"
            role="tab"
            aria-selected={categoriaAtiva === null}
            onClick={() => onSelectCategoria(null)}
            className={cn(
              'cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-[0.98]',
              categoriaAtiva === null
                ? 'bg-brand-600 text-white shadow-xs'
                : 'bg-surface-bg text-ink-700 hover:text-brand-600',
            )}
          >
            Todos
          </button>
          {categorias.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={categoriaAtiva === cat.id}
              onClick={() => onSelectCategoria(cat.id)}
              className={cn(
                'cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-[0.98]',
                categoriaAtiva === cat.id
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'bg-surface-bg text-ink-700 hover:text-brand-600',
              )}
            >
              {cat.nome}
            </button>
          ))}
        </div>
      </div>

      {carregando ? (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : produtos.length === 0 ? (
        <EmptyState
          icone={<UtensilsCrossed className="h-6 w-6" aria-hidden="true" />}
          titulo="Nenhum produto encontrado"
          descricao="Tente outro termo de busca ou selecione outra categoria."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {produtos.map((produto) => {
            const qtdNaComanda = quantidadePorProduto.get(produto.id) ?? 0
            return (
              <button
                key={produto.id}
                type="button"
                onClick={() => onAdicionarProduto(produto)}
                className={cn(
                  'group relative flex cursor-pointer flex-col justify-between rounded-2xl border bg-surface-card p-4 text-left shadow-xs transition duration-200 active:scale-[0.98] hover:-translate-y-0.5 hover:border-brand-600 hover:shadow-md',
                  qtdNaComanda > 0
                    ? 'border-brand-600 ring-2 ring-brand-600/15'
                    : 'border-surface-border',
                )}
              >
                {qtdNaComanda > 0 && (
                  <span className="absolute -top-2 -right-2 inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-extrabold tabular-nums text-white shadow-xs">
                    {qtdNaComanda}x
                  </span>
                )}

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-ink-400 uppercase">
                    {produto.categoria?.nome ?? 'Cardápio'}
                  </span>
                  <h3 className="line-clamp-2 text-sm font-extrabold text-ink-900 group-hover:text-brand-600">
                    {produto.nome}
                  </h3>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-surface-border pt-2.5">
                  <span className="text-sm font-extrabold tabular-nums text-brand-600">
                    {formatarMoeda(produto.preco)}
                  </span>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-bg text-ink-700 transition group-hover:bg-brand-600 group-hover:text-white">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
