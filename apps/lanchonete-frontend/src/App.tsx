import { Suspense, lazy } from 'react'
import { UtensilsCrossed } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import CardapioPage from './features/cardapio/CardapioPage'
import { LayoutCliente } from './shared/LayoutCliente'
import { LayoutInterno } from './shared/LayoutInterno'
import { EmptyState } from './shared/feedback/EmptyState'
import { Skeleton } from './shared/feedback/Skeleton'

const ProdutoDetalhePage = lazy(() => import('./features/cardapio/ProdutoDetalhePage'))
const CarrinhoPage = lazy(() => import('./features/carrinho/CarrinhoPage'))
const CheckoutPage = lazy(() => import('./features/checkout/CheckoutPage'))
const AcompanharPedidoPage = lazy(() => import('./features/acompanhamento/AcompanharPedidoPage'))
const LoginPage = lazy(() => import('./features/auth/LoginPage'))
const NovoPedidoPresencialPage = lazy(
  () => import('./features/atendente/NovoPedidoPresencialPage'),
)
const MeusPedidosPage = lazy(() => import('./features/atendente/MeusPedidosPage'))
const PainelBalcaoPage = lazy(() => import('./features/balcao/PainelBalcaoPage'))
const FilaCozinhaPage = lazy(() => import('./features/cozinha/FilaCozinhaPage'))
const CategoriasAdminPage = lazy(() => import('./features/categorias/CategoriasAdminPage'))
const ProdutosAdminPage = lazy(() => import('./features/produtos/ProdutosAdminPage'))
const CuponsAdminPage = lazy(() => import('./features/cupons/CuponsAdminPage'))
const UsuariosAdminPage = lazy(() => import('./features/usuarios/UsuariosAdminPage'))
const ConfiguracoesLojaAdminPage = lazy(() => import('./features/configuracoes/ConfiguracoesLojaAdminPage'))

function ModuloEmConstrucao({ descricao }: { descricao: string }) {
  return (
    <EmptyState
      icone={<UtensilsCrossed className="h-6 w-6" aria-hidden="true" />}
      titulo="Módulo em desenvolvimento"
      descricao={descricao}
    />
  )
}

function CarregandoRota() {
  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <Skeleton className="h-14 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<CarregandoRota />}>
      <Routes>
        {/* Área pública do Cliente (RN01 — sem login) */}
        <Route element={<LayoutCliente />}>
          <Route path="/" element={<CardapioPage />} />
          <Route path="/produto/:id" element={<ProdutoDetalhePage />} />
          <Route path="/carrinho" element={<CarrinhoPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/pedido/acompanhar" element={<AcompanharPedidoPage />} />
          <Route path="/pedido/:id/acompanhar" element={<AcompanharPedidoPage />} />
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
              <ProtectedRoute papeis={['ATENDENTE', 'ADMIN']}>
                <NovoPedidoPresencialPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/atendente/meus-pedidos"
            element={
              <ProtectedRoute papeis={['ATENDENTE', 'ADMIN']}>
                <MeusPedidosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/balcao"
            element={
              <ProtectedRoute papeis={['BALCAO', 'ADMIN']}>
                <PainelBalcaoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cozinha"
            element={
              <ProtectedRoute papeis={['COZINHA', 'ADMIN']}>
                <FilaCozinhaPage />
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
                <ProdutosAdminPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categorias"
            element={
              <ProtectedRoute papeis={['ADMIN']}>
                <CategoriasAdminPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cupons"
            element={
              <ProtectedRoute papeis={['ADMIN']}>
                <CuponsAdminPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <ProtectedRoute papeis={['ADMIN']}>
                <UsuariosAdminPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/configuracoes"
            element={
              <ProtectedRoute papeis={['ADMIN']}>
                <ConfiguracoesLojaAdminPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
