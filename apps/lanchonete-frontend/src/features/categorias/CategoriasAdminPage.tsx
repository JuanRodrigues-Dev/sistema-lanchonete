import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Edit2, Plus, Search, Tag, Trash2, X } from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Modal } from '../../shared/feedback/Modal'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import type { Categoria } from '../../types/catalogo'
import {
  atualizarCategoria,
  criarCategoria,
  listarCategoriasAdmin,
  removerCategoria,
} from './categoriaService'

const LIMITE_NOME = 60

function normalizarNome(nome: string): string {
  return nome.trim()
}

function validarNome(nome: string): string | null {
  const nomeNormalizado = normalizarNome(nome)
  if (!nomeNormalizado) return 'Informe o nome da categoria.'
  if (nomeNormalizado.length > LIMITE_NOME) {
    return `O nome deve ter no máximo ${LIMITE_NOME} caracteres.`
  }
  return null
}

function CarregandoCategorias() {
  return (
    <div className="space-y-3" aria-label="Carregando categorias">
      {[1, 2, 3].map((item) => (
        <Skeleton key={item} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  )
}

interface FormularioCategoriaProps {
  categoria: Categoria | null
  enviando: boolean
  erro: string | null
  onSubmit: (nome: string) => Promise<void>
  onCancelar: () => void
}

function FormularioCategoria({
  categoria,
  enviando,
  erro,
  onSubmit,
  onCancelar,
}: FormularioCategoriaProps) {
  const [nome, setNome] = useState(categoria?.nome ?? '')
  const [erroCampo, setErroCampo] = useState<string | null>(null)


  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const erroValidacao = validarNome(nome)
    if (erroValidacao) {
      setErroCampo(erroValidacao)
      return
    }
    setErroCampo(null)
    await onSubmit(normalizarNome(nome))
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      {(erroCampo || erro) && <AlertMessage mensagem={erroCampo ?? erro ?? ''} />}
      <div>
        <label htmlFor="nome-categoria" className="mb-1.5 block text-sm font-bold text-ink-800">
          Nome da categoria
        </label>
        <input
          id="nome-categoria"
          value={nome}
          onChange={(event) => setNome(event.target.value)}
          maxLength={LIMITE_NOME}
          autoFocus
          disabled={enviando}
          className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
          placeholder="Ex.: Hambúrgueres"
        />
        <div className="mt-1 flex justify-between text-xs text-ink-400">
          <span>Até {LIMITE_NOME} caracteres.</span>
          <span>{nome.length}/{LIMITE_NOME}</span>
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
          {enviando ? 'Salvando...' : categoria ? 'Salvar alterações' : 'Cadastrar categoria'}
        </button>
      </div>
    </form>
  )
}

interface ConfirmacaoExclusaoProps {
  categoria: Categoria
  removendo: boolean
  erro: string | null
  onConfirmar: () => Promise<void>
  onCancelar: () => void
}

function ConfirmacaoExclusao({
  categoria,
  removendo,
  erro,
  onConfirmar,
  onCancelar,
}: ConfirmacaoExclusaoProps) {
  return (
    <div className="space-y-4">
      {erro && <AlertMessage mensagem={erro} />}
      <p className="text-sm leading-6 text-ink-600">
        Tem certeza que deseja excluir a categoria <strong className="text-ink-900">{categoria.nome}</strong>?
        A exclusão será bloqueada se houver produtos vinculados.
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
          {removendo ? 'Excluindo...' : 'Excluir categoria'}
        </button>
      </div>
    </div>
  )
}

export default function CategoriasAdminPage() {
  const { notificar } = useToast()
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [modalFormulario, setModalFormulario] = useState(false)
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState<Categoria | null>(null)
  const [modalExclusao, setModalExclusao] = useState(false)
  const [categoriaParaExcluir, setCategoriaParaExcluir] = useState<Categoria | null>(null)
  const [erroOperacao, setErroOperacao] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [removendo, setRemovendo] = useState(false)

  async function carregarCategorias() {
    try {
      setCategorias(await listarCategoriasAdmin())
    } catch (error) {
      setErro(extrairMensagemErro(error, 'Não foi possível carregar as categorias.'))
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    let ativo = true

    listarCategoriasAdmin()
      .then((dados) => {
        if (ativo) {
          setCategorias(dados)
        }
      })
      .catch((error) => {
        if (ativo) {
          setErro(
            extrairMensagemErro(
              error,
              'Não foi possível carregar as categorias.',
            ),
          )
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false)
        }
      })

    return () => {
      ativo = false
    }
  }, [])

  const categoriasFiltradas = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase()
    if (!termo) return categorias
    return categorias.filter((categoria) => categoria.nome.toLocaleLowerCase().includes(termo))
  }, [busca, categorias])

  function abrirCadastro() {
    setCategoriaEmEdicao(null)
    setErroOperacao(null)
    setModalFormulario(true)
  }

  function abrirEdicao(categoria: Categoria) {
    setCategoriaEmEdicao(categoria)
    setErroOperacao(null)
    setModalFormulario(true)
  }

  function fecharFormulario(forcar = false) {
    if (enviando && !forcar) return
    setModalFormulario(false)
    setCategoriaEmEdicao(null)
    setErroOperacao(null)
  }

  async function salvarCategoria(nome: string) {
    setEnviando(true)
    setErroOperacao(null)
    try {
      if (categoriaEmEdicao) {
        const atualizada = await atualizarCategoria(categoriaEmEdicao.id, { nome })
        setCategorias((atual) => atual.map((item) => (item.id === atualizada.id ? atualizada : item)))
        notificar('Categoria atualizada com sucesso.')
      } else {
        const criada = await criarCategoria({ nome })
        setCategorias((atual) => [...atual, criada].sort((a, b) => a.nome.localeCompare(b.nome)))
        notificar('Categoria cadastrada com sucesso.')
      }
      fecharFormulario(true)
    } catch (error) {
      setErroOperacao(extrairMensagemErro(error, 'Não foi possível salvar a categoria.'))
    } finally {
      setEnviando(false)
    }
  }

  function abrirExclusao(categoria: Categoria) {
    setCategoriaParaExcluir(categoria)
    setErroOperacao(null)
    setModalExclusao(true)
  }

  function fecharExclusao(forcar = false) {
    if (removendo && !forcar) return
    setModalExclusao(false)
    setCategoriaParaExcluir(null)
    setErroOperacao(null)
  }

  async function excluirCategoria() {
    if (!categoriaParaExcluir) return
    setRemovendo(true)
    setErroOperacao(null)
    try {
      await removerCategoria(categoriaParaExcluir.id)
      setCategorias((atual) => atual.filter((item) => item.id !== categoriaParaExcluir.id))
      notificar('Categoria excluída com sucesso.')
      fecharExclusao(true)
    } catch (error) {
      setErroOperacao(
        extrairMensagemErro(
          error,
          'Não foi possível excluir a categoria. Verifique se existem produtos vinculados.',
        ),
      )
    } finally {
      setRemovendo(false)
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink-500">Organize o catálogo da loja</p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">Categorias</h2>
        </div>
        <button
          type="button"
          onClick={abrirCadastro}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova categoria
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <label htmlFor="busca-categorias" className="sr-only">Buscar categoria</label>
          <input
            id="busca-categorias"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar categoria"
            className="w-full rounded-xl border border-surface-border bg-surface-card py-2.5 pr-3.5 pl-9 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15"
          />
        </div>
        <span className="text-sm font-semibold text-ink-500">
          {categoriasFiltradas.length} {categoriasFiltradas.length === 1 ? 'categoria' : 'categorias'}
        </span>
      </div>

      {erro && (
        <div className="space-y-3">
          <AlertMessage mensagem={erro} />
          <button
            type="button"
            onClick={() => {
              setCarregando(true)
              setErro(null)
              void carregarCategorias()
            }}
            className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-brand-700"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!erro && carregando && <CarregandoCategorias />}

      {!erro && !carregando && categoriasFiltradas.length === 0 && (
        <EmptyState
          icone={<Tag className="h-6 w-6" aria-hidden="true" />}
          titulo={busca ? 'Nenhuma categoria encontrada' : 'Nenhuma categoria cadastrada'}
          descricao={busca ? 'Tente buscar por outro nome.' : 'Cadastre a primeira categoria do catálogo.'}
          acao={!busca ? (
            <button
              type="button"
              onClick={abrirCadastro}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Cadastrar categoria
            </button>
          ) : undefined}
        />
      )}

      {!erro && !carregando && categoriasFiltradas.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-surface-border bg-surface-card shadow-xs md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-surface-bg text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-extrabold">Categoria</th>
                  <th className="px-5 py-3 text-right font-extrabold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {categoriasFiltradas.map((categoria) => (
                  <tr key={categoria.id} className="transition hover:bg-surface-bg/60">
                    <td className="px-5 py-4 font-bold text-ink-900">{categoria.nome}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => abrirEdicao(categoria)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-ink-600 transition hover:bg-surface-bg hover:text-brand-700">
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Editar
                        </button>
                        <button type="button" onClick={() => abrirExclusao(categoria)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-50">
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
            {categoriasFiltradas.map((categoria) => (
              <article key={categoria.id} className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-extrabold text-ink-900">{categoria.nome}</h3>
                  <span className="text-xs font-semibold text-ink-400">#{categoria.id}</span>
                </div>
                <div className="mt-4 flex gap-2 border-t border-surface-border pt-3">
                  <button type="button" onClick={() => abrirEdicao(categoria)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-surface-border px-2.5 py-2 text-xs font-bold text-ink-700 transition hover:bg-surface-bg">
                    <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Editar
                  </button>
                  <button type="button" onClick={() => abrirExclusao(categoria)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-brand-600/20 px-2.5 py-2 text-xs font-bold text-brand-700 transition hover:bg-brand-50">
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
        titulo={categoriaEmEdicao ? 'Editar categoria' : 'Nova categoria'}
        onFechar={fecharFormulario}
      >
        {modalFormulario && (
          <FormularioCategoria
            key={categoriaEmEdicao?.id ?? 'nova'}
            categoria={categoriaEmEdicao}
            enviando={enviando}
            erro={erroOperacao}
            onSubmit={salvarCategoria}
            onCancelar={fecharFormulario}
          />
        )}
      </Modal>

      <Modal
        aberto={modalExclusao}
        titulo="Excluir categoria"
        onFechar={fecharExclusao}
        largura="sm"
      >
        {categoriaParaExcluir && (
          <ConfirmacaoExclusao
            categoria={categoriaParaExcluir}
            removendo={removendo}
            erro={erroOperacao}
            onConfirmar={excluirCategoria}
            onCancelar={fecharExclusao}
          />
        )}
      </Modal>
    </section>
  )
}
