import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  QrCode,
  ShoppingBag,
  Store,
  Truck,
  UtensilsCrossed,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { useToast } from '../../shared/feedback/useToast'
import { extrairDigitosTelefone, formatarTelefone } from '../../shared/telefone'
import type { ConfiguracaoLoja } from '../../types/catalogo'
import type { FormaConsumo, FormaPagamento, Pedido } from '../../types/pedido'
import { obterConfiguracaoLoja } from '../cardapio/catalogoService'
import { useCarrinho } from '../carrinho/useCarrinho'
import { criarPedidoOnline } from './pedidoClienteService'

const TAXA_FALLBACK = 5

const OPCOES_PAGAMENTO: Array<{
  valor: FormaPagamento
  rotulo: string
  descricao: string
  icone: ReactNode
}> = [
  {
    valor: 'PIX',
    rotulo: 'PIX',
    descricao: 'Rápido e prático',
    icone: <QrCode className="h-5 w-5" aria-hidden="true" />,
  },
  {
    valor: 'CARTAO',
    rotulo: 'Cartão',
    descricao: 'Crédito ou débito',
    icone: <CreditCard className="h-5 w-5" aria-hidden="true" />,
  },
  {
    valor: 'DINHEIRO',
    rotulo: 'Dinheiro',
    descricao: 'Com troco na entrega',
    icone: <Banknote className="h-5 w-5" aria-hidden="true" />,
  },
]

