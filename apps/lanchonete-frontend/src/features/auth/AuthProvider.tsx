import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { registrarHandlerSessaoExpirada } from '../../api/http'
import {
  clearSession,
  getAccessToken,
  getStoredUser,
  saveSession,
  updateStoredUser,
} from '../../api/tokenStorage'
import type { LoginPayload, UsuarioAuth } from '../../types/auth'
import { AuthContext } from './authContext'
import { buscarUsuarioAtual, fazerLogin, fazerLogout } from './authService'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioAuth | null>(() => getStoredUser())
  const [carregando, setCarregando] = useState<boolean>(() => Boolean(getAccessToken()))
  const navigate = useNavigate()

  const encerrarSessaoLocal = useCallback(
    (redirecionarParaLogin = false) => {
      clearSession()
      setUsuario(null)
      if (redirecionarParaLogin) {
        navigate('/login', { replace: true })
      }
    },
    [navigate],
  )

  useEffect(() => {
    registrarHandlerSessaoExpirada(() => encerrarSessaoLocal(true))
    return () => registrarHandlerSessaoExpirada(null)
  }, [encerrarSessaoLocal])

  useEffect(() => {
    if (!getAccessToken()) {
      return
    }

    let ativo = true
    buscarUsuarioAtual()
      .then((dados) => {
        if (!ativo) return
        setUsuario(dados)
        updateStoredUser(dados)
      })
      .catch(() => {
        if (!ativo) return
        encerrarSessaoLocal(false)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [encerrarSessaoLocal])

  const signIn = useCallback(async (payload: LoginPayload): Promise<UsuarioAuth> => {
    const resposta = await fazerLogin(payload)
    saveSession(resposta)
    setUsuario(resposta.usuario)
    return resposta.usuario
  }, [])

  const signOut = useCallback(async (): Promise<void> => {
    await fazerLogout()
    encerrarSessaoLocal(true)
  }, [encerrarSessaoLocal])

  return (
    <AuthContext.Provider
      value={{
        usuario,
        autenticado: Boolean(usuario),
        carregando,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
