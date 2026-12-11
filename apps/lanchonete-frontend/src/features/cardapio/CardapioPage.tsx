import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronRight,
  ClipboardList,
  Clock,
  Flame,
  MessageCircle,
  Search,
  ShoppingCart,
  Sparkles,
  Store,
  TicketPercent,
  Truck,
  UtensilsCrossed,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import { extrairDigitosTelefone, formatarTelefone } from '../../shared/telefone'
import type { Categoria, ConfiguracaoLoja, Produto } from '../../types/catalogo'
import { useCarrinho } from '../carrinho/useCarrinho'
import { listarCategorias, listarProdutos, obterConfiguracaoLoja } from './catalogoService'

const SKELETON_DESTAQUES = [1, 2, 3, 4]
const SKELETON_CARDS = [1, 2, 3, 4, 5, 6]
const FOTO_HERO_BURGER = '/images/hero-burger-explosao.jpg'
const FOTO_COMBO_BANNER = '/images/combo-especial-explosao.jpg'

const FORMATADOR_PRECO = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function formatarValorSemSimbolo(valor: number): string {
  return FORMATADOR_PRECO.format(Number(valor) || 0)
}

function selecionarDestaques(produtos: Produto[], categorias: Categoria[]): Produto[] {
  if (produtos.length <= 4) return produtos

  const idsPrioritarios = new Set(
    categorias
      .filter((c) => /hamb|burger|lanche|combo|artesanal/i.test(c.nome))
      .map((c) => c.id),
  )

  const prioritarios = produtos.filter((p) => idsPrioritarios.has(p.categoriaId))
  const outros = produtos.filter((p) => !idsPrioritarios.has(p.categoriaId))
  return [...prioritarios, ...outros].slice(0, 4)
}