export default function CheckoutPage() {
  const { itens, cupomCodigo, subtotal, desconto, total, limpar } = useCarrinho()
  const { notificar } = useToast()
  const navigate = useNavigate()

  const [configLoja, setConfigLoja] = useState<ConfiguracaoLoja | null>(null)
  const [formaConsumo, setFormaConsumo] = useState<FormaConsumo>('RETIRADA')
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [mesaNumero, setMesaNumero] = useState('')
  const [rua, setRua] = useState('')
  const [numero, setNumero] = useState('')
  const [bairro, setBairro] = useState('')
  const [complemento, setComplemento] = useState('')
  const [pontoReferencia, setPontoReferencia] = useState('')
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX')
  const [precisaTroco, setPrecisaTroco] = useState(false)
  const [trocoPara, setTrocoPara] = useState('')

  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [pedidoCriado, setPedidoCriado] = useState<Pedido | null>(null)
  const [telefoneConfirmado, setTelefoneConfirmado] = useState('')

  useEffect(() => {
    let ativo = true
    obterConfiguracaoLoja()
      .then((cfg) => {
        if (ativo) setConfigLoja(cfg)
      })
      .catch(() => {
        // Mantém fallback seguro caso a consulta falhe
      })
    return () => {
      ativo = false
    }
  }, [])

  const lojaFechada = configLoja !== null && !configLoja.lojaAberta
  const valorTaxaConfigurada = Number(configLoja?.taxaEntregaPadrao ?? TAXA_FALLBACK)
  const taxaEntrega = formaConsumo === 'ENTREGA' ? valorTaxaConfigurada : 0
  const totalEstimado = Math.round((total + taxaEntrega) * 100) / 100

  function selecionarConsumo(novaForma: FormaConsumo) {
    setFormaConsumo(novaForma)
    if (novaForma !== 'ENTREGA') {
      setPrecisaTroco(false)
      setTrocoPara('')
    }
  }

  function selecionarPagamento(novoPagamento: FormaPagamento) {
    setFormaPagamento(novoPagamento)
    if (novoPagamento !== 'DINHEIRO') {
      setPrecisaTroco(false)
      setTrocoPara('')
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (lojaFechada) return

    const digitosTel = extrairDigitosTelefone(telefone)
    if (digitosTel.length < 10 || digitosTel.length > 15) {
      setErro('Informe um telefone válido com DDD (10 ou 11 dígitos).')
      return
    }

    const permitirTroco =
      formaConsumo === 'ENTREGA' && formaPagamento === 'DINHEIRO' && precisaTroco
    const valorTrocoNum = permitirTroco && trocoPara ? Number(trocoPara) : undefined
    if (permitirTroco && (!valorTrocoNum || valorTrocoNum < totalEstimado)) {
      setErro(`O valor para troco deve ser de pelo menos R$ ${totalEstimado.toFixed(2)}.`)
      return
    }

    setErro(null)
    setEnviando(true)
    try {
      const criado = await criarPedidoOnline({
        origem: 'ONLINE',
        formaConsumo,
        cliente: {
          nome: nome.trim(),
          telefone: digitosTel,
        },
        itens: itens.map((item) => ({
          produtoId: item.produto.id,
          quantidade: item.quantidade,
          observacao: item.observacao.trim() || undefined,
        })),
        cupomCodigo: cupomCodigo ?? undefined,
        formaPagamento,
        trocoPara: valorTrocoNum,
        mesaNumero: formaConsumo === 'LOCAL' ? Number(mesaNumero) : undefined,
        endereco:
          formaConsumo === 'ENTREGA'
            ? {
                rua: rua.trim(),
                numero: numero.trim(),
                bairro: bairro.trim(),
                complemento: complemento.trim() || undefined,
                pontoReferencia: pontoReferencia.trim() || undefined,
              }
            : undefined,
      })

      setTelefoneConfirmado(digitosTel)
      setPedidoCriado(criado)
      limpar()
      notificar(`Pedido #${criado.id} enviado com sucesso!`)
    } catch (err) {
      setErro(extrairMensagemErro(err, 'Não foi possível enviar o pedido. Tente novamente.'))
    } finally {
      setEnviando(false)
    }
  }

  if (pedidoCriado) {
    return (
      <div className="mx-auto max-w-xl py-4">
        <section className="rounded-3xl border border-surface-border bg-surface-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-alface-100 text-alface-600">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>

          <span className="inline-block rounded-full bg-cheddar-100 px-3 py-1 text-xs font-bold text-ink-900">
            Aguardando atendimento do balcão
          </span>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
            Pedido #{pedidoCriado.id} enviado!
          </h1>

          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-500">
            Recebemos o seu pedido! Guarde o número <strong>#{pedidoCriado.id}</strong> para
            acompanhar o preparo em tempo real ou cancelar antes da confirmação.
          </p>

          <div className="mx-auto mt-6 max-w-sm space-y-2 rounded-2xl border border-surface-border bg-surface-bg p-4 text-sm">
            <div className="flex justify-between text-ink-500">
              <span>Recebimento</span>
              <strong className="text-ink-900">
                {pedidoCriado.formaConsumo}
                {pedidoCriado.mesaNumero ? ` (Mesa ${pedidoCriado.mesaNumero})` : ''}
              </strong>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>Pagamento</span>
              <strong className="text-ink-900">{pedidoCriado.pagamento.formaPagamento}</strong>
            </div>
            <div className="flex justify-between border-t border-surface-border pt-2 text-base font-extrabold text-ink-900">
              <span>Total do pedido</span>
              <span>R$ {Number(pedidoCriado.total).toFixed(2)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/pedido/${pedidoCriado.id}/acompanhar?tel=${encodeURIComponent(telefoneConfirmado)}`,
                )
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700"
            >
              Acompanhar pedido em tempo real
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-surface-card px-5 py-3 text-sm font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
            >
              Voltar ao cardápio
            </Link>
          </div>
        </section>
      </div>
    )
  }

  if (itens.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <EmptyState
          icone={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
          titulo="Nenhum item para finalizar"
          descricao="Adicione produtos ao carrinho antes de avançar para a finalização do pedido."
          acao={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700"
            >
              <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
              Ver cardápio
            </Link>
          }
        />
      </div>
    )
  }

  const opcoesConsumo: Array<{
    valor: FormaConsumo
    rotulo: string
    descricao: string
    icone: ReactNode
  }> = [
    {
      valor: 'ENTREGA',
      rotulo: 'Entrega',
      descricao: `Receba em casa (+ R$ ${valorTaxaConfigurada.toFixed(2)})`,
      icone: <Truck className="h-5 w-5" aria-hidden="true" />,
    },
    {
      valor: 'RETIRADA',
      rotulo: 'Retirada',
      descricao: 'Busque no balcão sem taxa',
      icone: <ShoppingBag className="h-5 w-5" aria-hidden="true" />,
    },
    {
      valor: 'LOCAL',
      rotulo: 'No local',
      descricao: 'Servido direto na sua mesa',
      icone: <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
            Finalizar Pedido
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Escolha como deseja receber seu pedido e informe os dados de entrega ou mesa.
          </p>
        </div>

        <Link
          to="/carrinho"
          className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-surface-card px-3.5 py-2 text-xs font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Voltar ao carrinho
        </Link>
      </div>

      {lojaFechada && (
        <div className="flex items-start gap-3 rounded-2xl border border-brand-600/30 bg-brand-50 p-4 text-sm font-semibold text-brand-700">
          <Store className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <strong className="block">A loja está fechada no momento</strong>
            <span>
              Não estamos recebendo novos pedidos online agora. Seus itens continuam salvos no
              carrinho para quando reabrirmos!
            </span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {/* Etapa 1: Forma de Consumo */}
          <section className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-2xs sm:p-6">
            <h2 className="mb-4 flex items-center gap-2.5 text-base font-extrabold text-ink-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-950 text-xs font-extrabold text-cheddar-400">
                1
              </span>
              Forma de consumo
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              {opcoesConsumo.map((opcao) => {
                const ativa = formaConsumo === opcao.valor
                return (
                  <button
                    key={opcao.valor}
                    type="button"
                    onClick={() => selecionarConsumo(opcao.valor)}
                    className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition ${
                      ativa
                        ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-600/20'
                        : 'border-surface-border bg-white hover:border-brand-600/40'
                    }`}
                  >
                    <span className={ativa ? 'text-brand-600' : 'text-ink-500'}>{opcao.icone}</span>
                    <span className="text-sm font-extrabold text-ink-900">{opcao.rotulo}</span>
                    <span className="text-xs text-ink-500">{opcao.descricao}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Etapa 2: Identificação e Local */}
          <section className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-2xs sm:p-6">
            <h2 className="mb-4 flex items-center gap-2.5 text-base font-extrabold text-ink-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-950 text-xs font-extrabold text-cheddar-400">
                2
              </span>
              Identificação e local
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="nome-cliente"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                >
                  Seu nome *
                </label>
                <input
                  id="nome-cliente"
                  type="text"
                  required
                  maxLength={120}
                  placeholder="Como devemos chamar você?"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="telefone-cliente"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                >
                  Telefone / WhatsApp *
                </label>
                <input
                  id="telefone-cliente"
                  type="tel"
                  required
                  placeholder="(83) 99999-0000"
                  value={telefone}
                  onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
                  className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                />
              </div>
            </div>

            {formaConsumo === 'LOCAL' && (
              <div className="mt-4 max-w-xs">
                <label
                  htmlFor="mesa-numero"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                >
                  Número da mesa *
                </label>
                <input
                  id="mesa-numero"
                  type="number"
                  min={1}
                  required
                  placeholder="Ex: 5"
                  value={mesaNumero}
                  onChange={(e) => setMesaNumero(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                />
              </div>
            )}

            {formaConsumo === 'ENTREGA' && (
              <div className="mt-4 space-y-4 border-t border-surface-border pt-4">
                <div>
                  <label
                    htmlFor="endereco-rua"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                  >
                    Rua / Logradouro *
                  </label>
                  <input
                    id="endereco-rua"
                    type="text"
                    required
                    maxLength={120}
                    placeholder="Ex: Av. Comandante Vital Rolim"
                    value={rua}
                    onChange={(e) => setRua(e.target.value)}
                    className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                  <div>
                    <label
                      htmlFor="endereco-numero"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                    >
                      Número *
                    </label>
                    <input
                      id="endereco-numero"
                      type="text"
                      required
                      maxLength={10}
                      placeholder="Ex: 120"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value)}
                      className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="endereco-bairro"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                    >
                      Bairro *
                    </label>
                    <input
                      id="endereco-bairro"
                      type="text"
                      required
                      maxLength={80}
                      placeholder="Ex: Centro"
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="endereco-complemento"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                    >
                      Complemento (opcional)
                    </label>
                    <input
                      id="endereco-complemento"
                      type="text"
                      maxLength={120}
                      placeholder="Apto, bloco, casa..."
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                      className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="endereco-referencia"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                    >
                      Ponto de referência (opcional)
                    </label>
                    <input
                      id="endereco-referencia"
                      type="text"
                      maxLength={150}
                      placeholder="Próximo a..."
                      value={pontoReferencia}
                      onChange={(e) => setPontoReferencia(e.target.value)}
                      className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Etapa 3: Forma de Pagamento */}
          <section className="rounded-2xl border border-surface-border bg-surface-card p-5 shadow-2xs sm:p-6">
            <h2 className="mb-4 flex items-center gap-2.5 text-base font-extrabold text-ink-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-950 text-xs font-extrabold text-cheddar-400">
                3
              </span>
              Forma de pagamento
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              {OPCOES_PAGAMENTO.map((opcao) => {
                const ativa = formaPagamento === opcao.valor
                return (
                  <button
                    key={opcao.valor}
                    type="button"
                    onClick={() => selecionarPagamento(opcao.valor)}
                    className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition ${
                      ativa
                        ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-600/20'
                        : 'border-surface-border bg-white hover:border-brand-600/40'
                    }`}
                  >
                    <span className={ativa ? 'text-brand-600' : 'text-ink-500'}>{opcao.icone}</span>
                    <span className="text-sm font-extrabold text-ink-900">{opcao.rotulo}</span>
                    <span className="text-xs text-ink-500">{opcao.descricao}</span>
                  </button>
                )
              })}
            </div>

            {formaConsumo === 'ENTREGA' && formaPagamento === 'DINHEIRO' && (
              <div className="mt-4 rounded-xl border border-surface-border bg-surface-bg p-4">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink-900">
                  <input
                    type="checkbox"
                    checked={precisaTroco}
                    onChange={(e) => setPrecisaTroco(e.target.checked)}
                    className="h-4 w-4 accent-brand-600"
                  />
                  Preciso de troco para o entregador
                </label>

                {precisaTroco && (
                  <div className="mt-3 max-w-xs">
                    <label
                      htmlFor="troco-para"
                      className="mb-1 block text-xs font-semibold text-ink-500"
                    >
                      Troco para quanto? (Mínimo R$ {totalEstimado.toFixed(2)}) *
                    </label>
                    <input
                      id="troco-para"
                      type="number"
                      step="0.01"
                      min={totalEstimado}
                      required
                      placeholder={`Ex: ${Math.ceil(totalEstimado / 10) * 10}.00`}
                      value={trocoPara}
                      onChange={(e) => setTrocoPara(e.target.value)}
                      className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2 text-sm text-ink-900 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Coluna lateral: Resumo Final */}
        <aside className="rounded-2xl border border-surface-border bg-surface-card p-6 shadow-xs lg:sticky lg:top-22">
          <h2 className="text-lg font-extrabold tracking-tight text-ink-900">Resumo do Pedido</h2>

          <ul className="mt-4 divide-y divide-surface-border/70 border-b border-surface-border pb-3 text-sm">
            {itens.map((item) => (
              <li key={item.produto.id} className="py-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-ink-700">
                    <strong className="text-ink-900">{item.quantidade}x</strong> {item.produto.nome}
                  </span>
                  <strong className="shrink-0 text-ink-900">
                    R$ {(Number(item.produto.preco) * item.quantidade).toFixed(2)}
                  </strong>
                </div>
                {item.observacao && (
                  <p className="mt-0.5 text-xs italic text-ink-500">Obs: {item.observacao}</p>
                )}
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-ink-500">
              <span>Subtotal</span>
              <span className="font-semibold text-ink-900">R$ {subtotal.toFixed(2)}</span>
            </div>

            {desconto > 0 && (
              <div className="flex justify-between font-semibold text-alface-700">
                <span>Desconto ({cupomCodigo})</span>
                <span>− R$ {desconto.toFixed(2)}</span>
              </div>
            )}

            {taxaEntrega > 0 && (
              <div className="flex justify-between text-ink-500">
                <span>Taxa de entrega</span>
                <span className="font-semibold text-ink-900">+ R$ {taxaEntrega.toFixed(2)}</span>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-surface-border pt-3 text-lg font-extrabold text-ink-900">
              <span>Total estimado</span>
              <span>R$ {totalEstimado.toFixed(2)}</span>
            </div>
          </div>

          {erro && (
            <div className="mt-4">
              <AlertMessage tipo="erro" mensagem={erro} />
            </div>
          )}

          <button
            type="submit"
            disabled={enviando || lojaFechada}
            className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {lojaFechada
              ? 'Loja fechada no momento'
              : enviando
                ? 'Enviando pedido...'
                : 'Confirmar e enviar pedido'}
          </button>
        </aside>
      </form>
    </div>
  )
}
