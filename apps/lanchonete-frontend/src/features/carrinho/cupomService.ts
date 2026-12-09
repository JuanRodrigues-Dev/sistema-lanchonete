import { http } from '../../api/http'
import type { ValidarCupomResponse } from '../../types/catalogo'

export async function validarCupom(
  codigo: string,
  subtotal: number,
): Promise<ValidarCupomResponse> {
  const { data } = await http.post<ValidarCupomResponse>('/cupons/validar', {
    codigo: codigo.trim().toUpperCase(),
    subtotal,
  })
  return data
}
