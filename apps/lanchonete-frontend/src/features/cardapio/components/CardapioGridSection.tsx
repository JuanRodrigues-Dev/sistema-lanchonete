import { Link } from 'react-router-dom'
import { Search, ShoppingCart, UtensilsCrossed } from 'lucide-react'
import { cn } from '../../../shared/cn'
import { formatarValorDecimal } from '../../../shared/formatacao'
import { EmptyState } from '../../../shared/feedback/EmptyState'
import { Skeleton } from '../../../shared/feedback/Skeleton'
import type { Categoria, Produto } from '../../../types/catalogo'

const SKELETON_CARDS = [1, 2, 3, 4, 5, 6]

interface CardapioGridSectionProps {
  categorias: Categoria[]
  produtos: Produto[]
  produtosFiltrados: Produto[]
  categoriaSelecionada: number | null
  busca: string
  carregando: boolean
  fotosComErro: Record<number, boolean>
  quantidadesNoCarrinho: Map<number, number>
  onSelecionarCategoria: (id: number | null) => void
  onChangeBusca: (termo: string) => void
  onAdicionar: (produto: Produto) => void
  onErroFoto: (produtoId: number) => void
  onLimparFiltros: () => void
}

export function CardapioGridSection({
  categorias,
  produtos,
  produtosFiltrados,
  categoriaSelecionada,
  busca,
  carregando,
  fotosComErro,
  quantidadesNoCarrinho,
  onSelecionarCategoria,
  onChangeBusca,
  onAdicionar,
  onErroFoto,
  onLimparFiltros,
}: CardapioGridSectionProps) {
  return (
    <section
      id="cardapio"
      aria-labelledby="titulo-cardapio-completo"
      className="mx-auto max-w-6xl scroll-mt-20 space-y-6 px-4 pt-6 pb-14 sm:px-6"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-surface-border pb-5 md:flex-row md:items-end">
        <div>
          <h2
            id="titulo-cardapio-completo"
            className="text-2xl font-black tracking-tight text-ink-900 sm:text-3xl"
          >
            Cardápio completo
          </h2>
          <p className="mt-1 max-w-[55ch] text-xs text-ink-500 sm:text-sm">
            Toque em qualquer item para incluir observações (ex.: <em>sem cebola</em>) ou adicione
            direto ao carrinho.
          </p>
        </div>

        <div className="relative w-full md:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busca}
            onChange={(e) => onChangeBusca(e.target.value)}
            placeholder="Buscar lanche, combo ou ingrediente..."
            aria-label="Buscar no cardápio"
            className="w-full rounded-full border border-surface-border bg-surface-card py-2.5 pr-4 pl-10 text-sm font-medium text-ink-900 shadow-2xs placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
          />
        </div>
      </div>

      {/* Pílulas de Categorias */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorias do cardápio">
        <button
          type="button"
          role="tab"
          aria-selected={categoriaSelecionada === null}
          onClick={() => onSelecionarCategoria(null)}
          className={cn(
            'cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold whitespace-nowrap transition duration-200 active:scale-[0.98] sm:text-sm',
            categoriaSelecionada === null
              ? 'bg-brand-600 text-white shadow-xs'
              : 'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600 hover:text-brand-600',
          )}
        >
          Todos ({produtos.length})
        </button>

        {categorias.map((cat) => {
          const ativa = categoriaSelecionada === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={ativa}
              onClick={() => onSelecionarCategoria(cat.id)}
              className={cn(
                'cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold whitespace-nowrap transition duration-200 active:scale-[0.98] sm:text-sm',
                ativa
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600 hover:text-brand-600',
              )}
            >
              {cat.nome}
            </button>
          )
        })}
      </div>

      {carregando ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SKELETON_CARDS.map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-2xs"
            >
              <Skeleton className="mb-4 h-44 w-full rounded-xl" />
              <Skeleton className="mb-2 h-5 w-2/3" />
              <Skeleton className="mb-4 h-4 w-full" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : produtosFiltrados.length === 0 ? (
        <EmptyState
          icone={<UtensilsCrossed className="h-6 w-6" aria-hidden="true" />}
          titulo="Nenhum item encontrado"
          descricao="Não encontramos produtos disponíveis para o filtro ou busca selecionada."
          acao={
            (categoriaSelecionada !== null || busca) && (
              <button
                type="button"
                onClick={onLimparFiltros}
                className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg px-4 py-2 text-xs font-bold text-ink-900 transition active:scale-[0.98] hover:border-brand-600 hover:text-brand-600"
              >
                Limpar filtros
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {produtosFiltrados.map((produto) => {
            const qtdCarrinho = quantidadesNoCarrinho.get(produto.id) ?? 0
            const catNome =
              produto.categoria?.nome ??
              categorias.find((c) => c.id === produto.categoriaId)?.nome
            const exibirFoto = produto.fotoUrl && !fotosComErro[produto.id]

            return (
              <article
                key={produto.id}
                className="group flex flex-col rounded-2xl border border-surface-border bg-surface-card p-4 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-brand-600/40 hover:shadow-md hover:shadow-brand-950/10"
              >
                <Link
                  to={`/produto/${produto.id}`}
                  className="relative mb-3.5 flex h-48 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-950 via-brand-900 to-ink-900 text-cheddar-400"
                >
                  {exibirFoto ? (
                    <img
                      src={produto.fotoUrl!}
                      alt={produto.nome}
                      onError={() => onErroFoto(produto.id)}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <UtensilsCrossed className="h-12 w-12 opacity-70" aria-hidden="true" />
                  )}

                  {catNome && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-brand-950/85 px-2.5 py-0.5 text-[11px] font-bold text-cheddar-400 backdrop-blur-xs">
                      {catNome}
                    </span>
                  )}

                  {qtdCarrinho > 0 && (
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-cheddar-500 px-2.5 py-0.5 text-[11px] font-black tabular-nums text-ink-900 shadow-xs">
                      {qtdCarrinho} no carrinho
                    </span>
                  )}
                </Link>

                <Link
                  to={`/produto/${produto.id}`}
                  className="text-lg font-extrabold tracking-tight text-ink-900 transition group-hover:text-brand-600"
                >
                  <h3>{produto.nome}</h3>
                </Link>

                <p className="mt-1 mb-4 line-clamp-2 text-xs leading-relaxed text-ink-500 sm:text-sm">
                  {produto.descricao || 'Preparado na hora com ingredientes selecionados da casa.'}
                </p>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-surface-border/70 pt-3">
                  <span className="text-lg font-black tabular-nums text-ink-900">
                    <small className="mr-1 text-xs font-extrabold text-brand-600">R$</small>
                    {formatarValorDecimal(produto.preco)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onAdicionar(produto)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-extrabold whitespace-nowrap text-white shadow-2xs transition duration-200 active:scale-[0.98] hover:bg-brand-700"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                    Adicionar
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
