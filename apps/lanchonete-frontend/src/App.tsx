import { UtensilsCrossed } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './features/auth/LoginPage'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import CardapioPage from './features/cardapio/CardapioPage'
import ProdutoDetalhePage from './features/cardapio/ProdutoDetalhePage'
import CarrinhoPage from './features/carrinho/CarrinhoPage'
import CheckoutPage from './features/checkout/CheckoutPage'
import { LayoutCliente } from './shared/LayoutCliente'
import { LayoutInterno } from './shared/LayoutInterno'
import { EmptyState } from './shared/feedback/EmptyState'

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
        <Route path="/" element={<CardapioPage />} />
        <Route path="/produto/:id" element={<ProdutoDetalhePage />} />
        <Route path="/carrinho" element={<CarrinhoPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route
          path="/pedido/acompanhar"
          element={
            <ModuloEmConstrucao descricao="O acompanhamento em tempo real (SSE) será implementado na T15." />
          }
        />
        <Route
          path="/pedido/:id/acompanhar"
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
