import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  ClipboardList,
  Home,
  MapPin,
  MessageCircle,
  Percent,
  ShieldCheck,
  ShoppingCart,
  UtensilsCrossed,
} from 'lucide-react'
import logoExplosao from '../assets/logo-explosao-de-sabor.jpg'
import { obterConfiguracaoLoja } from '../features/cardapio/catalogoService'
import { useCarrinho } from '../features/carrinho/useCarrinho'
import type { ConfiguracaoLoja } from '../types/catalogo'
import { extrairDigitosTelefone, formatarTelefone } from './telefone'

const ANO_ATUAL = new Date().getFullYear()
const FORMATADOR_MOEDA = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatarMoeda(valor: number): string {
  return FORMATADOR_MOEDA.format(Number(valor) || 0)
}

function construirWhatsAppLoja(whatsappBruto?: string | null): {
  rotulo: string
  url: string
} | null {
  if (!whatsappBruto) return null
  const digitos = extrairDigitosTelefone(whatsappBruto)
  if (digitos.length < 10 || digitos.length > 15) return null

  const comDdi = digitos.length <= 11 ? `55${digitos}` : digitos
  const texto = 'Olá! Gostaria de tirar uma dúvida sobre o cardápio da Explosão de Sabor.'
  return {
    rotulo: formatarTelefone(digitos.length > 11 && digitos.startsWith('55') ? digitos.slice(2) : digitos),
    url: `https://wa.me/${comDdi}?text=${encodeURIComponent(texto)}`,
  }
}

