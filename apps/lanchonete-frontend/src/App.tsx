import { Flame, UtensilsCrossed } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import logoExplosao from './assets/logo-explosao-de-sabor.jpg'
import LoginPage from './features/auth/LoginPage'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import CarrinhoPage from './features/carrinho/CarrinhoPage'
import { BadgeStatus } from './shared/BadgeStatus'
import { LayoutCliente } from './shared/LayoutCliente'
import { LayoutInterno } from './shared/LayoutInterno'
import { EmptyState } from './shared/feedback/EmptyState'
import { useToast } from './shared/feedback/useToast'

function CardapioPlaceholder() {
  const { notificar } = useToast()

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-surface-border bg-surface-card p-8 text-center shadow-sm">
      <img
        src={logoExplosao}
        alt="Explosão de Sabor"
        className="mx-auto mb-5 h-32 w-32 rounded-2xl border-4 border-brand-600 object-cover shadow-md"
      />
      <span className="inline-flex items-center gap-1.5 rounded-full bg-cheddar-100 px-3 py-1 text-xs font-bold text-brasa-600">
        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
        Sprint 1 concluída — Layouts e Auth RTR ativos
      </span>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900">
        Cardápio Explosão de Sabor
      </h1>
      <p className="mt-2 text-sm text-ink-500">
        Na Sprint 2 esta página exibirá o cardápio digital completo com categorias, busca, carrinho
        e checkout online.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <BadgeStatus status="DISPONIVEL" />
        <BadgeStatus status="EM_PREPARO" />
        <BadgeStatus status="PAGO" />
      </div>
      <button
        type="button"
        onClick={() => notificar('Sistema de notificações ativo!')}
        className="mt-6 cursor-pointer rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-700"
      >
        Testar notificação
      </button>
    </section>
  )
}

function ModuloEmConstrucao({ descricao }: { descricao: string }) {
  return (
    <EmptyState
      icone={<UtensilsCrossed className="h-6 w-6" aria-hidden="true" />}
      titulo="Módulo em desenvolvimento"
      descricao={descricao}
    />
  )
}

export default function App() {
  return (
    <Routes>
      {/* Área pública do Cliente (RN01 — sem login) */}
      <Route element={<LayoutCliente />}>
        <Route path="/" element={<CardapioPlaceholder />} />
        <Route path="/carrinho" element={<CarrinhoPage />} />
        <Route
          path="/checkout"
          element={<ModuloEmConstrucao descricao="O checkout online será implementado na T12." />}
        />
        <Route
          path="/pedido/acompanhar"
          element={
            <ModuloEmConstrucao descricao="O acompanhamento em tempo real (SSE) será implementado na T15." />
          }
        />
      </Route>

      <Route path="/login" element={<LoginPage />} />

      {/* Painéis internos protegidos */}
      <Route
        element={
          <ProtectedRoute>
            <LayoutInterno />
          </ProtectedRoute>
        }
      >
        <Route
          path="/atendente/novo-pedido"
          element={
            <ProtectedRoute papeis={['ATENDENTE']}>
              <ModuloEmConstrucao descricao="O PDV presencial do Atendente será implementado na T18." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/atendente/meus-pedidos"
          element={
            <ProtectedRoute papeis={['ATENDENTE']}>
              <ModuloEmConstrucao descricao="A lista de pedidos presenciais será implementada na T18." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/balcao"
          element={
            <ProtectedRoute papeis={['BALCAO', 'ADMIN']}>
              <ModuloEmConstrucao descricao="O Painel do Balcão em tempo real será implementado na T16." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cozinha"
          element={
            <ProtectedRoute papeis={['COZINHA', 'ADMIN']}>
              <ModuloEmConstrucao descricao="A Fila da Cozinha (KDS) em tempo real será implementada na T17." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/relatorios"
          element={
            <ProtectedRoute papeis={['ADMIN']}>
              <ModuloEmConstrucao descricao="O painel de relatórios gerenciais será implementado na T21." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/pedidos"
          element={
            <ProtectedRoute papeis={['ADMIN']}>
              <ModuloEmConstrucao descricao="A consulta histórica paginada será implementada na T21." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/produtos"
          element={
            <ProtectedRoute papeis={['ADMIN']}>
              <ModuloEmConstrucao descricao="O cadastro de produtos será implementado na T20." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/categorias"
          element={
            <ProtectedRoute papeis={['ADMIN']}>
              <ModuloEmConstrucao descricao="O cadastro de categorias será implementado na T20." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/cupons"
          element={
            <ProtectedRoute papeis={['ADMIN']}>
              <ModuloEmConstrucao descricao="O gerenciamento de cupons será implementado na T20." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/usuarios"
          element={
            <ProtectedRoute papeis={['ADMIN']}>
              <ModuloEmConstrucao descricao="O gerenciamento de usuários da equipe será implementado na T20." />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/configuracoes"
          element={
            <ProtectedRoute papeis={['ADMIN']}>
              <ModuloEmConstrucao descricao="As configurações da loja serão implementadas na T20." />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
