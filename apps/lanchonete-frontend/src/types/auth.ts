export type PapelUsuario = 'ATENDENTE' | 'BALCAO' | 'COZINHA' | 'ADMIN'

export interface UsuarioAuth {
  id: number
  nome: string
  login: string
  papel: PapelUsuario
  ativo: boolean
}

export interface AuthTokenResponse {
  token: string
  refreshToken: string
  usuario: UsuarioAuth
}

export interface LoginPayload {
  login: string
  senha: string
}

export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  campos?: Record<string, string>
}
