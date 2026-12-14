import { Link } from 'react-router-dom'
import { ShoppingCart } from 'lucide-react'
import { formatarValorDecimal } from '../../../shared/formatacao'
import { Skeleton } from '../../../shared/feedback/Skeleton'
import type { Produto } from '../../../types/catalogo'

const SKELETON_DESTAQUES = [1, 2, 3, 4]
const FOTO_FALLBACK = '/images/hero-burger-explosao.jpg'

interface DestaquesSectionProps {
  destaques: Produto[]
  carregando: boolean
  fotosComErro: Record<number, boolean>
  quantidadesNoCarrinho: Map<number, number>
  onAdicionar: (produto: Produto) => void
  onErroFoto: (produtoId: number) => void
}

export function DestaquesSection({
  destaques,
  carregando,
  fotosComErro,
  quantidadesNoCarrinho,
  onAdicionar,
  onErroFoto,
}: DestaquesSectionProps) {
  if (!carregando && destaques.length === 0) return null

  return (
    <section
      aria-labelledby="titulo-destaques"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="mb-7 flex items-center justify-center gap-3 text-center">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-1 w-5 -rotate-12 rounded-full bg-brand-600" />
          <span className="h-1 w-3 rotate-12 rounded-full bg-cheddar-500" />
        </span>
        <h2
          id="titulo-destaques"
          className="pb-1 text-2xl leading-[1.15] font-black tracking-tight text-ink-900 italic sm:text-3xl"
        >
          Nossos Destaques
        </h2>
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-1 w-3 -rotate-12 rounded-full bg-cheddar-500" />
          <span className="h-1 w-5 rotate-12 rounded-full bg-brand-600" />
        </span>
      </div>

      {carregando ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SKELETON_DESTAQUES.map((n) => (
            <Skeleton key={n} className="h-80 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {destaques.map((produto) => {
            const qtdCarrinho = quantidadesNoCarrinho.get(produto.id) ?? 0
            const fotoValida =
              produto.fotoUrl && !fotosComErro[produto.id] ? produto.fotoUrl : FOTO_FALLBACK

            return (
              <article
                key={produto.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-brand-900 bg-brand-950 text-white shadow-lg shadow-brand-950/15 transition duration-200 hover:-translate-y-1 hover:shadow-xl"
              >
                <Link
                  to={`/produto/${produto.id}`}
                  className="relative block h-44 w-full overflow-hidden bg-brand-900"
                >
                  <img
                    src={fotoValida}
                    alt={produto.nome}
                    onError={() => onErroFoto(produto.id)}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-brand-950 to-transparent"
                    aria-hidden="true"
                  />
                  {qtdCarrinho > 0 && (
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-cheddar-500 px-2.5 py-0.5 text-[11px] font-black tabular-nums text-ink-900 shadow-sm">
                      {qtdCarrinho}x no carrinho
                    </span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col px-4 pt-2 pb-4 text-center">
                  <Link
                    to={`/produto/${produto.id}`}
                    className="text-base font-extrabold tracking-tight text-white transition group-hover:text-cheddar-400"
                  >
                    <h3>{produto.nome}</h3>
                  </Link>

                  <p className="mt-1.5 mb-4 line-clamp-2 text-xs leading-relaxed text-white/70">
                    {produto.descricao ||
                      'Preparado na hora com blend artesanal, queijo derretido e molho especial.'}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <span className="text-left text-lg font-black tabular-nums text-white">
                      <small className="mr-1 text-xs font-extrabold text-cheddar-400">R$</small>
                      {formatarValorDecimal(produto.preco)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onAdicionar(produto)}
                      aria-label={`Adicionar ${produto.nome} ao carrinho`}
                      className="inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition duration-200 active:scale-[0.96] hover:bg-brand-500"
                    >
                      <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
