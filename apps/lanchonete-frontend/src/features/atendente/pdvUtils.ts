import { extrairDigitosTelefone } from '../../shared/telefone'
import type { ItemCarrinho } from '../../types/catalogo'
import type { CriarPedidoPayload, FormaConsumo, FormaPagamento } from '../../types/pedido'

export interface DadosFormularioPdv {
  itens: ItemCarrinho[]
  formaConsumo: FormaConsumo
  mesaNumero: string
  nomeCliente: string
  telefoneCliente: string
  rua: string
  numero: string
  bairro: string
  complemento: string
  pontoReferencia: string
  formaPagamento: FormaPagamento
  precisaTroco: boolean
  trocoPara: string
  cupomCodigo: string | null
  totalEstimado: number
}

export type ResultadoValidacaoPdv =
  | { ok: true; payload: CriarPedidoPayload }
  | { ok: false; erro: string }

export function montarPayloadPedidoPresencial(dados: DadosFormularioPdv): ResultadoValidacaoPdv {
  if (dados.itens.length === 0) {
    return { ok: false, erro: 'Adicione pelo menos um produto à comanda.' }
  }

  let mesaFinal: number | undefined
  if (dados.formaConsumo === 'LOCAL') {
    const mesaNum = Number(dados.mesaNumero)
    if (!dados.mesaNumero.trim() || !Number.isInteger(mesaNum) || mesaNum < 1) {
      return { ok: false, erro: 'Informe um número de mesa válido (a partir de 1).' }
    }
    mesaFinal = mesaNum
  }

  const nomeDigitado = dados.nomeCliente.trim()
  const nomeFinal =
    nomeDigitado || (dados.formaConsumo === 'LOCAL' && mesaFinal ? `Mesa ${mesaFinal}` : '')

  if (nomeFinal.length < 2) {
    return { ok: false, erro: 'Informe o nome do cliente para retirada ou entrega.' }
  }

  const digitosTel = extrairDigitosTelefone(dados.telefoneCliente)
  if (digitosTel.length > 0 && (digitosTel.length < 10 || digitosTel.length > 15)) {
    return {
      ok: false,
      erro: 'Telefone inválido: deixe em branco no atendimento presencial ou informe DDD + número.',
    }
  }

  if (dados.formaConsumo === 'ENTREGA') {
    if (!dados.rua.trim() || !dados.numero.trim() || !dados.bairro.trim()) {
      return { ok: false, erro: 'Preencha rua, número e bairro para pedidos de entrega.' }
    }
  }

  const permitirTroco =
    dados.formaConsumo === 'ENTREGA' &&
    dados.formaPagamento === 'DINHEIRO' &&
    dados.precisaTroco

  let valorTroco: number | undefined
  if (permitirTroco) {
    const numTroco = Number(dados.trocoPara)
    if (!dados.trocoPara.trim() || Number.isNaN(numTroco) || numTroco < dados.totalEstimado) {
      return {
        ok: false,
        erro: `O valor para troco deve ser de pelo menos R$ ${dados.totalEstimado.toFixed(2)}.`,
      }
    }
    valorTroco = numTroco
  }

  return {
    ok: true,
    payload: {
      origem: 'PRESENCIAL',
      formaConsumo: dados.formaConsumo,
      cliente: {
        nome: nomeFinal,
        telefone: digitosTel || undefined,
      },
      itens: dados.itens.map((item) => ({
        produtoId: item.produto.id,
        quantidade: item.quantidade,
        observacao: item.observacao.trim() || undefined,
      })),
      cupomCodigo: dados.cupomCodigo ?? undefined,
      formaPagamento: dados.formaPagamento,
      trocoPara: valorTroco,
      mesaNumero: mesaFinal,
      endereco:
        dados.formaConsumo === 'ENTREGA'
          ? {
              rua: dados.rua.trim(),
              numero: dados.numero.trim(),
              bairro: dados.bairro.trim(),
              complemento: dados.complemento.trim() || undefined,
              pontoReferencia: dados.pontoReferencia.trim() || undefined,
            }
          : undefined,
    },
  }
}