export function LayoutCliente() {
  const { quantidadeTotal, total } = useCarrinho()
  const location = useLocation()
  const navigate = useNavigate()
  const [configLoja, setConfigLoja] = useState<ConfiguracaoLoja | null>(null)

  useEffect(() => {
    let ativo = true
    obterConfiguracaoLoja()
      .then((dados) => {
        if (ativo) setConfigLoja(dados)
      })
      .catch(() => {
        // Mantém fallback silencioso no rodapé caso offline
      })
    return () => {
      ativo = false
    }
  }, [])

  const isHome = location.pathname === '/'
  const exibirBarraFlutuanteMobile =
    quantidadeTotal > 0 && (isHome || location.pathname.startsWith('/produto/'))
  const whatsappInfo = construirWhatsAppLoja(configLoja?.whatsappLoja)

  function irParaSecaoHome(idSecao: string) {
    if (isHome) {
      const elemento = document.getElementById(idSecao)
      if (elemento) {
        elemento.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    navigate(`/#${idSecao}`)
  }

  function handleCtaPrincipalTopo() {
    if (quantidadeTotal > 0) {
      navigate('/carrinho')
      return
    }
    irParaSecaoHome('cardapio')
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-bg text-ink-900">
      {/* Header escuro estilo hamburgueria artesanal */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-brand-950 text-white shadow-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/"
            onClick={() => {
              if (isHome) window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            className="group flex items-center gap-3"
          >
            <img
              src={logoExplosao}
              alt="Logo Explosão de Sabor"
              className="h-11 w-11 rounded-full border-2 border-cheddar-500 bg-white object-cover shadow-md transition group-hover:scale-105 sm:h-12 sm:w-12"
            />
            <div>
              <span className="block text-base leading-tight font-black tracking-tight text-white sm:text-lg">
                Explosão <span className="text-cheddar-400">de Sabor</span>
              </span>
              <span className="hidden text-[11px] font-semibold text-white/65 sm:block">
                Hamburgueria Artesanal na Brasa
              </span>
            </div>
          </Link>

          {/* Navegação central (desktop) */}
          <nav
            aria-label="Navegação principal do cliente"
            className="hidden items-center gap-1.5 md:flex"
          >
            <Link
              to="/"
              onClick={() => {
                if (isHome) window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                isHome
                  ? 'bg-cheddar-500 text-ink-900 shadow-xs'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Início
            </Link>

            <button
              type="button"
              onClick={() => irParaSecaoHome('cardapio')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white/85 transition hover:bg-white/10 hover:text-cheddar-400"
            >
              <UtensilsCrossed className="h-3.5 w-3.5 text-cheddar-400" aria-hidden="true" />
              Cardápio
            </button>

            <button
              type="button"
              onClick={() => irParaSecaoHome('ofertas')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white/85 transition hover:bg-white/10 hover:text-cheddar-400"
            >
              <Percent className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
              Ofertas
            </button>

            <NavLink
              to="/pedido/acompanhar"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  isActive
                    ? 'bg-cheddar-500 text-ink-900 shadow-xs'
                    : 'text-white/85 hover:bg-white/10 hover:text-cheddar-400'
                }`
              }
            >
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              Acompanhar
            </NavLink>

            <a
              href="#contato"
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white/85 transition hover:bg-white/10 hover:text-cheddar-400"
            >
              <MessageCircle className="h-3.5 w-3.5 text-alface-600" aria-hidden="true" />
              Contato
            </a>
          </nav>

          {/* Ações à direita (Mobile Acompanhar + Botão CTA Vermelho / Carrinho) */}
          <div className="flex items-center gap-2">
            <NavLink
              to="/pedido/acompanhar"
              aria-label="Acompanhar pedido"
              className={({ isActive }) =>
                `inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold transition md:hidden ${
                  isActive
                    ? 'bg-cheddar-500 text-ink-900'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`
              }
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xs:inline">Pedido</span>
            </NavLink>

            {quantidadeTotal > 0 ? (
              <Link
                to="/carrinho"
                className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-xs font-extrabold text-white shadow-md ring-1 ring-white/15 transition hover:bg-brand-500 sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                <span>Carrinho</span>
                <span className="rounded-full bg-cheddar-500 px-2 py-0.5 text-xs font-black text-ink-900">
                  {quantidadeTotal} • {formatarMoeda(total)}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleCtaPrincipalTopo}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-extrabold text-white shadow-md ring-1 ring-white/15 transition hover:bg-brand-500 sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                <span>Faça seu pedido</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo principal: full-bleed na Home e centralizado nas demais páginas */}
      {isHome ? (
        <main className="w-full flex-1">
          <Outlet />
        </main>
      ) : (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      )}

      {/* Barra flutuante de conversão rápida no Mobile quando há itens no carrinho */}
      {exibirBarraFlutuanteMobile && (
        <div className="sticky bottom-3 z-30 mx-auto w-full max-w-md px-4 sm:hidden">
          <Link
            to="/carrinho"
            className="flex items-center justify-between rounded-2xl bg-brand-600 px-4 py-3.5 text-white shadow-xl ring-2 ring-cheddar-500/70"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cheddar-500 text-xs font-black text-ink-900">
                {quantidadeTotal}
              </span>
              <span className="text-xs font-extrabold">Ver meu carrinho</span>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-black text-cheddar-400">
              {formatarMoeda(total)}
              <ChevronRight className="h-4 w-4 text-white" aria-hidden="true" />
            </span>
          </Link>
        </div>
      )}

      {/* Rodapé escuro completo inspirado na identidade visual */}
      <footer id="contato" className="mt-auto bg-brand-950 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:gap-6">
          {/* Coluna 1: Marca */}
          <div className="flex items-center gap-3.5">
            <img
              src={logoExplosao}
              alt="Logo Explosão de Sabor"
              className="h-16 w-16 shrink-0 rounded-2xl border-2 border-cheddar-500 bg-white object-cover shadow-md"
            />
            <div>
              <p className="text-base font-black tracking-tight text-white">Explosão de Sabor</p>
              <p className="text-sm font-bold text-cheddar-400 italic">Sempre com você!</p>
              <p className="mt-1 text-xs text-white/60">Pedidos online rápidos e sem cadastro.</p>
            </div>
          </div>

          {/* Coluna 2: Contato & Atendimento */}
          <div className="space-y-2.5 lg:border-l lg:border-cheddar-500/20 lg:pl-6">
            <h2 className="text-sm font-extrabold tracking-wide text-white uppercase">Contato</h2>
            {whatsappInfo ? (
              <a
                href={whatsappInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-bold text-white/90 transition hover:text-cheddar-400"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-alface-600 text-white">
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {whatsappInfo.rotulo}
              </a>
            ) : (
              <p className="inline-flex items-center gap-2 text-xs text-white/75">
                <MessageCircle className="h-4 w-4 text-alface-600" aria-hidden="true" />
                Atendimento online direto pelo site
              </p>
            )}
            <p className="flex items-start gap-2 text-xs text-white/70">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cheddar-400" aria-hidden="true" />
              <span>Entrega em domicílio, retirada rápida no balcão e consumo no salão.</span>
            </p>
          </div>

          {/* Coluna 3: Atalhos Rápidos */}
          <div className="space-y-2 lg:border-l lg:border-cheddar-500/20 lg:pl-6">
            <h2 className="text-sm font-extrabold tracking-wide text-white uppercase">
              Seu Pedido
            </h2>
            <ul className="space-y-1.5 text-xs font-semibold text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => irParaSecaoHome('cardapio')}
                  className="cursor-pointer transition hover:text-cheddar-400"
                >
                  Cardápio completo
                </button>
              </li>
              <li>
                <Link to="/carrinho" className="transition hover:text-cheddar-400">
                  Meu carrinho {quantidadeTotal > 0 ? `(${quantidadeTotal})` : ''}
                </Link>
              </li>
              <li>
                <Link to="/pedido/acompanhar" className="transition hover:text-cheddar-400">
                  Acompanhar pedido ao vivo
                </Link>
              </li>
            </ul>
          </div>

          {/* Coluna 4: Selo de Qualidade + Acesso Equipe */}
          <div className="flex flex-col justify-between gap-4 lg:border-l lg:border-cheddar-500/20 lg:pl-6">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-7 w-7 shrink-0 text-cheddar-400" aria-hidden="true" />
              <div>
                <p className="text-xs font-extrabold text-white">Qualidade e Sabor Garantidos!</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-white/60">
                  Carnes selecionadas, queijo derretido na hora e preparo artesanal.
                </p>
              </div>
            </div>

            <div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1 text-xs font-bold text-white/60 transition hover:text-cheddar-400"
              >
                Acesso da Equipe →
              </Link>
            </div>
          </div>
        </div>

        {/* Faixa inferior vermelha da marca */}
        <div className="bg-brand-600 px-4 py-2.5 text-center text-xs font-semibold text-white">
          © {ANO_ATUAL} <strong>Explosão de Sabor</strong>. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  )
}
