import { http } from '../../api/http'
import { getRefreshToken } from '../../api/tokenStorage'
import type {
  AuthTokenResponse,
  LoginPayload,
  PapelUsuario,
  UsuarioAuth,
} from '../../types/auth'

const ROTA_POR_PAPEL: Record<PapelUsuario, string> = {
  ATENDENTE: '/atendente/novo-pedido',
  BALCAO: '/balcao',
  COZINHA: '/cozinha',
  ADMIN: '/admin/relatorios',
}

export function rotaPadraoPorPapel(papel?: PapelUsuario): string {
  return papel ? ROTA_POR_PAPEL[papel] : '/'
}

export async function fazerLogin(payload: LoginPayload): Promise<AuthTokenResponse> {
  const { data } = await http.post<AuthTokenResponse>('/auth/login', payload)
  return data
}

export async function buscarUsuarioAtual(): Promise<UsuarioAuth> {
  const { data } = await http.get<UsuarioAuth>('/auth/me')
  return data
}

export async function fazerLogout(): Promise<void> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return

  try {
    await http.post('/auth/logout', { refreshToken })
  } catch {
    // Sessão local será limpa mesmo se o token já estiver revogado ou expirado
  }
}
