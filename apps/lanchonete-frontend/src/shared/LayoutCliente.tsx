import { Link, NavLink, Outlet } from 'react-router-dom'
import { ClipboardList, ShoppingBag, UtensilsCrossed } from 'lucide-react'
import logoExplosao from '../assets/logo-explosao-de-sabor.jpg'

const ANO_ATUAL = new Date().getFullYear()

interface LayoutClienteProps {
  quantidadeCarrinho?: number
  totalCarrinho?: number
}

export function LayoutCliente({
  quantidadeCarrinho = 0,
  totalCarrinho = 0,
}: LayoutClienteProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-bg text-ink-900">
      <header className="sticky top-0 z-30 bg-brand-600 text-white shadow-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={logoExplosao}
              alt="Logo Explosão de Sabor"
              className="h-10 w-10 rounded-full border-2 border-cheddar-500 bg-white object-cover"
            />
            <div>
              <span className="block text-base font-extrabold leading-tight tracking-tight sm:text-lg">
                Explosão de Sabor
              </span>
              <span className="hidden text-xs font-medium text-cheddar-100 sm:block">
                Lanchonete Artesanal
              </span>
            </div>
          </Link>

          <nav aria-label="Navegação do cliente" className="flex items-center gap-2 sm:gap-3">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Cardápio</span>
            </NavLink>

            <NavLink
              to="/pedido/acompanhar"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Acompanhar</span>
            </NavLink>

            <Link
              to="/carrinho"
              className="inline-flex items-center gap-2 rounded-lg bg-cheddar-500 px-3.5 py-2 text-sm font-bold text-ink-900 shadow-xs transition hover:bg-cheddar-400"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Carrinho</span>
              {quantidadeCarrinho > 0 && (
                <span className="rounded-full bg-brand-950 px-2 py-0.5 text-xs font-bold text-cheddar-400">
                  {quantidadeCarrinho} • R$ {totalCarrinho.toFixed(2)}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-surface-border bg-surface-card py-5 text-sm text-ink-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span>
            © {ANO_ATUAL} Explosão de Sabor • Pedidos online sem cadastro
          </span>
          <Link
            to="/login"
            className="font-semibold text-ink-700 transition hover:text-brand-600"
          >
            Acesso da Equipe →
          </Link>
        </div>
      </footer>
    </div>
  )
}
