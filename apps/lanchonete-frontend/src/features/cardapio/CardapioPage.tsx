import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Flame, Plus, Search, Store, Truck, UtensilsCrossed } from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import logoExplosao from '../../assets/logo-explosao-de-sabor.jpg'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import type { Categoria, ConfiguracaoLoja, Produto } from '../../types/catalogo'
import { useCarrinho } from '../carrinho/useCarrinho'
import { listarCategorias, listarProdutos, obterConfiguracaoLoja } from './catalogoService'

const SKELETON_CARDS = [1, 2, 3, 4, 5, 6]

export default function CardapioPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [configLoja, setConfigLoja] = useState<ConfiguracaoLoja | null>(null)
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<number | null>(null)
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [fotosComErro, setFotosComErro] = useState<Record<number, boolean>>({})

  const { itens, adicionar } = useCarrinho()
  const { notificar } = useToast()

  useEffect(() => {
    let ativo = true
    Promise.all([listarCategorias(), listarProdutos(true), obterConfiguracaoLoja()])
      .then(([cats, prods, cfg]) => {
        if (!ativo) return
        setCategorias(cats)
        setProdutos(prods)
        setConfigLoja(cfg)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Não foi possível carregar o cardápio.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  const termo = busca.trim().toLowerCase()
  const produtosFiltrados = produtos.filter((produto) => {
    const bateCategoria =
      categoriaSelecionada === null || produto.categoriaId === categoriaSelecionada
    const bateBusca =
      !termo ||
      produto.nome.toLowerCase().includes(termo) ||
      (produto.descricao ?? '').toLowerCase().includes(termo)
    return bateCategoria && bateBusca
  })

  function handleAdicionarRapido(produto: Produto) {
    adicionar(produto, 1)
    notificar(`${produto.nome} adicionado ao carrinho!`)
  }

  return (
    <div className="space-y-6">
      {/* Banner Hero Explosão de Sabor */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 p-6 text-white shadow-md sm:p-8">
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-cheddar-500/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {configLoja ? (
                configLoja.lojaAberta ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-alface-600 px-3 py-1 text-xs font-bold text-white">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden="true" />
                    Loja Aberta
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white ring-1 ring-white/30">
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    Loja Fechada no momento
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-cheddar-400">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  Feito na hora
                </span>
              )}

              {configLoja && (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cheddar-100">
                    <Clock className="h-3.5 w-3.5 text-cheddar-400" aria-hidden="true" />
                    ~{configLoja.tempoEstimadoMinutos} min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cheddar-100">
                    <Truck className="h-3.5 w-3.5 text-cheddar-400" aria-hidden="true" />
                    Entrega R$ {Number(configLoja.taxaEntregaPadrao).toFixed(2)}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              Cardápio Explosão de Sabor
            </h1>
            <p className="text-sm leading-relaxed text-white/80 sm:text-base">
              Hambúrgueres artesanais na brasa, porções crocantes e bebidas geladas. Peça para
              entrega, retirada no balcão ou direto na sua mesa — sem criar conta.
            </p>
          </div>

          <img
            src={logoExplosao}
            alt="Logo Explosão de Sabor"
            className="hidden h-28 w-28 shrink-0 rounded-2xl border-3 border-cheddar-500 bg-white object-cover shadow-lg md:block"
          />
        </div>
      </section>

      {configLoja && !configLoja.lojaAberta && (
        <AlertMessage
          tipo="info"
          mensagem="Estamos fechados para novos pedidos online neste momento. Você ainda pode consultar nosso cardápio completo!"
        />
      )}

      {erro && <AlertMessage tipo="erro" mensagem={erro} />}

      {/* Filtros por Categoria + Busca */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorias do cardápio">
          <button
            type="button"
            onClick={() => setCategoriaSelecionada(null)}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
              categoriaSelecionada === null
                ? 'bg-brand-950 text-white shadow-xs'
                : 'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600 hover:text-brand-600'
            }`}
          >
            Todos ({produtos.length})
          </button>

          {categorias.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoriaSelecionada(cat.id)}
              className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                categoriaSelecionada === cat.id
                  ? 'bg-brand-950 text-white shadow-xs'
                  : 'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600 hover:text-brand-600'
              }`}
            >
              {cat.nome}
            </button>
          ))}
        </div>

        <div className="relative w-full md:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar lanche ou ingrediente..."
            aria-label="Buscar no cardápio"
            className="w-full rounded-full border border-surface-border bg-surface-card py-2 pr-4 pl-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
          />
        </div>
      </div>

      {/* Grade de Produtos */}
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
                onClick={() => {
                  setCategoriaSelecionada(null)
                  setBusca('')
                }}
                className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg px-4 py-2 text-xs font-bold text-ink-900 transition hover:border-brand-600 hover:text-brand-600"
              >
                Limpar filtros
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {produtosFiltrados.map((produto) => {
            const itemNoCarrinho = itens.find((i) => i.produto.id === produto.id)
            const catNome =
              produto.categoria?.nome ??
              categorias.find((c) => c.id === produto.categoriaId)?.nome
            const exibirFoto = produto.fotoUrl && !fotosComErro[produto.id]

            return (
              <article
                key={produto.id}
                className="group flex flex-col rounded-2xl border border-surface-border bg-surface-card p-4 shadow-2xs transition hover:border-brand-600/40 hover:shadow-md"
              >
                <Link
                  to={`/produto/${produto.id}`}
                  className="relative mb-3.5 flex h-44 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-cheddar-100 to-brasa-100 text-brasa-600"
                >
                  {exibirFoto ? (
                    <img
                      src={produto.fotoUrl!}
                      alt={produto.nome}
                      onError={() =>
                        setFotosComErro((atual) => ({ ...atual, [produto.id]: true }))
                      }
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <UtensilsCrossed className="h-12 w-12 opacity-65" aria-hidden="true" />
                  )}

                  {catNome && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-brand-950/80 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                      {catNome}
                    </span>
                  )}

                  {itemNoCarrinho && (
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-cheddar-500 px-2.5 py-0.5 text-[11px] font-extrabold text-ink-900 shadow-xs">
                      {itemNoCarrinho.quantidade} no carrinho
                    </span>
                  )}
                </Link>

                <Link
                  to={`/produto/${produto.id}`}
                  className="text-lg font-extrabold tracking-tight text-ink-900 transition group-hover:text-brand-600"
                >
                  <h2>{produto.nome}</h2>
                </Link>

                <p className="mt-1 mb-4 line-clamp-2 text-xs leading-relaxed text-ink-500 sm:text-sm">
                  {produto.descricao || 'Preparado na hora com ingredientes selecionados da casa.'}
                </p>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-surface-border/70 pt-3">
                  <span className="text-lg font-extrabold text-ink-900">
                    R$ {Number(produto.preco).toFixed(2)}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleAdicionarRapido(produto)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-brand-700"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Adicionar
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
