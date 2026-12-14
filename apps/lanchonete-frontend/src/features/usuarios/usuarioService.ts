import { http } from '../../api/http'
import type {
  AtualizarUsuarioRequest,
  CriarUsuarioRequest,
  UsuarioAdmin,
} from '../../types/auth'

export async function listarUsuariosAdmin(): Promise<UsuarioAdmin[]> {
  const { data } = await http.get<UsuarioAdmin[]>('/auth/usuarios')
  return data
}

export async function criarUsuario(payload: CriarUsuarioRequest): Promise<UsuarioAdmin> {
  const { data } = await http.post<UsuarioAdmin>('/auth/usuarios', payload)
  return data
}

export async function atualizarUsuario(
  id: number,
  payload: AtualizarUsuarioRequest,
): Promise<UsuarioAdmin> {
  const { data } = await http.patch<UsuarioAdmin>(`/auth/usuarios/${id}`, payload)
  return data
}
