import { createContext } from 'react'
import type { LoginPayload, UsuarioAuth } from '../../types/auth'

export interface AuthContextValue {
  usuario: UsuarioAuth | null
  autenticado: boolean
  carregando: boolean
  signIn: (payload: LoginPayload) => Promise<UsuarioAuth>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
