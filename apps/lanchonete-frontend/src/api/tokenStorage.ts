import type { AuthTokenResponse, UsuarioAuth } from '../types/auth'

const TOKEN_KEY = 'lanchonete:token'
const REFRESH_TOKEN_KEY = 'lanchonete:refreshToken'
const USUARIO_KEY = 'lanchonete:usuario'

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function getStoredUser(): UsuarioAuth | null {
  try {
    const raw = localStorage.getItem(USUARIO_KEY)
    return raw ? (JSON.parse(raw) as UsuarioAuth) : null
  } catch {
    return null
  }
}

export function saveSession(data: AuthTokenResponse): void {
  try {
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
    localStorage.setItem(USUARIO_KEY, JSON.stringify(data.usuario))
  } catch {
    // Ignora falhas de gravação em ambientes restritos
  }
}

export function updateStoredUser(usuario: UsuarioAuth): void {
  try {
    localStorage.setItem(USUARIO_KEY, JSON.stringify(usuario))
  } catch {
    // Ignora falhas de gravação
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(USUARIO_KEY)
  } catch {
    // Ignora falhas de limpeza
  }
}