function construirWhatsAppOferta(whatsappBruto?: string | null): {
  rotulo: string
  url: string
} | null {
  if (!whatsappBruto) return null
  const digitos = extrairDigitosTelefone(whatsappBruto)
  if (digitos.length < 10 || digitos.length > 15) return null

  const comDdi = digitos.length <= 11 ? `55${digitos}` : digitos
  const semDdi = digitos.length > 11 && digitos.startsWith('55') ? digitos.slice(2) : digitos
  const texto = 'Olá! Vi os Combos Especiais no site da Explosão de Sabor e quero fazer um pedido!'
  return {
    rotulo: formatarTelefone(semDdi),
    url: `https://wa.me/${comDdi}?text=${encodeURIComponent(texto)}`,
  }
}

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
  const location = useLocation()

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

  // Suporta navegação com âncora vinda de outras páginas (/#cardapio ou /#ofertas)
  useEffect(() => {
    if (!location.hash) return
    const idAlvo = location.hash.replace('#', '')
    const elemento = document.getElementById(idAlvo)
    if (elemento) {
      elemento.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash])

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

  const destaques = selecionarDestaques(produtos, categorias)
  const whatsappOferta = construirWhatsAppOferta(configLoja?.whatsappLoja)
  const categoriaCombos = categorias.find((c) => /combo|oferta/i.test(c.nome)) ?? null

  function handleAdicionarRapido(produto: Produto) {
    adicionar(produto, 1)
    notificar(`${produto.nome} adicionado ao carrinho!`)
  }

  function rolarParaCardapio(idCategoria?: number | null) {
    if (idCategoria !== undefined) {
      setCategoriaSelecionada(idCategoria)
    }
    document.getElementById('cardapio')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO FULL-BLEED ESCURO NA BRASA */}
      <section className="relative overflow-hidden bg-brand-950 text-white">
        {/* Luzes de brasa e textura decorativa sutil */}
        <div
          className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-brasa-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 -left-20 h-72 w-72 rounded-full bg-brand-600/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25px 25px, #ffb800 2px, transparent 0), radial-gradient(circle at 75px 75px, #ffffff 1.5px, transparent 0)',
            backgroundSize: '100px 100px',
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pt-8 pb-16 sm:px-6 md:pt-12 md:pb-24 lg:grid-cols-12">
          {/* Coluna Esquerda: Chamada Principal + Status Vivo da Loja */}
          <div className="space-y-5 text-center lg:col-span-6 lg:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              {configLoja ? (
                configLoja.lojaAberta ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-alface-600 px-3.5 py-1 text-xs font-extrabold text-white shadow-sm">
                    <span
                      className="h-2 w-2 animate-pulse rounded-full bg-white"
                      aria-hidden="true"
                    />
                    Loja Aberta agora
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1 text-xs font-extrabold text-white ring-1 ring-white/30">
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    Loja Fechada no momento
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-extrabold text-cheddar-400">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  100% Artesanal na Brasa
                </span>
              )}

              {configLoja && (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-cheddar-100">
                    <Clock className="h-3.5 w-3.5 text-cheddar-400" aria-hidden="true" />
                    ~{configLoja.tempoEstimadoMinutos} min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-cheddar-100">
                    <Truck className="h-3.5 w-3.5 text-cheddar-400" aria-hidden="true" />
                    Entrega R$ {formatarValorSemSimbolo(configLoja.taxaEntregaPadrao)}
                  </span>
                </>
              )}
            </div>

            {/* Tipografia expressiva inspirada na arte */}
            <div className="inline-block lg:-rotate-2">
              <h1 className="leading-[0.95] font-black tracking-tight uppercase">
                <span className="block text-xl text-white sm:text-2xl">O hambúrguer</span>
                <span className="mt-0.5 block text-2xl text-cheddar-400 sm:text-3xl">
                  que faz sua
                </span>
                <span className="mt-1 block text-5xl text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] sm:text-6xl lg:text-7xl">
                  FOME
                </span>
                <span className="block text-4xl text-cheddar-500 drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] sm:text-5xl lg:text-6xl">
                  EXPLODIR!
                </span>
              </h1>
            </div>

            <p className="mx-auto max-w-lg text-sm leading-relaxed font-medium text-white/80 sm:text-base lg:mx-0">
              Sabor incomparável, queijo derretendo e qualidade em cada mordida! Peça para entrega,
              retirada ou direto na sua mesa — sem precisar criar conta.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1 lg:justify-start">
              <button
                type="button"
                onClick={() => rolarParaCardapio()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-cheddar-500 to-cheddar-400 px-7 py-3.5 text-sm font-black text-ink-900 shadow-lg ring-2 ring-cheddar-400/50 transition hover:scale-[1.02] hover:from-cheddar-400 hover:to-cheddar-500 sm:text-base"
              >
                <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                Faça seu pedido agora
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <Link
                to="/pedido/acompanhar"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3.5 text-xs font-extrabold text-white transition hover:border-cheddar-400 hover:bg-white/10 hover:text-cheddar-400 sm:text-sm"
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Acompanhar meu pedido
              </Link>
            </div>
          </div>

          {/* Coluna Direita: Arte do Hambúrguer Duplo na Brasa */}
          <div className="relative lg:col-span-6">
            <div
              className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-brand-600/35 via-brasa-500/30 to-cheddar-500/25 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative mx-auto max-w-md overflow-hidden rounded-3xl border border-white/10 bg-brand-950 shadow-2xl lg:max-w-none">
              <img
                src={FOTO_HERO_BURGER}
                alt="Hambúrguer duplo artesanal com cheddar derretido e bacon crocante"
                className="h-72 w-full object-cover sm:h-88 lg:h-96"
              />
              <div
                className="pointer-events-none absolute inset-0 ring-1 ring-white/10 ring-inset"
                aria-hidden="true"
              />
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-brand-950/85 px-3.5 py-1.5 text-xs font-extrabold text-cheddar-400 backdrop-blur-xs">
                <Flame className="h-3.5 w-3.5 text-brasa-500" aria-hidden="true" />
                Feito na hora na chapa quente
              </span>
            </div>
          </div>
        </div>

        {/* Divisor orgânico rasgado/ondulado na transição para o fundo creme (#FAF8F5) */}
        <svg
          viewBox="0 0 1440 54"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block h-7 w-full text-surface-bg sm:h-11"
        >
          <path
            fill="currentColor"
            d="M0,24L60,30C120,36,240,48,360,46C480,44,600,28,720,22C840,16,960,20,1080,28C1200,36,1320,44,1380,48L1440,52L1440,54L0,54Z"
          />
        </svg>
      </section>

      {/* Avisos globais (loja fechada / erro) */}
      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        {configLoja && !configLoja.lojaAberta && (
          <AlertMessage
            tipo="info"
            mensagem="Estamos fechados para novos pedidos online neste momento, mas você já pode explorar nossas ofertas e cardápio!"
          />
        )}
        {erro && (
          <div className="mt-3">
            <AlertMessage tipo="erro" mensagem={erro} />
          </div>
        )}
      </div>

      {/* 2. VITRINE "NOSSOS DESTAQUES" (Cards escuros de alto contraste igual à referência) */}
      {(carregando || destaques.length > 0) && (
        <section aria-labelledby="titulo-destaques" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="mb-7 flex items-center justify-center gap-3 text-center">
            <span className="flex items-center gap-1 text-brand-600" aria-hidden="true">
              <span className="h-1 w-5 -rotate-12 rounded-full bg-brand-600" />
              <span className="h-1 w-3 rotate-12 rounded-full bg-cheddar-500" />
            </span>
            <h2
              id="titulo-destaques"
              className="text-2xl font-black tracking-tight text-ink-900 italic sm:text-3xl"
            >
              Nossos Destaques
            </h2>
            <span className="flex items-center gap-1 text-brand-600" aria-hidden="true">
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
                const itemNoCarrinho = itens.find((i) => i.produto.id === produto.id)
                const fotoValida =
                  produto.fotoUrl && !fotosComErro[produto.id] ? produto.fotoUrl : FOTO_HERO_BURGER

                return (
                  <article
                    key={produto.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-brand-900 bg-brand-950 text-white shadow-lg transition duration-200 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <Link
                      to={`/produto/${produto.id}`}
                      className="relative block h-44 w-full overflow-hidden bg-brand-900"
                    >
                      <img
                        src={fotoValida}
                        alt={produto.nome}
                        onError={() =>
                          setFotosComErro((atual) => ({ ...atual, [produto.id]: true }))
                        }
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-brand-950 to-transparent"
                        aria-hidden="true"
                      />
                      {itemNoCarrinho && (
                        <span className="absolute top-2.5 right-2.5 rounded-full bg-cheddar-500 px-2.5 py-0.5 text-[11px] font-black text-ink-900 shadow-sm">
                          {itemNoCarrinho.quantidade}x no carrinho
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
                        <span className="text-left text-lg font-black text-white">
                          <small className="mr-1 text-xs font-extrabold text-cheddar-400">R$</small>
                          {formatarValorSemSimbolo(produto.preco)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleAdicionarRapido(produto)}
                          aria-label={`Adicionar ${produto.nome} ao carrinho`}
                          className="inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-brand-500"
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
      )}

      {/* 3. FAIXA PROMOCIONAL VERMELHA FULL-BLEED ("COMBOS ESPECIAIS!") */}
      <section
        id="ofertas"
        aria-label="Combos especiais e ofertas"
        className="relative my-4 overflow-hidden bg-gradient-to-r from-brand-700 via-brand-600 to-brand-700 text-white"
      >
        {/* Onda superior */}
        <svg
          viewBox="0 0 1440 36"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block h-5 w-full text-surface-bg sm:h-7"
        >
          <path
            fill="currentColor"
            d="M0,36L120,26C240,16,480,0,720,4C960,8,1200,28,1320,34L1440,36L1440,0L0,0Z"
          />
        </svg>

        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:py-8">
          {/* Coluna Esquerda: Título Combos Especiais + Cupom */}
          <div className="space-y-3 text-center lg:col-span-4 lg:text-left">
            <div className="inline-block lg:-rotate-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-950/40 px-3 py-1 text-xs font-extrabold text-cheddar-400">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Oferta da Casa
              </span>
              <h2 className="mt-2 leading-none font-black tracking-tight uppercase italic">
                <span className="block text-4xl text-cheddar-400 drop-shadow-sm sm:text-5xl">
                  COMBOS
                </span>
                <span className="block text-3xl text-white drop-shadow-sm sm:text-4xl">
                  ESPECIAIS!
                </span>
              </h2>
            </div>

            <p className="text-base font-extrabold text-white/95 italic">
              Mais sabor, mais economia!
            </p>

            <div className="inline-flex items-center gap-2 rounded-xl border border-cheddar-400/40 bg-brand-950/35 px-3.5 py-2 text-xs font-bold text-cheddar-100">
              <TicketPercent className="h-4 w-4 shrink-0 text-cheddar-400" aria-hidden="true" />
              <span>
                Tem cupom? Aplique <strong className="text-cheddar-400">DEMO10</strong> direto no
                carrinho!
              </span>
            </div>
          </div>

          {/* Coluna Central: Arte do Combo (Burger + Batata + Refrigerante) */}
          <div className="lg:col-span-4">
            <div className="mx-auto max-w-xs overflow-hidden rounded-2xl border-2 border-cheddar-500/40 bg-brand-900 shadow-xl sm:max-w-sm">
              <img
                src={FOTO_COMBO_BANNER}
                alt="Combo especial com hambúrguer artesanal, batata frita crocante e refrigerante gelado"
                className="h-52 w-full object-cover sm:h-56"
              />
            </div>
          </div>

          {/* Coluna Direita: Placa amarela "Peça já o seu!" com WhatsApp vivo + botão cardápio */}
          <div className="lg:col-span-4">
            <div className="mx-auto max-w-sm rounded-2xl bg-cheddar-500 p-5 text-center text-ink-900 shadow-xl lg:rotate-1">
              <p className="text-xl font-black text-brand-700 italic">Peça já o seu!</p>
              <p className="mt-0.5 text-xs font-bold text-ink-700">
                Pelo site sem fila ou fale com nosso balcão:
              </p>

              <div className="mt-3.5 space-y-2.5">
                {whatsappOferta && (
                  <a
                    href={whatsappOferta.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-surface-card px-4 py-2.5 text-base font-black text-ink-900 shadow-xs transition hover:scale-[1.01] hover:bg-alface-100"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-alface-600 text-white">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {whatsappOferta.rotulo}
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => rolarParaCardapio(categoriaCombos ? categoriaCombos.id : null)}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-950 px-4 py-2.5 text-xs font-extrabold text-cheddar-400 shadow-xs transition hover:bg-ink-900"
                >
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  {categoriaCombos ? 'Ver combos no cardápio' : 'Montar meu pedido agora'}
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Onda inferior */}
        <svg
          viewBox="0 0 1440 36"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block h-5 w-full text-surface-bg sm:h-7"
        >
          <path
            fill="currentColor"
            d="M0,12L120,20C240,28,480,36,720,30C960,24,1200,8,1320,4L1440,0L1440,36L0,36Z"
          />
        </svg>
      </section>

      {/* 4. CARDÁPIO COMPLETO COM CATEGORIAS E BUSCA */}
      <section
        id="cardapio"
        aria-labelledby="titulo-cardapio-completo"
        className="mx-auto max-w-6xl scroll-mt-20 space-y-6 px-4 pt-6 pb-14 sm:px-6"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-surface-border pb-5 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-extrabold tracking-wider text-brand-600 uppercase">
              Escolha e personalize
            </span>
            <h2
              id="titulo-cardapio-completo"
              className="mt-1 text-2xl font-black tracking-tight text-ink-900 sm:text-3xl"
            >
              Cardápio Completo
            </h2>
            <p className="mt-1 text-xs text-ink-500 sm:text-sm">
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
              onChange={(e) => setBusca(e.target.value)}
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
            onClick={() => setCategoriaSelecionada(null)}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
              categoriaSelecionada === null
                ? 'bg-brand-600 text-white shadow-xs'
                : 'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600 hover:text-brand-600'
            }`}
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
                onClick={() => setCategoriaSelecionada(cat.id)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                  ativa
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600 hover:text-brand-600'
                }`}
              >
                {cat.nome}
              </button>
            )
          })}
        </div>

        {/* Grade Completa de Produtos */}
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
                  className="group flex flex-col rounded-2xl border border-surface-border bg-surface-card p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-brand-600/40 hover:shadow-md"
                >
                  <Link
                    to={`/produto/${produto.id}`}
                    className="relative mb-3.5 flex h-48 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-950 via-brand-900 to-ink-900 text-cheddar-400"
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
                      <UtensilsCrossed className="h-12 w-12 opacity-70" aria-hidden="true" />
                    )}

                    {catNome && (
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-brand-950/85 px-2.5 py-0.5 text-[11px] font-bold text-cheddar-400 backdrop-blur-xs">
                        {catNome}
                      </span>
                    )}

                    {itemNoCarrinho && (
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-cheddar-500 px-2.5 py-0.5 text-[11px] font-black text-ink-900 shadow-xs">
                        {itemNoCarrinho.quantidade} no carrinho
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
                    {produto.descricao ||
                      'Preparado na hora com ingredientes selecionados da casa.'}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-surface-border/70 pt-3">
                    <span className="text-lg font-black text-ink-900">
                      <small className="mr-1 text-xs font-extrabold text-brand-600">R$</small>
                      {formatarValorSemSimbolo(produto.preco)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleAdicionarRapido(produto)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-extrabold text-white shadow-2xs transition hover:bg-brand-700"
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
    </div>
  )
}
