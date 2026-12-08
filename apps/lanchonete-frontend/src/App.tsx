import { Flame, LogIn, LogOut, ShoppingBag, UtensilsCrossed } from 'lucide-react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import logoExplosao from './assets/logo-explosao-de-sabor.jpg'
import LoginPage from './features/auth/LoginPage'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import { useAuth } from './features/auth/useAuth'

function HomePlaceholder() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-bg text-ink-900">
      <header className="bg-brand-600 text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src={logoExplosao}
              alt="Logo Explosão de Sabor"
              className="h-11 w-11 rounded-full border-2 border-cheddar-500 bg-white object-cover"
            />
            <div>
              <span className="block text-lg font-extrabold leading-none tracking-tight">
                Explosão de Sabor
              </span>
              <span className="text-xs font-medium text-cheddar-100">
                Lanchonete Artesanal
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Equipe
            </Link>
            <span className="inline-flex items-center gap-2 rounded-full bg-cheddar-500 px-4 py-1.5 text-sm font-bold text-ink-900">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Cardápio em breve
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 py-16">
        <section className="w-full max-w-2xl rounded-2xl border border-surface-border bg-surface-card p-8 text-center shadow-sm">
          <img
            src={logoExplosao}
            alt="Explosão de Sabor"
            className="mx-auto mb-6 h-36 w-36 rounded-2xl border-4 border-brand-600 object-cover shadow-md"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cheddar-100 px-3 py-1 text-xs font-bold text-brasa-600">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Autenticação RTR configurada (T05)
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900">
            Bem-vindo ao Explosão de Sabor
          </h1>
          <p className="mt-2 text-base text-ink-500">
            Cliente HTTP com Refresh Token Rotation, guarda de rotas por papel e tela de login
            prontos. Próximo passo: layouts definitivos (T06) e cardápio digital (T10).
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-brand-700">
              <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
              Brand #D91E18
            </span>
            <span className="rounded-lg bg-cheddar-100 px-3 py-1.5 text-ink-900">
              Cheddar #FFB800
            </span>
            <span className="rounded-lg bg-brasa-100 px-3 py-1.5 text-brasa-600">
              Brasa #F26419
            </span>
            <span className="rounded-lg bg-alface-100 px-3 py-1.5 text-alface-700">
              Alface #2E9E47
            </span>
          </div>
        </section>
      </main>
    </div>
  )
}

function PainelPlaceholder({ titulo }: { titulo: string }) {
  const { usuario, signOut } = useAuth()
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-bg p-6">
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface-card p-7 text-center shadow-sm">
        <span className="inline-block rounded-full bg-alface-100 px-3 py-1 text-xs font-bold text-alface-700">
          Sessão autenticada • {usuario?.papel}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-ink-900">{titulo}</h1>
        <p className="mt-1 text-sm text-ink-500">
          Logado como <strong>{usuario?.nome}</strong> (@{usuario?.login}).
        </p>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sair
        </button>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePlaceholder />} />
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/atendente/novo-pedido"
        element={
          <ProtectedRoute papeis={['ATENDENTE']}>
            <PainelPlaceholder titulo="PDV Presencial (Atendente)" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/balcao"
        element={
          <ProtectedRoute papeis={['BALCAO', 'ADMIN']}>
            <PainelPlaceholder titulo="Painel do Balcão" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/cozinha"
        element={
          <ProtectedRoute papeis={['COZINHA', 'ADMIN']}>
            <PainelPlaceholder titulo="Fila da Cozinha (KDS)" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/relatorios"
        element={
          <ProtectedRoute papeis={['ADMIN']}>
            <PainelPlaceholder titulo="Relatórios Gerenciais (Admin)" />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
