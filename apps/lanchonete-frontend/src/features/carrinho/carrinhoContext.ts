import { createContext } from 'react'
import type { ItemCarrinho, Produto } from '../../types/catalogo'

export interface CarrinhoContextValue {
  itens: ItemCarrinho[]
  quantidadeTotal: number
  subtotal: number
  cupomCodigo: string | null
  desconto: number
  total: number
  adicionar: (produto: Produto, quantidade?: number, observacao?: string) => void
  aumentar: (produtoId: number) => void
  diminuir: (produtoId: number) => void
  atualizarObservacao: (produtoId: number, observacao: string) => void
  remover: (produtoId: number) => void
  aplicarCupom: (codigo: string, desconto: number) => void
  removerCupom: () => void
  limpar: () => void
}

export const CarrinhoContext = createContext<CarrinhoContextValue | null>(null)
