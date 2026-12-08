import type { ItemCarrinho, Produto } from '../../types/catalogo'

export function adicionarItemLista(
  atual: ItemCarrinho[],
  produto: Produto,
  quantidade = 1,
  observacao = '',
): ItemCarrinho[] {
  const qtdValida = Math.max(1, Math.floor(quantidade))
  const obsLimpa = observacao.trim()
  const existente = atual.find((item) => item.produto.id === produto.id)

  if (existente) {
    return atual.map((item) =>
      item.produto.id === produto.id
        ? {
            ...item,
            produto,
            quantidade: item.quantidade + qtdValida,
            observacao: obsLimpa || item.observacao,
          }
        : item,
    )
  }

  return [...atual, { produto, quantidade: qtdValida, observacao: obsLimpa }]
}

export function aumentarItemLista(atual: ItemCarrinho[], produtoId: number): ItemCarrinho[] {
  return atual.map((item) =>
    item.produto.id === produtoId ? { ...item, quantidade: item.quantidade + 1 } : item,
  )
}

/**
 * Regra UC04: quando a quantidade atual for 1, diminuir remove o item do carrinho.
 */
export function diminuirItemLista(atual: ItemCarrinho[], produtoId: number): ItemCarrinho[] {
  return atual
    .map((item) =>
      item.produto.id === produtoId ? { ...item, quantidade: item.quantidade - 1 } : item,
    )
    .filter((item) => item.quantidade > 0)
}

export function atualizarObservacaoLista(
  atual: ItemCarrinho[],
  produtoId: number,
  observacao: string,
): ItemCarrinho[] {
  const obsLimpa = observacao.slice(0, 255)
  return atual.map((item) =>
    item.produto.id === produtoId ? { ...item, observacao: obsLimpa } : item,
  )
}

export function removerItemLista(atual: ItemCarrinho[], produtoId: number): ItemCarrinho[] {
  return atual.filter((item) => item.produto.id !== produtoId)
}

export function calcularSubtotal(itens: ItemCarrinho[]): number {
  const soma = itens.reduce((acc, item) => acc + Number(item.produto.preco) * item.quantidade, 0)
  return Math.round(soma * 100) / 100
}

export function calcularQuantidadeTotal(itens: ItemCarrinho[]): number {
  return itens.reduce((acc, item) => acc + item.quantidade, 0)
}
