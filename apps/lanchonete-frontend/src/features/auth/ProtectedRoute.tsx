import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { PapelUsuario } from '../../types/auth'
import { rotaPadraoPorPapel } from './authService'
import { useAuth } from './useAuth'

interface ProtectedRouteProps {
  papeis?: PapelUsuario[]
  children: ReactNode
}

export function ProtectedRoute({ papeis, children }: ProtectedRouteProps) {
  const { usuario, carregando } = useAuth()
  const location = useLocation()

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-bg text-ink-500">
        <p className="text-sm font-medium">Verificando sessão...</p>
      </div>
    )
  }

  if (!usuario) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (papeis && !papeis.includes(usuario.papel)) {
    return <Navigate to={rotaPadraoPorPapel(usuario.papel)} replace />
  }

  return <>{children}</>
}
