import { type FormEvent, useEffect, useState } from 'react'
import { extrairMensagemErro } from '../../../api/http'
import { useToast } from '../../../shared/feedback/useToast'
import type { Categoria, ConfiguracaoLoja, ItemCarrinho, Produto } from '../../../types/catalogo'
import type { FormaConsumo, FormaPagamento, Pedido } from '../../../types/pedido'
import {
  listarCategorias,
  listarProdutos,
  obterConfiguracaoLoja,
} from '../../cardapio/catalogoService'
import {
  adicionarItemLista,
  atualizarObservacaoLista,
  aumentarItemLista,
  calcularQuantidadeTotal,
  calcularSubtotal,
  diminuirItemLista,
  removerItemLista,
} from '../../carrinho/carrinhoUtils'
import { validarCupom } from '../../carrinho/cupomService'
import {
  criarPedidoInterno,
  encaminharPedidoCozinha,
} from '../../pedidos/pedidoOperacionalService'
import { montarPayloadPedidoPresencial } from '../pdvUtils'

const TAXA_FALLBACK = 5

export function usePdvPresencial() {
  const { notificar } = useToast()

  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [configLoja, setConfigLoja] = useState<ConfiguracaoLoja | null>(null)
  const [carregandoCatalogo, setCarregandoCatalogo] = useState(true)
  const [erroCatalogo, setErroCatalogo] = useState<string | null>(null)

  const [categoriaAtiva, setCategoriaAtiva] = useState<number | null>(null)
  const [busca, setBusca] = useState('')

  const [itens, setItens] = useState<ItemCarrinho[]>([])
  const [formaConsumo, setFormaConsumo] = useState<FormaConsumo>('LOCAL')
  const [mesaNumero, setMesaNumero] = useState('')
  const [nomeCliente, setNomeCliente] = useState('')
  const [telefoneCliente, setTelefoneCliente] = useState('')

  const [rua, setRua] = useState('')
  const [numero, setNumero] = useState('')
  const [bairro, setBairro] = useState('')
  const [complemento, setComplemento] = useState('')
  const [pontoReferencia, setPontoReferencia] = useState('')

  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX')
  const [precisaTroco, setPrecisaTroco] = useState(false)
  const [trocoPara, setTrocoPara] = useState('')

  const [cupomInput, setCupomInput] = useState('')
  const [cupomCodigo, setCupomCodigo] = useState<string | null>(null)
  const [descontoCupom, setDescontoCupom] = useState(0)
  const [validandoCupom, setValidandoCupom] = useState(false)

  const [encaminharImediatamente, setEncaminharImediatamente] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [erroFormulario, setErroFormulario] = useState<string | null>(null)
  const [ultimoPedidoCriado, setUltimoPedidoCriado] = useState<Pedido | null>(null)
  const [encaminhandoUltimo, setEncaminhandoUltimo] = useState(false)

  useEffect(() => {
    let ativo = true
    Promise.all([listarCategorias(), listarProdutos(true), obterConfiguracaoLoja()])
      .then(([cats, prods, cfg]) => {
        if (!ativo) return
        setCategorias(cats)
        setProdutos(prods)
        setConfigLoja(cfg)
        setErroCatalogo(null)
      })
      .catch((err) => {
        if (!ativo) return
        setErroCatalogo(
          extrairMensagemErro(err, 'Não foi possível carregar o catálogo para o PDV.'),
        )
      })
      .finally(() => {
        if (ativo) setCarregandoCatalogo(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  const subtotal = calcularSubtotal(itens)
  const qtdTotalItens = calcularQuantidadeTotal(itens)
  const taxaEntrega =
    formaConsumo === 'ENTREGA' ? Number(configLoja?.taxaEntregaPadrao ?? TAXA_FALLBACK) : 0
  const descontoEfetivo = Math.min(descontoCupom, subtotal)
  const totalEstimado =
    Math.round((Math.max(0, subtotal - descontoEfetivo) + taxaEntrega) * 100) / 100

  function revalidarCupomSeNecessario(novosItens: ItemCarrinho[]) {
    if (!cupomCodigo) return
    const novoSubtotal = calcularSubtotal(novosItens)
    if (novoSubtotal <= 0) {
      setCupomCodigo(null)
      setDescontoCupom(0)
      return
    }
    validarCupom(cupomCodigo, novoSubtotal)
      .then((res) => setDescontoCupom(Number(res.desconto)))
      .catch(() => {
        setCupomCodigo(null)
        setDescontoCupom(0)
        notificar('Cupom removido pois o valor mínimo deixou de ser atendido.', 'info')
      })
  }

  function adicionarProduto(produto: Produto) {
    setItens((atual) => {
      const proximos = adicionarItemLista(atual, produto, 1)
      revalidarCupomSeNecessario(proximos)
      return proximos
    })
  }

  function aumentarItem(produtoId: number) {
    setItens((atual) => {
      const proximos = aumentarItemLista(atual, produtoId)
      revalidarCupomSeNecessario(proximos)
      return proximos
    })
  }

  function diminuirItem(produtoId: number) {
    setItens((atual) => {
      const proximos = diminuirItemLista(atual, produtoId)
      revalidarCupomSeNecessario(proximos)
      return proximos
    })
  }

  function removerItem(produtoId: number) {
    setItens((atual) => {
      const proximos = removerItemLista(atual, produtoId)
      revalidarCupomSeNecessario(proximos)
      return proximos
    })
  }

  function atualizarObservacao(produtoId: number, valor: string) {
    setItens((atual) => atualizarObservacaoLista(atual, produtoId, valor))
  }

  function limparComanda() {
    setItens([])
    setMesaNumero('')
    setNomeCliente('')
    setTelefoneCliente('')
    setRua('')
    setNumero('')
    setBairro('')
    setComplemento('')
    setPontoReferencia('')
    setPrecisaTroco(false)
    setTrocoPara('')
    setCupomInput('')
    setCupomCodigo(null)
    setDescontoCupom(0)
    setErroFormulario(null)
  }

  function selecionarConsumo(nova: FormaConsumo) {
    setFormaConsumo(nova)
    if (nova !== 'ENTREGA') {
      setPrecisaTroco(false)
      setTrocoPara('')
    }
  }

  function selecionarPagamento(nova: FormaPagamento) {
    setFormaPagamento(nova)
    if (nova !== 'DINHEIRO') {
      setPrecisaTroco(false)
      setTrocoPara('')
    }
  }

  async function aplicarCupom() {
    const codigoLimpo = cupomInput.trim().toUpperCase()
    if (!codigoLimpo || subtotal <= 0) return

    setValidandoCupom(true)
    try {
      const res = await validarCupom(codigoLimpo, subtotal)
      setCupomCodigo(res.codigo)
      setDescontoCupom(Number(res.desconto))
      setCupomInput('')
      notificar(`Cupom ${res.codigo} aplicado`)
    } catch (err) {
      notificar(extrairMensagemErro(err, 'Cupom inválido para esta comanda.'), 'erro')
    } finally {
      setValidandoCupom(false)
    }
  }

  function removerCupom() {
    setCupomCodigo(null)
    setDescontoCupom(0)
  }

  async function registrarPedido(event: FormEvent) {
    event.preventDefault()

    const resultado = montarPayloadPedidoPresencial({
      itens,
      formaConsumo,
      mesaNumero,
      nomeCliente,
      telefoneCliente,
      rua,
      numero,
      bairro,
      complemento,
      pontoReferencia,
      formaPagamento,
      precisaTroco,
      trocoPara,
      cupomCodigo,
      totalEstimado,
    })

    if (!resultado.ok) {
      setErroFormulario(resultado.erro)
      return
    }

    setEnviando(true)
    setErroFormulario(null)

    try {
      let pedidoFinal = await criarPedidoInterno(resultado.payload)

      if (encaminharImediatamente) {
        try {
          pedidoFinal = await encaminharPedidoCozinha(pedidoFinal.id)
          notificar(`Pedido #${pedidoFinal.id} registrado e enviado para a cozinha`)
        } catch (errEncaminhar) {
          notificar(
            extrairMensagemErro(
              errEncaminhar,
              `Pedido #${pedidoFinal.id} criado, mas não foi possível encaminhar automaticamente. Envie por Meus Pedidos.`,
            ),
            'info',
          )
        }
      } else {
        notificar(`Pedido #${pedidoFinal.id} registrado`)
      }

      setUltimoPedidoCriado(pedidoFinal)
      limparComanda()
    } catch (err) {
      setErroFormulario(extrairMensagemErro(err, 'Não foi possível registrar o pedido presencial.'))
    } finally {
      setEnviando(false)
    }
  }

  async function encaminharUltimoPedido() {
    if (!ultimoPedidoCriado || ultimoPedidoCriado.horaChegadaCozinha) return
    setEncaminhandoUltimo(true)
    try {
      const encaminhado = await encaminharPedidoCozinha(ultimoPedidoCriado.id)
      setUltimoPedidoCriado(encaminhado)
      notificar(`Pedido #${encaminhado.id} encaminhado para a cozinha`)
    } catch (err) {
      notificar(extrairMensagemErro(err, 'Não foi possível encaminhar à cozinha.'), 'erro')
    } finally {
      setEncaminhandoUltimo(false)
    }
  }

  const termoBusca = busca.trim().toLowerCase()
  const produtosFiltrados = produtos.filter((p) => {
    if (categoriaAtiva !== null && p.categoriaId !== categoriaAtiva) return false
    if (!termoBusca) return true
    return (
      p.nome.toLowerCase().includes(termoBusca) ||
      (p.descricao ?? '').toLowerCase().includes(termoBusca)
    )
  })

  const quantidadePorProduto = new Map<number, number>(
    itens.map((item) => [item.produto.id, item.quantidade]),
  )

  return {
    categorias,
    produtosFiltrados,
    quantidadePorProduto,
    carregandoCatalogo,
    erroCatalogo,
    categoriaAtiva,
    setCategoriaAtiva,
    busca,
    setBusca,
    itens,
    qtdTotalItens,
    subtotal,
    taxaEntrega,
    descontoEfetivo,
    totalEstimado,
    formaConsumo,
    selecionarConsumo,
    mesaNumero,
    setMesaNumero,
    nomeCliente,
    setNomeCliente,
    telefoneCliente,
    setTelefoneCliente,
    rua,
    setRua,
    numero,
    setNumero,
    bairro,
    setBairro,
    complemento,
    setComplemento,
    pontoReferencia,
    setPontoReferencia,
    formaPagamento,
    selecionarPagamento,
    precisaTroco,
    setPrecisaTroco,
    trocoPara,
    setTrocoPara,
    cupomInput,
    setCupomInput,
    cupomCodigo,
    validandoCupom,
    aplicarCupom,
    removerCupom,
    encaminharImediatamente,
    setEncaminharImediatamente,
    enviando,
    erroFormulario,
    ultimoPedidoCriado,
    fecharBannerUltimo: () => setUltimoPedidoCriado(null),
    encaminhandoUltimo,
    encaminharUltimoPedido,
    adicionarProduto,
    aumentarItem,
    diminuirItem,
    removerItem,
    atualizarObservacao,
    limparComanda,
    registrarPedido,
  }
}
