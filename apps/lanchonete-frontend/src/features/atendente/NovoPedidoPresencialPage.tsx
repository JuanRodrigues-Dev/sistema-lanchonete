import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Banknote,
  Bike,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Search,
  Send,
  ShoppingBag,
  Store,
  TicketPercent,
  Trash2,
  Utensils,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import { formatarTelefone } from '../../shared/telefone'
import type { Categoria, ConfiguracaoLoja, ItemCarrinho, Produto } from '../../types/catalogo'
import type { FormaConsumo, FormaPagamento, Pedido } from '../../types/pedido'
import {
  listarCategorias,
  listarProdutos,
  obterConfiguracaoLoja,
} from '../cardapio/catalogoService'
import {
  adicionarItemLista,
  atualizarObservacaoLista,
  aumentarItemLista,
  calcularQuantidadeTotal,
  calcularSubtotal,
  diminuirItemLista,
  removerItemLista,
} from '../carrinho/carrinhoUtils'
import { validarCupom } from '../carrinho/cupomService'
import {
  criarPedidoInterno,
  encaminharPedidoCozinha,
} from '../pedidos/pedidoOperacionalService'
import { montarPayloadPedidoPresencial } from './pdvUtils'

const TAXA_FALLBACK = 5
const FORMATADOR_MOEDA = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatarMoeda(valor: number): string {
  return FORMATADOR_MOEDA.format(Number(valor) || 0)
}

