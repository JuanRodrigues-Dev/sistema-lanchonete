import { http } from '../../api/http'
import type {
  CriarPedidoPayload,
  FiltroListarPedidos,
  PaginaPedidos,
  Pedido,
  StatusPagamento,
  StatusPedido,
} from '../../types/pedido'

export async function listarPedidos(filtros: FiltroListarPedidos = {}): Promise<PaginaPedidos> {
  const { data } = await http.get<PaginaPedidos>('/pedidos', { params: filtros })
  return data
}

export async function listarFilaCozinha(): Promise<Pedido[]> {
  const { data } = await http.get<Pedido[]>('/pedidos/fila-cozinha')
  return data
}

export async function buscarPedidoPorId(id: number): Promise<Pedido> {
  const { data } = await http.get<Pedido>(`/pedidos/${id}`)
  return data
}

export async function criarPedidoInterno(payload: CriarPedidoPayload): Promise<Pedido> {
  const { data } = await http.post<Pedido>('/pedidos', payload)
  return data
}

export async function assumirPedido(id: number): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pedidos/${id}/assumir`)
  return data
}

export async function confirmarPedido(id: number): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pedidos/${id}/confirmar`)
  return data
}

export async function encaminharPedidoCozinha(id: number): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pedidos/${id}/encaminhar-cozinha`)
  return data
}

export async function iniciarPreparoPedido(id: number): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pedidos/${id}/iniciar-preparo`)
  return data
}

export async function concluirPreparoPedido(id: number): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pedidos/${id}/concluir`)
  return data
}

export async function avancarStatusPedido(id: number, status: StatusPedido): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pedidos/${id}/avancar-status`, { status })
  return data
}

export async function cancelarPedidoInterno(id: number, motivo: string): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pedidos/${id}/cancelar`, { motivo })
  return data
}

export async function registrarPagamentoPedido(pedidoId: number): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pagamentos/${pedidoId}/registrar`)
  return data
}

export async function marcarPagamentoFiado(pedidoId: number): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pagamentos/${pedidoId}/fiado`)
  return data
}

export async function atualizarStatusPagamento(
  pedidoId: number,
  status: StatusPagamento,
): Promise<Pedido> {
  const { data } = await http.patch<Pedido>(`/pagamentos/${pedidoId}/status`, { status })
  return data
}
