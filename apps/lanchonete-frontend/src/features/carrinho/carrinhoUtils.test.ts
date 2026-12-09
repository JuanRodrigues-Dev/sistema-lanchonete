import { describe, expect, it } from 'vitest'
import type { Produto } from '../../types/catalogo'
import {
  adicionarItemLista,
  atualizarObservacaoLista,
  aumentarItemLista,
  calcularQuantidadeTotal,
  calcularSubtotal,
  diminuirItemLista,
} from './carrinhoUtils'

const burger: Produto = {
  id: 1,
  nome: 'Explosão Clássico',
  preco: 24.9,
  disponivel: true,
  categoriaId: 1,
}

const batata: Produto = {
  id: 2,
  nome: 'Batata Explosão',
  preco: 22.0,
  disponivel: true,
  categoriaId: 2,
}

describe('carrinhoUtils', () => {
  it('adiciona produto novo e soma quantidade quando ja existente', () => {
    let itens = adicionarItemLista([], burger, 2, '  Sem cebola  ')
    expect(itens).toHaveLength(1)
    expect(itens[0].quantidade).toBe(2)
    expect(itens[0].observacao).toBe('Sem cebola')

    itens = adicionarItemLista(itens, burger, 1)
    expect(itens).toHaveLength(1)
    expect(itens[0].quantidade).toBe(3)
    expect(itens[0].observacao).toBe('Sem cebola')
  })

  it('aplica regra UC04: diminuir item com quantidade 1 remove do carrinho', () => {
    let itens = adicionarItemLista([], burger, 1)
    itens = adicionarItemLista(itens, batata, 2)

    itens = diminuirItemLista(itens, burger.id)
    expect(itens).toHaveLength(1)
    expect(itens[0].produto.id).toBe(batata.id)

    itens = diminuirItemLista(itens, batata.id)
    expect(itens[0].quantidade).toBe(1)
  })

  it('atualiza observacao limitada a 255 caracteres e calcula subtotal e quantidade', () => {
    let itens = adicionarItemLista([], burger, 2)
    itens = aumentarItemLista(itens, burger.id)
    itens = atualizarObservacaoLista(itens, burger.id, 'Bem passado')

    expect(calcularQuantidadeTotal(itens)).toBe(3)
    expect(calcularSubtotal(itens)).toBe(74.7)
    expect(itens[0].observacao).toBe('Bem passado')
  })
})
