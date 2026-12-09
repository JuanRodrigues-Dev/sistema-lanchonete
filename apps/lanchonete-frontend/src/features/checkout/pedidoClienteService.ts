import { http } from '../../api/http'
import type { CriarPedidoPayload, Pedido } from '../../types/pedido'

export async function criarPedidoOnline(payload: CriarPedidoPayload): Promise<Pedido> {
  const { data } = await http.post<Pedido>('/pedidos', payload)
  return data
}
