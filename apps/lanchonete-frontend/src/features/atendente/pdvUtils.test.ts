import { describe, expect, it } from 'vitest'
import type { Produto } from '../../types/catalogo'
import { montarPayloadPedidoPresencial } from './pdvUtils'

const PRODUTO_MOCK: Produto = {
  id: 7,
  nome: 'X-Bacon Explosão',
  preco: 28,
  disponivel: true,
  categoriaId: 1,
}

describe('pdvUtils - montarPayloadPedidoPresencial', () => {
  it('monta pedido presencial na mesa com fallback automatico "Mesa X" e sem exigir telefone', () => {
    const res = montarPayloadPedidoPresencial({
      itens: [{ produto: PRODUTO_MOCK, quantidade: 2, observacao: '  Sem maionese  ' }],
      formaConsumo: 'LOCAL',
      mesaNumero: '5',
      nomeCliente: '',
      telefoneCliente: '',
      rua: '',
      numero: '',
      bairro: '',
      complemento: '',
      pontoReferencia: '',
      formaPagamento: 'CARTAO',
      precisaTroco: false,
      trocoPara: '',
      cupomCodigo: 'DEMO10',
      totalEstimado: 50.4,
    })

    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.payload.origem).toBe('PRESENCIAL')
      expect(res.payload.cliente.nome).toBe('Mesa 5')
      expect(res.payload.cliente.telefone).toBeUndefined()
      expect(res.payload.mesaNumero).toBe(5)
      expect(res.payload.itens[0].observacao).toBe('Sem maionese')
      expect(res.payload.cupomCodigo).toBe('DEMO10')
    }
  })

  it('rejeita retirada sem nome do cliente e telefone parcial invalido', () => {
    const semNome = montarPayloadPedidoPresencial({
      itens: [{ produto: PRODUTO_MOCK, quantidade: 1, observacao: '' }],
      formaConsumo: 'RETIRADA',
      mesaNumero: '',
      nomeCliente: ' ',
      telefoneCliente: '',
      rua: '',
      numero: '',
      bairro: '',
      complemento: '',
      pontoReferencia: '',
      formaPagamento: 'PIX',
      precisaTroco: false,
      trocoPara: '',
      cupomCodigo: null,
      totalEstimado: 28,
    })
    expect(semNome.ok).toBe(false)

    const telParcial = montarPayloadPedidoPresencial({
      itens: [{ produto: PRODUTO_MOCK, quantidade: 1, observacao: '' }],
      formaConsumo: 'RETIRADA',
      mesaNumero: '',
      nomeCliente: 'Pedro',
      telefoneCliente: '(83) 9888',
      rua: '',
      numero: '',
      bairro: '',
      complemento: '',
      pontoReferencia: '',
      formaPagamento: 'PIX',
      precisaTroco: false,
      trocoPara: '',
      cupomCodigo: null,
      totalEstimado: 28,
    })
    expect(telParcial.ok).toBe(false)
  })

  it('valida endereco e valor minimo de troco para entrega em dinheiro', () => {
    const trocoInsuficiente = montarPayloadPedidoPresencial({
      itens: [{ produto: PRODUTO_MOCK, quantidade: 1, observacao: '' }],
      formaConsumo: 'ENTREGA',
      mesaNumero: '',
      nomeCliente: 'Juliana',
      telefoneCliente: '(83) 98888-7777',
      rua: 'Rua das Flores',
      numero: '100',
      bairro: 'Centro',
      complemento: '',
      pontoReferencia: '',
      formaPagamento: 'DINHEIRO',
      precisaTroco: true,
      trocoPara: '30',
      cupomCodigo: null,
      totalEstimado: 33,
    })
    expect(trocoInsuficiente.ok).toBe(false)

    const valido = montarPayloadPedidoPresencial({
      itens: [{ produto: PRODUTO_MOCK, quantidade: 1, observacao: '' }],
      formaConsumo: 'ENTREGA',
      mesaNumero: '',
      nomeCliente: 'Juliana',
      telefoneCliente: '(83) 98888-7777',
      rua: 'Rua das Flores',
      numero: '100',
      bairro: 'Centro',
      complemento: '',
      pontoReferencia: '',
      formaPagamento: 'DINHEIRO',
      precisaTroco: true,
      trocoPara: '50',
      cupomCodigo: null,
      totalEstimado: 33,
    })
    expect(valido.ok).toBe(true)
    if (valido.ok) {
      expect(valido.payload.trocoPara).toBe(50)
      expect(valido.payload.cliente.telefone).toBe('83988887777')
    }
  })
})
