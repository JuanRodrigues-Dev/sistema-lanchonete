import { ChevronRight, MessageCircle, ShoppingCart, TicketPercent } from 'lucide-react'
import { construirWhatsAppLoja } from '../../../shared/formatacao'
import type { Categoria, ConfiguracaoLoja } from '../../../types/catalogo'

const FOTO_COMBO_BANNER = '/images/combo-especial-explosao.jpg'
const MENSAGEM_WHATSAPP_COMBOS =
  'Olá! Vi os Combos Especiais no site da Explosão de Sabor e quero fazer um pedido.'

interface CombosBannerProps {
  configLoja: ConfiguracaoLoja | null
  categoriaCombos: Categoria | null
  onVerCombos: (idCategoria: number | null) => void
}

export function CombosBanner({ configLoja, categoriaCombos, onVerCombos }: CombosBannerProps) {
  const whatsappOferta = construirWhatsAppLoja(configLoja?.whatsappLoja, MENSAGEM_WHATSAPP_COMBOS)

  return (
    <section
      id="ofertas"
      aria-label="Combos especiais e ofertas"
      className="relative my-4 overflow-hidden bg-gradient-to-r from-brand-700 via-brand-600 to-brand-700 text-white"
    >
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
        <div className="space-y-3 text-center lg:col-span-4 lg:text-left">
          <div className="inline-block pb-1 lg:-rotate-1">
            <h2 className="leading-[1.08] font-black tracking-tight uppercase italic">
              <span className="block text-4xl text-cheddar-400 drop-shadow-sm sm:text-5xl">
                COMBOS
              </span>
              <span className="block pb-1 text-3xl text-white drop-shadow-sm sm:text-4xl">
                ESPECIAIS!
              </span>
            </h2>
          </div>

          <p className="pb-0.5 text-base leading-snug font-extrabold text-white/95 italic">
            Mais sabor, mais economia para o seu pedido.
          </p>

          <div className="inline-flex items-center gap-2 rounded-xl border border-cheddar-400/40 bg-brand-950/35 px-3.5 py-2 text-xs font-bold text-cheddar-100">
            <TicketPercent className="h-4 w-4 shrink-0 text-cheddar-400" aria-hidden="true" />
            <span>
              Aplique o cupom <strong className="text-cheddar-400">DEMO10</strong> no carrinho
            </span>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="mx-auto max-w-xs overflow-hidden rounded-2xl border-2 border-cheddar-500/40 bg-brand-900 shadow-xl sm:max-w-sm">
            <img
              src={FOTO_COMBO_BANNER}
              alt="Combo especial com hambúrguer artesanal, batata frita crocante e refrigerante gelado"
              className="h-52 w-full object-cover sm:h-56"
            />
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="mx-auto max-w-sm rounded-2xl bg-cheddar-500 p-5 text-center text-ink-900 shadow-xl lg:rotate-1">
            <p className="pb-1 text-xl leading-[1.15] font-black text-brand-700 italic">
              Peça já o seu!
            </p>
            <p className="text-xs font-bold text-ink-700">
              Pelo site sem fila ou fale com nosso balcão:
            </p>

            <div className="mt-3.5 space-y-2.5">
              {whatsappOferta && (
                <a
                  href={whatsappOferta.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-surface-card px-4 py-2.5 text-base font-black tabular-nums text-ink-900 shadow-xs transition duration-200 active:scale-[0.98] hover:bg-alface-100"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-alface-600 text-white">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {whatsappOferta.rotulo}
                </a>
              )}

              <button
                type="button"
                onClick={() => onVerCombos(categoriaCombos ? categoriaCombos.id : null)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-950 px-4 py-2.5 text-xs font-extrabold whitespace-nowrap text-cheddar-400 shadow-xs transition duration-200 active:scale-[0.98] hover:bg-ink-900"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                {categoriaCombos ? 'Ver combos no cardápio' : 'Ver cardápio completo'}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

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
  )
}
