import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  MessageSquareText,
  Minus,
  Plus,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { BadgeStatus } from '../../shared/BadgeStatus'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import type { Produto } from '../../types/catalogo'
import { useCarrinho } from '../carrinho/useCarrinho'
import { buscarProdutoPorId } from './catalogoService'

function ProdutoDetalheConteudo({ produtoId }: { produtoId: string }) {
  const navigate = useNavigate()
  const { adicionar } = useCarrinho()
  const { notificar } = useToast()

  const [produto, setProduto] = useState<Produto | null>(null)
  const [quantidade, setQuantidade] = useState(1)
  const [observacao, setObservacao] = useState('')
  const [fotoComErro, setFotoComErro] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let ativo = true
    buscarProdutoPorId(produtoId)
      .then((dados) => {
        if (!ativo) return
        setProduto(dados)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Produto não encontrado.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [produtoId])

  function handleAdicionarAoCarrinho() {
    if (!produto || !produto.disponivel) return
    adicionar(produto, quantidade, observacao)
    notificar(`${quantidade}x ${produto.nome} adicionado ao carrinho!`)
    navigate('/carrinho')
  }

  if (erro) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <AlertMessage tipo="erro" mensagem={erro} />
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-surface-border bg-surface-card px-4 py-2 text-xs font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar ao cardápio
        </button>
      </div>
    )
  }

  if (carregando || !produto) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-surface-border bg-surface-card p-6 shadow-xs">
        <Skeleton className="mb-6 h-64 w-full rounded-xl" />
        <Skeleton className="mb-3 h-7 w-1/2" />
        <Skeleton className="mb-6 h-4 w-4/5" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    )
  }

  const exibirFoto = produto.fotoUrl && !fotoComErro
  const totalCalculado = Number(produto.preco) * quantidade

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-surface-border bg-surface-card px-3.5 py-2 text-xs font-bold text-ink-700 transition hover:border-brand-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar ao cardápio
      </button>

      <article className="rounded-3xl border border-surface-border bg-surface-card p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex h-64 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-cheddar-100 to-brasa-100 text-brasa-600 sm:h-72">
          {exibirFoto ? (
            <img
              src={produto.fotoUrl!}
              alt={produto.nome}
              onError={() => setFotoComErro(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <UtensilsCrossed className="h-16 w-16 opacity-65" aria-hidden="true" />
          )}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {produto.categoria && (
              <span className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-brand-600">
                {produto.categoria.nome}
              </span>
            )}
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
              {produto.nome}
            </h1>
          </div>
          <BadgeStatus status={produto.disponivel ? 'DISPONIVEL' : 'INDISPONIVEL'} />
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-500 sm:text-base">
          {produto.descricao || 'Preparado na hora com ingredientes selecionados da casa.'}
        </p>

        <div className="mt-6">
          <label
            htmlFor="observacao-produto"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-500"
          >
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
            Alguma observação para a cozinha? (opcional)
          </label>
          <input
            id="observacao-produto"
            type="text"
            maxLength={255}
            disabled={!produto.disponivel}
            placeholder="Ex: sem cebola, carne bem passada, molho à parte..."
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            className="w-full rounded-xl border border-surface-border bg-surface-bg px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-600/15 focus:outline-none disabled:opacity-55"
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-surface-border pt-6">
          <div>
            <span className="block text-xs font-medium text-ink-500">Preço unitário</span>
            <strong className="text-2xl font-extrabold text-ink-900">
              R$ {Number(produto.preco).toFixed(2)}
            </strong>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-surface-border bg-surface-bg p-1.5">
              <button
                type="button"
                disabled={!produto.disponivel || quantidade <= 1}
                onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
                aria-label="Diminuir quantidade"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-ink-900 shadow-2xs transition hover:bg-cheddar-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-7 text-center text-sm font-extrabold text-ink-900">
                {quantidade}
              </span>
              <button
                type="button"
                disabled={!produto.disponivel}
                onClick={() => setQuantidade((q) => q + 1)}
                aria-label="Aumentar quantidade"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-ink-900 shadow-2xs transition hover:bg-cheddar-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              disabled={!produto.disponivel}
              onClick={handleAdicionarAoCarrinho}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {produto.disponivel
                ? `Adicionar • R$ ${totalCalculado.toFixed(2)}`
                : 'Produto indisponível'}
            </button>
          </div>
        </div>
      </article>
    </div>
  )
}

export default function ProdutoDetalhePage() {
  const { id = '' } = useParams()
  return <ProdutoDetalheConteudo key={id} produtoId={id} />
}
