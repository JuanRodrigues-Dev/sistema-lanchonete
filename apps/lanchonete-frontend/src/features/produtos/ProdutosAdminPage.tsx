import { type FormEvent, useEffect, useMemo, useState } from 'react'
import {
  Edit2,
  ImageOff,
  PackageOpen,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { listarCategoriasAdmin } from '../categorias/categoriaService'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Modal } from '../../shared/feedback/Modal'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import type { Categoria, Produto, ProdutoRequest } from '../../types/catalogo'
import {
  alterarDisponibilidadeProduto,
  atualizarProduto,
  criarProduto,
  listarProdutosAdmin,
  removerProduto,
} from './produtoService'

type FiltroDisponibilidade = 'TODOS' | 'DISPONIVEIS' | 'INDISPONIVEIS'

const LIMITE_NOME = 120
const LIMITE_DESCRICAO = 1000
const LIMITE_FOTO_URL = 255

function formatarPreco(preco: number): string {
  return preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function normalizarOpcional(valor: string): string | null {
  const normalizado = valor.trim()
  return normalizado || null
}

function validarFormulario(nome: string, preco: string, categoriaId: string): string | null {
  if (!nome.trim()) return 'Informe o nome do produto.'
  if (nome.trim().length > LIMITE_NOME) {
    return `O nome deve ter no máximo ${LIMITE_NOME} caracteres.`
  }
  const valor = Number.parseFloat(preco.replace(',', '.'))
  if (!Number.isFinite(valor) || valor <= 0) return 'Informe um preço maior que zero.'
  if (!categoriaId) return 'Selecione uma categoria.'
  return null
}

function CarregandoProdutos() {
  return (
    <div className="space-y-3" aria-label="Carregando produtos">
      {[1, 2, 3].map((item) => (
        <Skeleton key={item} className="h-24 w-full rounded-xl" />
      ))}
    </div>
  )
}

function ImagemProduto({ src, nome }: { src?: string | null; nome: string }) {
  const [srcComErro, setSrcComErro] = useState<string | null>(null)
  const indisponivel = Boolean(src && srcComErro === src)

  if (!src || indisponivel) {
    return (
      <div
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-surface-bg text-ink-400"
        role="img"
        aria-label={`Imagem indisponível para ${nome}`}
      >
        <ImageOff className="h-5 w-5" aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={`Foto de ${nome}`}
      className="h-16 w-16 shrink-0 rounded-xl border border-surface-border bg-surface-bg object-cover"
      onError={() => setSrcComErro(src)}
    />
  )
}

interface FormularioProdutoProps {
  produto: Produto | null
  categorias: Categoria[]
  enviando: boolean
  erro: string | null
  onSubmit: (payload: ProdutoRequest) => Promise<void>
  onCancelar: () => void
}

function FormularioProduto({
  produto,
  categorias,
  enviando,
  erro,
  onSubmit,
  onCancelar,
}: FormularioProdutoProps) {
  const [nome, setNome] = useState(produto?.nome ?? '')
  const [descricao, setDescricao] = useState(produto?.descricao ?? '')
  const [preco, setPreco] = useState(produto?.preco.toFixed(2) ?? '')
  const [categoriaId, setCategoriaId] = useState(String(produto?.categoriaId ?? ''))
  const [disponivel, setDisponivel] = useState(produto?.disponivel ?? true)
  const [fotoUrl, setFotoUrl] = useState(produto?.fotoUrl ?? '')
  const [erroCampo, setErroCampo] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const erroValidacao = validarFormulario(nome, preco, categoriaId)
    if (erroValidacao) {
      setErroCampo(erroValidacao)
      return
    }

    setErroCampo(null)
    await onSubmit({
      nome: nome.trim(),
      descricao: normalizarOpcional(descricao),
      fotoUrl: normalizarOpcional(fotoUrl),
      preco: Number.parseFloat(preco.replace(',', '.')),
      categoriaId: Number(categoriaId),
      disponivel,
    })
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      {(erroCampo || erro) && <AlertMessage mensagem={erroCampo ?? erro ?? ''} />}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="nome-produto" className="mb-1.5 block text-sm font-bold text-ink-800">
            Nome do produto
          </label>
          <input
            id="nome-produto"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            maxLength={LIMITE_NOME}
            autoFocus
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
            placeholder="Ex.: X-Burger"
          />
        </div>

        <div>
          <label htmlFor="preco-produto" className="mb-1.5 block text-sm font-bold text-ink-800">
            Preço
          </label>
          <input
            id="preco-produto"
            type="number"
            min="0.01"
            step="0.01"
            value={preco}
            onChange={(event) => setPreco(event.target.value)}
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
            placeholder="0,00"
          />
        </div>

        <div>
          <label htmlFor="categoria-produto" className="mb-1.5 block text-sm font-bold text-ink-800">
            Categoria
          </label>
          <select
            id="categoria-produto"
            value={categoriaId}
            onChange={(event) => setCategoriaId(event.target.value)}
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
          >
            <option value="">Selecione uma categoria</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="descricao-produto" className="mb-1.5 block text-sm font-bold text-ink-800">
            Descrição
          </label>
          <textarea
            id="descricao-produto"
            value={descricao}
            onChange={(event) => setDescricao(event.target.value)}
            maxLength={LIMITE_DESCRICAO}
            rows={3}
            disabled={enviando}
            className="w-full resize-y rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
            placeholder="Descreva os ingredientes ou diferenciais do produto"
          />
          <div className="mt-1 text-right text-xs text-ink-400">
            {descricao.length}/{LIMITE_DESCRICAO}
          </div>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="foto-produto" className="mb-1.5 block text-sm font-bold text-ink-800">
            URL da foto
          </label>
          <input
            id="foto-produto"
            type="text"
            inputMode="url"
            value={fotoUrl}
            onChange={(event) => setFotoUrl(event.target.value)}
            maxLength={LIMITE_FOTO_URL}
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
            placeholder="https://exemplo.com/foto.jpg"
          />
        </div>

        <div className="flex items-start gap-3 md:col-span-2">
          <input
            id="disponivel-produto"
            type="checkbox"
            checked={disponivel}
            onChange={(event) => setDisponivel(event.target.checked)}
            disabled={enviando}
            className="mt-1 h-4 w-4 rounded border-surface-border text-brand-600 focus:ring-brand-600"
          />
          <label htmlFor="disponivel-produto" className="text-sm text-ink-700">
            <span className="block font-bold text-ink-800">Produto disponível</span>
            <span className="block text-xs text-ink-500">Exibir este produto como disponível no cardápio.</span>
          </label>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-bg p-3 md:col-span-2">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">Pré-visualização</p>
          <div className="flex items-center gap-3">
            <ImagemProduto src={fotoUrl} nome={nome || 'produto'} />
            <div className="min-w-0">
              <p className="truncate font-bold text-ink-900">{nome || 'Nome do produto'}</p>
              <p className="text-sm text-ink-500">
                {Number.isFinite(Number.parseFloat(preco.replace(',', '.')))
                  ? formatarPreco(Number.parseFloat(preco.replace(',', '.')))
                  : 'Preço não informado'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-surface-border pt-4">
        <button
          type="button"
          onClick={onCancelar}
          disabled={enviando}
          className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border px-4 py-2.5 text-sm font-bold text-ink-700 transition hover:bg-surface-bg disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          Cancelar
        </button>
        <button
          type="submit"
          disabled={enviando}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-55"
        >
          {enviando ? 'Salvando...' : produto ? 'Salvar alterações' : 'Cadastrar produto'}
        </button>
      </div>
    </form>
  )
}

interface ConfirmacaoExclusaoProps {
  produto: Produto
  removendo: boolean
  erro: string | null
  onConfirmar: () => Promise<void>
  onCancelar: () => void
}

function ConfirmacaoExclusao({
  produto,
  removendo,
  erro,
  onConfirmar,
  onCancelar,
}: ConfirmacaoExclusaoProps) {
  return (
    <div className="space-y-4">
      {erro && <AlertMessage mensagem={erro} />}
      <p className="text-sm leading-6 text-ink-600">
        Tem certeza que deseja excluir o produto <strong className="text-ink-900">{produto.nome}</strong>?
        Se houver histórico de pedidos, ele será apenas marcado como indisponível.
      </p>
      <div className="flex flex-wrap justify-end gap-2 border-t border-surface-border pt-4">
        <button
          type="button"
          onClick={onCancelar}
          disabled={removendo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border px-4 py-2.5 text-sm font-bold text-ink-700 transition hover:bg-surface-bg disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => void onConfirmar()}
          disabled={removendo}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-55"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {removendo ? 'Excluindo...' : 'Excluir produto'}
        </button>
      </div>
    </div>
  )
}

export default function ProdutosAdminPage() {
  const { notificar } = useToast()
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [busca, setBusca] = useState('')
  const [filtroDisponibilidade, setFiltroDisponibilidade] =
    useState<FiltroDisponibilidade>('TODOS')
  const [categoriaFiltro, setCategoriaFiltro] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [erroCategorias, setErroCategorias] = useState<string | null>(null)
  const [recarregar, setRecarregar] = useState(0)
  const [erroOperacao, setErroOperacao] = useState<string | null>(null)
  const [modalFormulario, setModalFormulario] = useState(false)
  const [produtoEmEdicao, setProdutoEmEdicao] = useState<Produto | null>(null)
  const [modalExclusao, setModalExclusao] = useState(false)
  const [produtoParaExcluir, setProdutoParaExcluir] = useState<Produto | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [removendo, setRemovendo] = useState(false)
  const [produtoEmOperacao, setProdutoEmOperacao] = useState<number | null>(null)

  useEffect(() => {
    let ativo = true
    listarCategoriasAdmin()
      .then((dados) => {
        if (ativo) {
          setCategorias(dados)
          setErroCategorias(null)
        }
      })
      .catch((error) => {
        if (ativo) {
          setCategorias([])
          setErroCategorias(
            extrairMensagemErro(error, 'Não foi possível carregar as categorias.'),
          )
        }
      })
    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    let ativo = true

    listarProdutosAdmin(
      filtroDisponibilidade === 'DISPONIVEIS',
      categoriaFiltro ? Number(categoriaFiltro) : undefined,
    )
      .then((dados) => {
        if (!ativo) return
        setErro(null)
        setProdutos(
          filtroDisponibilidade === 'INDISPONIVEIS'
            ? dados.filter((produto) => !produto.disponivel)
            : dados,
        )
      })
      .catch((error) => {
        if (ativo) {
          setErro(extrairMensagemErro(error, 'Não foi possível carregar os produtos.'))
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [categoriaFiltro, filtroDisponibilidade, recarregar])

  const produtosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase()
    if (!termo) return produtos
    return produtos.filter((produto) =>
      [produto.nome, produto.descricao ?? '', produto.categoria?.nome ?? '']
        .join(' ')
        .toLocaleLowerCase()
        .includes(termo),
    )
  }, [busca, produtos])

  function abrirCadastro() {
    setProdutoEmEdicao(null)
    setErroOperacao(null)
    setModalFormulario(true)
  }

  function abrirEdicao(produto: Produto) {
    setProdutoEmEdicao(produto)
    setErroOperacao(null)
    setModalFormulario(true)
  }

  function fecharFormulario() {
    if (enviando) return
    setModalFormulario(false)
    setProdutoEmEdicao(null)
    setErroOperacao(null)
  }

  async function salvarProduto(payload: ProdutoRequest) {
    setEnviando(true)
    setErroOperacao(null)
    try {
      if (produtoEmEdicao) {
        const atualizado = await atualizarProduto(produtoEmEdicao.id, payload)
        setProdutos((atual) => atual.map((item) => (item.id === atualizado.id ? atualizado : item)))
        notificar('Produto atualizado com sucesso.')
      } else {
        const criado = await criarProduto(payload)
        setProdutos((atual) => [...atual, criado].sort((a, b) => a.nome.localeCompare(b.nome)))
        notificar('Produto cadastrado com sucesso.')
      }
      setModalFormulario(false)
      setProdutoEmEdicao(null)
    } catch (error) {
      setErroOperacao(extrairMensagemErro(error, 'Não foi possível salvar o produto.'))
    } finally {
      setEnviando(false)
    }
  }

  async function alternarDisponibilidade(produto: Produto) {
    setProdutoEmOperacao(produto.id)
    setErroOperacao(null)
    try {
      const atualizado = await alterarDisponibilidadeProduto(produto.id, {
        disponivel: !produto.disponivel,
      })
      setProdutos((atual) => atual.map((item) => (item.id === atualizado.id ? atualizado : item)))
      notificar(atualizado.disponivel ? 'Produto ativado.' : 'Produto pausado.')
    } catch (error) {
      setErroOperacao(extrairMensagemErro(error, 'Não foi possível alterar a disponibilidade.'))
    } finally {
      setProdutoEmOperacao(null)
    }
  }

  function abrirExclusao(produto: Produto) {
    setProdutoParaExcluir(produto)
    setErroOperacao(null)
    setModalExclusao(true)
  }

  function fecharExclusao() {
    if (removendo) return
    setModalExclusao(false)
    setProdutoParaExcluir(null)
    setErroOperacao(null)
  }

  async function excluirProduto() {
    if (!produtoParaExcluir) return
    setRemovendo(true)
    setErroOperacao(null)
    try {
      await removerProduto(produtoParaExcluir.id)
      setProdutos((atual) => atual.filter((item) => item.id !== produtoParaExcluir.id))
      notificar('Produto excluído com sucesso.')
      setModalExclusao(false)
      setProdutoParaExcluir(null)
    } catch (error) {
      setErroOperacao(
        extrairMensagemErro(error, 'Não foi possível excluir o produto.'),
      )
    } finally {
      setRemovendo(false)
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink-500">Gerencie o catálogo da loja</p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">Produtos</h2>
        </div>
        <button
          type="button"
          onClick={abrirCadastro}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo produto
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_190px_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <label htmlFor="busca-produtos" className="sr-only">Buscar produto</label>
          <input
            id="busca-produtos"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar por nome, descrição ou categoria"
            className="w-full rounded-xl border border-surface-border bg-surface-card py-2.5 pr-3.5 pl-9 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15"
          />
        </div>
        <div>
          <label htmlFor="filtro-disponibilidade" className="sr-only">Filtrar disponibilidade</label>
          <select
            id="filtro-disponibilidade"
            value={filtroDisponibilidade}
            onChange={(event) => {
              setCarregando(true)
              setErro(null)
              setFiltroDisponibilidade(event.target.value as FiltroDisponibilidade)
            }}
            className="w-full rounded-xl border border-surface-border bg-surface-card px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15"
          >
            <option value="TODOS">Todos os produtos</option>
            <option value="DISPONIVEIS">Disponíveis</option>
            <option value="INDISPONIVEIS">Indisponíveis</option>
          </select>
        </div>
        <div>
          <label htmlFor="filtro-categoria" className="sr-only">Filtrar categoria</label>
          <select
            id="filtro-categoria"
            value={categoriaFiltro}
            onChange={(event) => {
              setCarregando(true)
              setErro(null)
              setCategoriaFiltro(event.target.value)
            }}
            className="w-full rounded-xl border border-surface-border bg-surface-card px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15"
          >
            <option value="">Todas as categorias</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      {erroOperacao && !modalFormulario && !modalExclusao && (
        <AlertMessage mensagem={erroOperacao} />
      )}

      {erro && (
        <div className="space-y-3">
          <AlertMessage mensagem={erro} />
          <button
            type="button"
            onClick={() => {
              setCarregando(true)
              setErro(null)
              setRecarregar((atual) => atual + 1)
            }}
            className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-brand-700"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!erro && carregando && <CarregandoProdutos />}

      {!erro && !carregando && produtosFiltrados.length === 0 && (
        <EmptyState
          icone={<PackageOpen className="h-6 w-6" aria-hidden="true" />}
          titulo={busca || categoriaFiltro ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'}
          descricao={
            busca || categoriaFiltro
              ? 'Tente ajustar os filtros.'
              : 'Cadastre o primeiro produto do catálogo.'
          }
          acao={!busca && !categoriaFiltro ? (
            <button
              type="button"
              onClick={abrirCadastro}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Cadastrar produto
            </button>
          ) : undefined}
        />
      )}

      {!erro && !carregando && produtosFiltrados.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-surface-border bg-surface-card shadow-xs md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-surface-bg text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-extrabold">Produto</th>
                  <th className="px-5 py-3 font-extrabold">Categoria</th>
                  <th className="px-5 py-3 font-extrabold">Preço</th>
                  <th className="px-5 py-3 font-extrabold">Status</th>
                  <th className="px-5 py-3 text-right font-extrabold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {produtosFiltrados.map((produto) => (
                  <tr key={produto.id} className="transition hover:bg-surface-bg/60">
                    <td className="px-5 py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <ImagemProduto src={produto.fotoUrl} nome={produto.nome} />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink-900">{produto.nome}</p>
                          <p className="max-w-xs truncate text-xs text-ink-500">{produto.descricao || 'Sem descrição'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-ink-600">{produto.categoria?.nome ?? 'Sem categoria'}</td>
                    <td className="px-5 py-4 font-bold text-ink-900">{formatarPreco(produto.preco)}</td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => void alternarDisponibilidade(produto)}
                        disabled={produtoEmOperacao === produto.id}
                        className={`rounded-full px-2.5 py-1 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          produto.disponivel
                            ? 'bg-alface-100 text-alface-700 hover:bg-alface-200'
                            : 'bg-surface-bg text-ink-500 hover:bg-surface-border'
                        }`}
                      >
                        {produtoEmOperacao === produto.id
                          ? 'Atualizando...'
                          : produto.disponivel
                            ? 'Disponível'
                            : 'Indisponível'}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => abrirEdicao(produto)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-ink-600 transition hover:bg-surface-bg hover:text-brand-700">
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Editar
                        </button>
                        <button type="button" onClick={() => abrirExclusao(produto)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-50">
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 md:hidden">
            {produtosFiltrados.map((produto) => (
              <article key={produto.id} className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <ImagemProduto src={produto.fotoUrl} nome={produto.nome} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="truncate font-extrabold text-ink-900">{produto.nome}</h3>
                      <span className="shrink-0 text-xs font-semibold text-ink-400">#{produto.id}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-500">{produto.descricao || 'Sem descrição'}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="font-bold text-ink-900">{formatarPreco(produto.preco)}</span>
                  <span className="text-ink-500">{produto.categoria?.nome ?? 'Sem categoria'}</span>
                </div>
                <div className="mt-4 flex gap-2 border-t border-surface-border pt-3">
                  <button
                    type="button"
                    onClick={() => void alternarDisponibilidade(produto)}
                    disabled={produtoEmOperacao === produto.id}
                    className="flex-1 rounded-lg border border-surface-border px-2.5 py-2 text-xs font-bold text-ink-700 transition hover:bg-surface-bg disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {produto.disponivel ? 'Pausar' : 'Ativar'}
                  </button>
                  <button type="button" onClick={() => abrirEdicao(produto)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-surface-border px-2.5 py-2 text-xs font-bold text-ink-700 transition hover:bg-surface-bg">
                    <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Editar
                  </button>
                  <button type="button" onClick={() => abrirExclusao(produto)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-brand-600/20 px-2.5 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-50">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <Modal
        aberto={modalFormulario}
        titulo={produtoEmEdicao ? 'Editar produto' : 'Novo produto'}
        onFechar={fecharFormulario}
        largura="lg"
      >
        {modalFormulario && (
          <FormularioProduto
            key={produtoEmEdicao?.id ?? 'novo'}
            produto={produtoEmEdicao}
            categorias={categorias}
            enviando={enviando}
            erro={erroOperacao ?? erroCategorias}
            onSubmit={salvarProduto}
            onCancelar={fecharFormulario}
          />
        )}
      </Modal>

      <Modal
        aberto={modalExclusao}
        titulo="Excluir produto"
        onFechar={fecharExclusao}
        largura="sm"
      >
        {produtoParaExcluir && (
          <ConfirmacaoExclusao
            produto={produtoParaExcluir}
            removendo={removendo}
            erro={erroOperacao}
            onConfirmar={excluirProduto}
            onCancelar={fecharExclusao}
          />
        )}
      </Modal>
    </section>
  )
}
