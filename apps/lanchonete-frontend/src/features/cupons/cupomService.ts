import { http } from '../../api/http'
import type { Cupom, CupomRequest, CupomStatusRequest } from '../../types/catalogo'

export async function listarCuponsAdmin(): Promise<Cupom[]> {
  const { data } = await http.get<Cupom[]>('/cupons')
  return data
}

export async function buscarCupomAdmin(id: number): Promise<Cupom> {
  const { data } = await http.get<Cupom>(`/cupons/${id}`)
  return data
}

export async function criarCupom(payload: CupomRequest): Promise<Cupom> {
  const { data } = await http.post<Cupom>('/cupons', payload)
  return data
}

export async function atualizarCupom(id: number, payload: CupomRequest): Promise<Cupom> {
  const { data } = await http.put<Cupom>(`/cupons/${id}`, payload)
  return data
}

export async function alterarStatusCupom(
  id: number,
  payload: CupomStatusRequest,
): Promise<Cupom> {
  const { data } = await http.patch<Cupom>(`/cupons/${id}/status`, payload)
  return data
}