export default function NovoPedidoPresencialPage() {
  const { notificar } = useToast()

  // Catálogo e configurações
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [configLoja, setConfigLoja] = useState<ConfiguracaoLoja | null>(null)
  const [carregandoCatalogo, setCarregandoCatalogo] = useState(true)
  const [erroCatalogo, setErroCatalogo] = useState<string | null>(null)

  const [categoriaAtiva, setCategoriaAtiva] = useState<number | null>(null)
  const [busca, setBusca] = useState('')

  // Estado da comanda PDV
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
  const totalEstimado = Math.round((Math.max(0, subtotal - descontoEfetivo) + taxaEntrega) * 100) / 100

  function revalidarCupomSeNecessario(novosItens: ItemCarrinho[]) {
    if (!cupomCodigo) return
    const novoSubtotal = calcularSubtotal(novosItens)
    if (novoSubtotal <= 0) {
      setCupomCodigo(null)
      setDescontoCupom(0)
      return
    }
    validarCupom(cupomCodigo, novoSubtotal)
      .then((res) => {
        setDescontoCupom(Number(res.desconto))
      })
      .catch(() => {
        setCupomCodigo(null)
        setDescontoCupom(0)
        notificar('Cupom removido pois o valor mínimo deixou de ser atendido.', 'info')
      })
  }

  function handleAdicionarProduto(produto: Produto) {
    setItens((atual) => {
      const proximos = adicionarItemLista(atual, produto, 1)
      revalidarCupomSeNecessario(proximos)
      return proximos
    })
  }

  function handleAumentar(produtoId: number) {
    setItens((atual) => {
      const proximos = aumentarItemLista(atual, produtoId)
      revalidarCupomSeNecessario(proximos)
      return proximos
    })
  }

  function handleDiminuir(produtoId: number) {
    setItens((atual) => {
      const proximos = diminuirItemLista(atual, produtoId)
      revalidarCupomSeNecessario(proximos)
      return proximos
    })
  }

  function handleRemover(produtoId: number) {
    setItens((atual) => {
      const proximos = removerItemLista(atual, produtoId)
      revalidarCupomSeNecessario(proximos)
      return proximos
    })
  }

  function handleObservacao(produtoId: number, valor: string) {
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

  async function handleAplicarCupom() {
    const codigoLimpo = cupomInput.trim().toUpperCase()
    if (!codigoLimpo || subtotal <= 0) return

    setValidandoCupom(true)
    try {
      const res = await validarCupom(codigoLimpo, subtotal)
      setCupomCodigo(res.codigo)
      setDescontoCupom(Number(res.desconto))
      setCupomInput('')
      notificar(`Cupom ${res.codigo} aplicado!`)
    } catch (err) {
      notificar(extrairMensagemErro(err, 'Cupom inválido para esta comanda.'), 'erro')
    } finally {
      setValidandoCupom(false)
    }
  }

  async function handleRegistrarPedido(event: FormEvent) {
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
          notificar(`Pedido #${pedidoFinal.id} registrado e enviado para a cozinha!`)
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
        notificar(`Pedido #${pedidoFinal.id} registrado (aguardando envio para a cozinha).`)
      }

      setUltimoPedidoCriado(pedidoFinal)
      limparComanda()
    } catch (err) {
      setErroFormulario(extrairMensagemErro(err, 'Não foi possível registrar o pedido presencial.'))
    } finally {
      setEnviando(false)
    }
  }

  async function handleEncaminharUltimoBanner() {
    if (!ultimoPedidoCriado || ultimoPedidoCriado.horaChegadaCozinha) return
    setEncaminhandoUltimo(true)
    try {
      const encaminhado = await encaminharPedidoCozinha(ultimoPedidoCriado.id)
      setUltimoPedidoCriado(encaminhado)
      notificar(`Pedido #${encaminhado.id} encaminhado para a cozinha!`)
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

  return (
    <div className="space-y-5">
      {/* Banner de confirmação rápida do último pedido lançado */}
      {ultimoPedidoCriado && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-alface-600/30 bg-alface-100 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-alface-700" aria-hidden="true" />
            <div className="text-xs text-ink-900">
              <strong className="text-sm font-extrabold">
                Pedido #{ultimoPedidoCriado.id} registrado ({formatarMoeda(ultimoPedidoCriado.total)})
              </strong>
              <span className="block text-ink-700">
                {ultimoPedidoCriado.horaChegadaCozinha
                  ? 'Já encaminhado para a fila da cozinha em tempo real.'
                  : 'Ainda não encaminhado para a cozinha.'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!ultimoPedidoCriado.horaChegadaCozinha && (
              <button
                type="button"
                disabled={encaminhandoUltimo}
                onClick={() => void handleEncaminharUltimoBanner()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brasa-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brasa-600 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {encaminhandoUltimo ? 'Enviando...' : 'Encaminhar p/ cozinha agora'}
              </button>
            )}
            <Link
              to="/atendente/meus-pedidos"
              className="inline-flex items-center gap-1.5 rounded-xl border border-alface-700/25 bg-surface-card px-3.5 py-2 text-xs font-bold text-ink-800 transition hover:border-brand-600 hover:text-brand-600"
            >
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              Meus pedidos
            </Link>
            <button
              type="button"
              onClick={() => setUltimoPedidoCriado(null)}
              aria-label="Fechar aviso"
              className="cursor-pointer rounded-lg p-1.5 text-ink-600 hover:bg-white/50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {erroCatalogo && <AlertMessage tipo="erro" mensagem={erroCatalogo} />}

      <div className="grid items-start gap-6 xl:grid-cols-12">
        {/* Coluna Esquerda (7 cols): Busca, Categorias e Grade Rápida de Produtos */}
        <div className="space-y-4 xl:col-span-7">
          <div className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar produto no PDV..."
                className="w-full rounded-xl border border-surface-border bg-surface-bg py-2.5 pr-4 pl-10 text-sm font-semibold text-ink-900 transition outline-none focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCategoriaAtiva(null)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  categoriaAtiva === null
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-surface-bg text-ink-700 hover:text-brand-600'
                }`}
              >
                Todos
              </button>
              {categorias.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoriaAtiva(cat.id)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    categoriaAtiva === cat.id
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'bg-surface-bg text-ink-700 hover:text-brand-600'
                  }`}
                >
                  {cat.nome}
                </button>
              ))}
            </div>
          </div>

          {carregandoCatalogo ? (
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
            </div>
          ) : produtosFiltrados.length === 0 ? (
            <EmptyState
              icone={<UtensilsCrossed className="h-6 w-6" aria-hidden="true" />}
              titulo="Nenhum produto encontrado"
              descricao="Tente outro termo de busca ou selecione outra categoria."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {produtosFiltrados.map((produto) => {
                const qtdNaComanda = quantidadePorProduto.get(produto.id) ?? 0
                return (
                  <button
                    key={produto.id}
                    type="button"
                    onClick={() => handleAdicionarProduto(produto)}
                    className={`group relative flex cursor-pointer flex-col justify-between rounded-2xl border bg-surface-card p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-brand-600 hover:shadow-md ${
                      qtdNaComanda > 0
                        ? 'border-brand-600 ring-2 ring-brand-600/15'
                        : 'border-surface-border'
                    }`}
                  >
                    {qtdNaComanda > 0 && (
                      <span className="absolute -top-2 -right-2 inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-extrabold text-white shadow-xs">
                        {qtdNaComanda}x
                      </span>
                    )}

                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-ink-400 uppercase">
                        {produto.categoria?.nome ?? 'Cardápio'}
                      </span>
                      <h3 className="line-clamp-2 text-sm font-extrabold text-ink-900 group-hover:text-brand-600">
                        {produto.nome}
                      </h3>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-surface-border pt-2.5">
                      <span className="text-sm font-extrabold text-brand-600">
                        {formatarMoeda(produto.preco)}
                      </span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-bg text-ink-700 transition group-hover:bg-brand-600 group-hover:text-white">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Coluna Direita (5 cols): Comanda Lateral Fixa */}
        <aside className="xl:sticky xl:top-6 xl:col-span-5">
          <form
            onSubmit={(e) => void handleRegistrarPedido(e)}
            className="space-y-5 rounded-3xl border border-surface-border bg-surface-card p-5 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-surface-border pb-3.5">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-brand-600" aria-hidden="true" />
                <h2 className="text-base font-extrabold text-ink-900">
                  Comanda Presencial ({qtdTotalItens})
                </h2>
              </div>

              {itens.length > 0 && (
                <button
                  type="button"
                  onClick={limparComanda}
                  className="cursor-pointer text-xs font-bold text-ink-500 transition hover:text-brand-600"
                >
                  Limpar tudo
                </button>
              )}
            </div>

            {/* Itens da comanda com observação por item */}
            {itens.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-surface-border bg-surface-bg p-6 text-center text-xs text-ink-500">
                Toque nos produtos ao lado para montar a comanda do cliente.
              </div>
            ) : (
              <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
                {itens.map((item) => (
                  <li
                    key={item.produto.id}
                    className="space-y-2 rounded-2xl border border-surface-border bg-surface-bg p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-ink-900">
                          {item.produto.nome}
                        </p>
                        <p className="text-[11px] font-semibold text-ink-500">
                          {formatarMoeda(Number(item.produto.preco) * item.quantidade)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDiminuir(item.produto.id)}
                          aria-label={`Diminuir ${item.produto.nome}`}
                          className="cursor-pointer rounded-lg border border-surface-border bg-surface-card p-1 text-ink-700 hover:border-brand-600 hover:text-brand-600"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="min-w-[1.5rem] text-center text-xs font-extrabold text-ink-900">
                          {item.quantidade}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAumentar(item.produto.id)}
                          aria-label={`Aumentar ${item.produto.nome}`}
                          className="cursor-pointer rounded-lg border border-surface-border bg-surface-card p-1 text-ink-700 hover:border-brand-600 hover:text-brand-600"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemover(item.produto.id)}
                          aria-label={`Remover ${item.produto.nome}`}
                          className="ml-1 cursor-pointer rounded-lg p-1 text-ink-400 hover:bg-brand-50 hover:text-brand-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      maxLength={255}
                      value={item.observacao}
                      onChange={(e) => handleObservacao(item.produto.id, e.target.value)}
                      placeholder="Observação do item (ex.: sem cebola, bem passado)..."
                      aria-label={`Observação de ${item.produto.nome}`}
                      className="w-full rounded-xl border border-surface-border bg-surface-card px-2.5 py-1.5 text-xs text-ink-800 outline-none focus:border-brand-600"
                    />
                  </li>
                ))}
              </ul>
            )}

            {/* Modalidade de Consumo */}
            <div className="space-y-2.5 border-t border-surface-border pt-4">
              <span className="block text-xs font-extrabold tracking-wide text-ink-700 uppercase">
                Modalidade de Consumo
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { valor: 'LOCAL', rotulo: 'Mesa', icone: Utensils },
                    { valor: 'RETIRADA', rotulo: 'Viagem', icone: Store },
                    { valor: 'ENTREGA', rotulo: 'Entrega', icone: Bike },
                  ] as const
                ).map((op) => {
                  const Icone = op.icone
                  const ativa = formaConsumo === op.valor
                  return (
                    <button
                      key={op.valor}
                      type="button"
                      onClick={() => selecionarConsumo(op.valor)}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition ${
                        ativa
                          ? 'border-brand-600 bg-brand-50 text-brand-700'
                          : 'border-surface-border bg-surface-bg text-ink-600 hover:border-brand-600/40'
                      }`}
                    >
                      <Icone className="h-4 w-4" aria-hidden="true" />
                      {op.rotulo}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Campos do Cliente / Mesa / Endereço */}
            <div className="space-y-3">
              {formaConsumo === 'LOCAL' && (
                <div>
                  <label
                    htmlFor="pdv-mesa"
                    className="mb-1 block text-xs font-bold text-ink-700"
                  >
                    Número da mesa *
                  </label>
                  <input
                    id="pdv-mesa"
                    type="number"
                    min={1}
                    required
                    value={mesaNumero}
                    onChange={(e) => setMesaNumero(e.target.value)}
                    placeholder="Ex.: 4"
                    className="w-full rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
                  />
                </div>
              )}

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pdv-nome"
                    className="mb-1 block text-xs font-bold text-ink-700"
                  >
                    Cliente {formaConsumo === 'LOCAL' ? '(opcional)' : '*'}
                  </label>
                  <input
                    id="pdv-nome"
                    type="text"
                    required={formaConsumo !== 'LOCAL'}
                    value={nomeCliente}
                    onChange={(e) => setNomeCliente(e.target.value)}
                    placeholder={
                      formaConsumo === 'LOCAL' ? 'Ex.: Carlos (ou usa Mesa)' : 'Nome do cliente'
                    }
                    className="w-full rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pdv-telefone"
                    className="mb-1 block text-xs font-bold text-ink-700"
                  >
                    Telefone (opcional)
                  </label>
                  <input
                    id="pdv-telefone"
                    type="tel"
                    value={telefoneCliente}
                    onChange={(e) => setTelefoneCliente(formatarTelefone(e.target.value))}
                    placeholder="(83) 98888-7777"
                    className="w-full rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
                  />
                </div>
              </div>

              {formaConsumo === 'ENTREGA' && (
                <div className="space-y-2.5 rounded-2xl border border-surface-border bg-surface-bg p-3">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        required
                        value={rua}
                        onChange={(e) => setRua(e.target.value)}
                        placeholder="Rua / Avenida *"
                        aria-label="Rua"
                        className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        required
                        value={numero}
                        onChange={(e) => setNumero(e.target.value)}
                        placeholder="Nº *"
                        aria-label="Número"
                        className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      placeholder="Bairro *"
                      aria-label="Bairro"
                      className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
                    />
                    <input
                      type="text"
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                      placeholder="Complemento"
                      aria-label="Complemento"
                      className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
                    />
                  </div>

                  <input
                    type="text"
                    value={pontoReferencia}
                    onChange={(e) => setPontoReferencia(e.target.value)}
                    placeholder="Ponto de referência"
                    aria-label="Ponto de referência"
                    className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
                  />
                </div>
              )}
            </div>

            {/* Forma de Pagamento + Troco condicional */}
            <div className="space-y-2.5 border-t border-surface-border pt-4">
              <span className="block text-xs font-extrabold tracking-wide text-ink-700 uppercase">
                Pagamento
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { valor: 'PIX', rotulo: 'PIX', icone: QrCode },
                    { valor: 'CARTAO', rotulo: 'Cartão', icone: CreditCard },
                    { valor: 'DINHEIRO', rotulo: 'Dinheiro', icone: Banknote },
                  ] as const
                ).map((op) => {
                  const Icone = op.icone
                  const ativa = formaPagamento === op.valor
                  return (
                    <button
                      key={op.valor}
                      type="button"
                      onClick={() => selecionarPagamento(op.valor)}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition ${
                        ativa
                          ? 'border-brand-600 bg-brand-50 text-brand-700'
                          : 'border-surface-border bg-surface-bg text-ink-600 hover:border-brand-600/40'
                      }`}
                    >
                      <Icone className="h-4 w-4" aria-hidden="true" />
                      {op.rotulo}
                    </button>
                  )
                })}
              </div>

              {formaConsumo === 'ENTREGA' && formaPagamento === 'DINHEIRO' && (
                <div className="space-y-2 rounded-xl border border-surface-border bg-surface-bg p-3 text-xs">
                  <label className="flex cursor-pointer items-center gap-2 font-bold text-ink-800">
                    <input
                      type="checkbox"
                      checked={precisaTroco}
                      onChange={(e) => setPrecisaTroco(e.target.checked)}
                      className="h-4 w-4 accent-brand-600"
                    />
                    Cliente precisa de troco na entrega
                  </label>
                  {precisaTroco && (
                    <input
                      type="number"
                      step="0.01"
                      min={totalEstimado}
                      value={trocoPara}
                      onChange={(e) => setTrocoPara(e.target.value)}
                      placeholder={`Troco para quanto? (mín. ${totalEstimado.toFixed(2)})`}
                      className="w-full rounded-xl border border-surface-border bg-surface-card px-3 py-2 text-xs font-semibold text-ink-900 outline-none focus:border-brand-600"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Cupom promocional opcional */}
            <div className="space-y-2 border-t border-surface-border pt-4">
              {cupomCodigo ? (
                <div className="flex items-center justify-between rounded-xl border border-alface-600/30 bg-alface-100 px-3 py-2 text-xs font-bold text-alface-700">
                  <span className="inline-flex items-center gap-1.5">
                    <TicketPercent className="h-4 w-4" aria-hidden="true" />
                    Cupom {cupomCodigo} (- {formatarMoeda(descontoEfetivo)})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCupomCodigo(null)
                      setDescontoCupom(0)
                    }}
                    className="cursor-pointer text-ink-700 hover:text-brand-600"
                  >
                    Remover
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={cupomInput}
                    onChange={(e) => setCupomInput(e.target.value.toUpperCase())}
                    placeholder="Cupom promocional"
                    aria-label="Código do cupom"
                    className="flex-1 rounded-xl border border-surface-border bg-surface-bg px-3 py-2 text-xs font-semibold uppercase text-ink-900 outline-none focus:border-brand-600 focus:bg-surface-card"
                  />
                  <button
                    type="button"
                    disabled={validandoCupom || !cupomInput.trim() || subtotal <= 0}
                    onClick={() => void handleAplicarCupom()}
                    className="cursor-pointer rounded-xl border border-surface-border bg-surface-bg px-3.5 py-2 text-xs font-bold text-ink-800 transition hover:border-brand-600 hover:text-brand-600 disabled:opacity-50"
                  >
                    {validandoCupom ? '...' : 'Aplicar'}
                  </button>
                </div>
              )}
            </div>

            {/* Totais e Opção de Encaminhar Imediatamente para a Cozinha */}
            <div className="space-y-2 border-t border-surface-border pt-4 text-xs">
              <div className="flex justify-between text-ink-500">
                <span>Subtotal</span>
                <span>{formatarMoeda(subtotal)}</span>
              </div>
              {descontoEfetivo > 0 && (
                <div className="flex justify-between font-bold text-alface-700">
                  <span>Desconto</span>
                  <span>- {formatarMoeda(descontoEfetivo)}</span>
                </div>
              )}
              {taxaEntrega > 0 && (
                <div className="flex justify-between text-ink-500">
                  <span>Taxa de entrega</span>
                  <span>{formatarMoeda(taxaEntrega)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-surface-border pt-2 text-base font-extrabold text-ink-900">
                <span>Total</span>
                <span>{formatarMoeda(totalEstimado)}</span>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-cheddar-500/40 bg-cheddar-100/70 p-3 text-xs">
              <input
                type="checkbox"
                checked={encaminharImediatamente}
                onChange={(e) => setEncaminharImediatamente(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-brand-600"
              />
              <span>
                <strong className="block font-extrabold text-ink-900">
                  Encaminhar imediatamente para a cozinha
                </strong>
                <span className="text-ink-600">
                  Envia a comanda direto para o KDS com alerta sonoro ao finalizar.
                </span>
              </span>
            </label>

            {erroFormulario && <AlertMessage tipo="erro" mensagem={erroFormulario} />}

            <button
              type="submit"
              disabled={enviando || itens.length === 0}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {enviando
                ? 'Registrando pedido...'
                : encaminharImediatamente
                  ? 'Registrar e enviar p/ cozinha'
                  : 'Registrar pedido presencial'}
            </button>
          </form>
        </aside>
      </div>
    </div>
  )
}
