import { http } from '../../api/http'
import type { CriarPedidoPayload, Pedido } from '../../types/pedido'

export async function criarPedidoOnline(payload: CriarPedidoPayload): Promise<Pedido> {
  const { data } = await http.post<Pedido>('/pedidos', payload)
  return data
}

export async function consultarStatusPedidoCliente(
  pedidoId: number,
  telefoneDigitos: string,
): Promise<Pedido> {
  const { data } = await http.get<Pedido>(`/pedidos/${pedidoId}/status-cliente`, {
    params: { telefone: telefoneDigitos },
  })
  return data
}

export async function cancelarPedidoPeloCliente(
  pedidoId: number,
  telefoneDigitos: string,
): Promise<Pedido> {
  const { data } = await http.post<Pedido>(`/pedidos/${pedidoId}/cancelar-cliente`, {
    telefone: telefoneDigitos,
  })
  return data
}
