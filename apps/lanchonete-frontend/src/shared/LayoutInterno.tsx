import { type ReactNode, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  ChefHat,
  ClipboardList,
  ExternalLink,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  Settings,
  Tag,
  TicketPercent,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import logoExplosao from '../assets/logo-explosao-de-sabor.jpg'
import { useAuth } from '../features/auth/useAuth'
import type { PapelUsuario } from '../types/auth'

interface NavItem {
  rota: string
  rotulo: string
  icone: ReactNode
}

const NAV_POR_PAPEL: Record<PapelUsuario, NavItem[]> = {
  ATENDENTE: [
    {
      rota: '/atendente/novo-pedido',
      rotulo: 'Novo pedido presencial',
      icone: <PlusCircle className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/atendente/meus-pedidos',
      rotulo: 'Meus pedidos',
      icone: <ClipboardList className="h-4 w-4" aria-hidden="true" />,
    },
  ],
  BALCAO: [
    {
      rota: '/balcao',
      rotulo: 'Painel do Balcão',
      icone: <Bell className="h-4 w-4" aria-hidden="true" />,
    },
  ],
  COZINHA: [
    {
      rota: '/cozinha',
      rotulo: 'Fila da Cozinha',
      icone: <ChefHat className="h-4 w-4" aria-hidden="true" />,
    },
  ],
  ADMIN: [
    {
      rota: '/admin/relatorios',
      rotulo: 'Relatórios',
      icone: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/admin/pedidos',
      rotulo: 'Consultar Pedidos',
      icone: <Search className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/balcao',
      rotulo: 'Painel do Balcão',
      icone: <Bell className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/cozinha',
      rotulo: 'Fila da Cozinha',
      icone: <ChefHat className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/admin/produtos',
      rotulo: 'Produtos',
      icone: <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/admin/categorias',
      rotulo: 'Categorias',
      icone: <Tag className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/admin/cupons',
      rotulo: 'Cupons',
      icone: <TicketPercent className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/admin/usuarios',
      rotulo: 'Equipe',
      icone: <Users className="h-4 w-4" aria-hidden="true" />,
    },
    {
      rota: '/admin/configuracoes',
      rotulo: 'Loja',
      icone: <Settings className="h-4 w-4" aria-hidden="true" />,
    },
  ],
}

const ROTULO_PAPEL: Record<PapelUsuario, string> = {
  ADMIN: 'Administrador',
  BALCAO: 'Balcão',
  COZINHA: 'Cozinha',
  ATENDENTE: 'Atendente',
}

const TITULO_POR_ROTA: Record<string, string> = {
  '/atendente/novo-pedido': 'Novo Pedido Presencial (PDV)',
  '/atendente/meus-pedidos': 'Meus Pedidos Presenciais',
  '/balcao': 'Painel do Balcão',
  '/cozinha': 'Fila da Cozinha (KDS)',
  '/admin/relatorios': 'Relatórios de Vendas',
  '/admin/pedidos': 'Consultar Pedidos',
  '/admin/produtos': 'Produtos do Cardápio',
  '/admin/categorias': 'Categorias',
  '/admin/cupons': 'Cupons Promocionais',
  '/admin/usuarios': 'Usuários da Equipe',
  '/admin/configuracoes': 'Configurações da Loja',
}

export function LayoutInterno() {
  const { usuario, signOut } = useAuth()
  const location = useLocation()
  const [menuAberto, setMenuAberto] = useState(false)

  const itensNav = usuario ? NAV_POR_PAPEL[usuario.papel] : []
  const tituloAtual = TITULO_POR_ROTA[location.pathname] ?? 'Painel Operacional'
  const iniciais =
    usuario?.nome
      .split(' ')
      .slice(0, 2)
      .map((parte) => parte[0]?.toUpperCase() ?? '')
      .join('') || 'U'

  return (
    <div className="min-h-screen bg-surface-bg text-ink-900 lg:grid lg:grid-cols-[260px_1fr]">
      <a
        href="#conteudo-painel"
        className="sr-only fixed top-3 left-3 z-50 rounded-xl bg-cheddar-500 px-4 py-2 text-xs font-extrabold text-ink-900 shadow-lg focus:not-sr-only"
      >
        Pular para o conteúdo do painel
      </a>

      {/* Barra superior mobile (< lg) */}
      <div className="flex items-center justify-between bg-brand-950 px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <img
            src={logoExplosao}
            alt="Logo Explosão de Sabor"
            className="h-8 w-8 rounded-full border border-cheddar-500 bg-white object-cover"
          />
          <span className="text-sm font-extrabold tracking-tight">Explosão de Sabor</span>
        </div>
        <button
          type="button"
          onClick={() => setMenuAberto((atual) => !atual)}
          aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
          className="cursor-pointer rounded-lg p-2 text-white/85 hover:bg-white/10"
        >
          {menuAberto ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Sidebar escura */}
      <aside
        className={`${
          menuAberto ? 'flex' : 'hidden'
        } flex-col bg-brand-950 px-4 py-6 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto`}
      >
        <div className="mb-6 hidden items-center gap-3 border-b border-white/10 pb-5 lg:flex">
          <img
            src={logoExplosao}
            alt="Logo Explosão de Sabor"
            className="h-10 w-10 rounded-full border-2 border-cheddar-500 bg-white object-cover"
          />
          <div className="min-w-0">
            <span className="block truncate text-sm font-extrabold tracking-tight">
              Explosão de Sabor
            </span>
            <span className="block text-xs font-semibold text-cheddar-400">
              {usuario ? ROTULO_PAPEL[usuario.papel] : 'Painel'}
            </span>
          </div>
        </div>

        <nav aria-label="Menu do painel" className="flex flex-1 flex-col gap-1">
          {itensNav.map((item) => (
            <NavLink
              key={item.rota}
              to={item.rota}
              onClick={() => setMenuAberto(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-cheddar-500 text-ink-900 shadow-xs'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {item.icone}
              <span>{item.rotulo}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
          <Link
            to="/"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Ver cardápio público
          </Link>

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-extrabold text-white">
              {iniciais}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">{usuario?.nome}</div>
              <div className="truncate text-xs text-white/55">@{usuario?.login}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:border-brand-600 hover:bg-brand-600"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Encerrar sessão
          </button>
        </div>
      </aside>

      {/* Área de conteúdo */}
      <div className="flex min-w-0 flex-col">
        <header className="border-b border-surface-border bg-surface-card px-6 py-4">
          <h1 className="text-xl font-extrabold tracking-tight text-ink-900">{tituloAtual}</h1>
        </header>
        <main id="conteudo-painel" className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
