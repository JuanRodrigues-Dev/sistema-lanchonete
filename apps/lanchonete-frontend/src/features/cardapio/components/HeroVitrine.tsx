import { Link } from 'react-router-dom'
import { ChevronRight, ClipboardList, Clock, Flame, ShoppingCart, Store, Truck } from 'lucide-react'
import { formatarValorDecimal } from '../../../shared/formatacao'
import type { ConfiguracaoLoja } from '../../../types/catalogo'

const FOTO_HERO_BURGER = '/images/hero-burger-explosao.jpg'

interface HeroVitrineProps {
  configLoja: ConfiguracaoLoja | null
  onExplorarCardapio: () => void
}

export function HeroVitrine({ configLoja, onExplorarCardapio }: HeroVitrineProps) {
  return (
    <section className="relative overflow-hidden bg-brand-950 text-white">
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

      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pt-7 pb-14 sm:px-6 md:pt-10 md:pb-18 lg:grid-cols-12">
        {/* Coluna Esquerda: Status Vivo + Manchete + CTAs (cabe na 1ª dobra) */}
        <div className="animate-entrar space-y-5 text-center lg:col-span-6 lg:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
            {configLoja ? (
              configLoja.lojaAberta ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-alface-600 px-3.5 py-1 text-xs font-extrabold text-white shadow-sm">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden="true" />
                  Loja aberta agora
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1 text-xs font-extrabold text-white ring-1 ring-white/30">
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  Loja fechada no momento
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-extrabold text-cheddar-400">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                100% artesanal na brasa
              </span>
            )}

            {configLoja && (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-bold tabular-nums text-cheddar-100">
                  <Clock className="h-3.5 w-3.5 text-cheddar-400" aria-hidden="true" />
                  ~{configLoja.tempoEstimadoMinutos} min
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-bold tabular-nums text-cheddar-100">
                  <Truck className="h-3.5 w-3.5 text-cheddar-400" aria-hidden="true" />
                  Entrega R$ {formatarValorDecimal(configLoja.taxaEntregaPadrao)}
                </span>
              </>
            )}
          </div>

          <div className="inline-block lg:-rotate-1">
            <h1 className="leading-[0.98] font-black tracking-tight uppercase">
              <span className="block text-xl text-white sm:text-2xl">O hambúrguer que faz sua</span>
              <span className="mt-1 block text-5xl text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.55)] sm:text-6xl">
                FOME <span className="text-cheddar-500">EXPLODIR!</span>
              </span>
            </h1>
          </div>

          <p className="mx-auto max-w-[46ch] text-sm leading-relaxed font-medium text-white/80 sm:text-base lg:mx-0">
            Blend artesanal na brasa, cheddar cremoso e entrega rápida. Peça online para entrega,
            retirada ou mesa sem criar conta.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1 lg:justify-start">
            <button
              type="button"
              onClick={onExplorarCardapio}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-cheddar-500 to-cheddar-400 px-7 py-3.5 text-sm font-black whitespace-nowrap text-ink-900 shadow-lg ring-2 ring-cheddar-400/50 transition duration-200 active:scale-[0.98] hover:from-cheddar-400 hover:to-cheddar-500 sm:text-base"
            >
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              Pedir agora
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              to="/pedido/acompanhar"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3.5 text-xs font-extrabold whitespace-nowrap text-white transition duration-200 active:scale-[0.98] hover:border-cheddar-400 hover:bg-white/10 hover:text-cheddar-400 sm:text-sm"
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              Acompanhar pedido
            </Link>
          </div>
        </div>

        {/* Coluna Direita: Fotografia Comercial do Hambúrguer */}
        <div className="animate-entrar-atraso relative lg:col-span-6">
          <div
            className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-brand-600/35 via-brasa-500/30 to-cheddar-500/25 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-md overflow-hidden rounded-3xl border border-white/10 bg-brand-950 shadow-2xl lg:max-w-none">
            <img
              src={FOTO_HERO_BURGER}
              alt="Hambúrguer duplo artesanal com cheddar derretido e bacon crocante"
              className="h-68 w-full object-cover sm:h-80 lg:h-[360px]"
            />
            <div
              className="pointer-events-none absolute inset-0 ring-1 ring-white/10 ring-inset"
              aria-hidden="true"
            />
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-brand-950/85 px-3.5 py-1.5 text-xs font-extrabold text-cheddar-400 backdrop-blur-xs">
              <Flame className="h-3.5 w-3.5 text-brasa-500" aria-hidden="true" />
              Preparado na hora na chapa quente
            </span>
          </div>
        </div>
      </div>

      {/* Transição orgânica para o fundo creme */}
      <svg
        viewBox="0 0 1440 54"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="block h-7 w-full text-surface-bg sm:h-10"
      >
        <path
          fill="currentColor"
          d="M0,24L60,30C120,36,240,48,360,46C480,44,600,28,720,22C840,16,960,20,1080,28C1200,36,1320,44,1380,48L1440,52L1440,54L0,54Z"
        />
      </svg>
    </section>
  )
}
