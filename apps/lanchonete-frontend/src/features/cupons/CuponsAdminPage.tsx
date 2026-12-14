import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Edit2, Plus, Search, TicketPercent, X } from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Modal } from '../../shared/feedback/Modal'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import type { Cupom, CupomRequest, StatusCupom, TipoDesconto } from '../../types/catalogo'
import {
  alterarStatusCupom,
  atualizarCupom,
  criarCupom,
  listarCuponsAdmin,
} from './cupomService'

type FiltroStatus = 'TODOS' | StatusCupom

const LIMITE_CODIGO = 30

function formatarData(data: string): string {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

function formatarDesconto(cupom: Cupom): string {
  return cupom.tipoDesconto === 'PERCENTUAL'
    ? `${cupom.valorDesconto}%`
    : cupom.valorDesconto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function validarFormulario(
  codigo: string,
  tipoDesconto: TipoDesconto | '',
  valorDesconto: string,
  dataInicio: string,
  dataValidade: string,
  valorMinimoPedido: string,
): string | null {
  if (!codigo.trim()) return 'Informe o código do cupom.'
  if (codigo.trim().length > LIMITE_CODIGO) {
    return `O código deve ter no máximo ${LIMITE_CODIGO} caracteres.`
  }
  if (!tipoDesconto) return 'Selecione o tipo de desconto.'

  const desconto = Number.parseFloat(valorDesconto.replace(',', '.'))
  if (!Number.isFinite(desconto) || desconto <= 0) {
    return 'Informe um valor de desconto maior que zero.'
  }
  if (tipoDesconto === 'PERCENTUAL' && desconto > 100) {
    return 'O desconto percentual não pode ser superior a 100%.'
  }
  if (!dataInicio || !dataValidade) return 'Informe as datas de início e validade.'
  if (dataValidade < dataInicio) {
    return 'A data de validade não pode ser anterior à data de início.'
  }

  const minimo = valorMinimoPedido.trim()
    ? Number.parseFloat(valorMinimoPedido.replace(',', '.'))
    : 0
  if (!Number.isFinite(minimo) || minimo < 0) {
    return 'O valor mínimo do pedido não pode ser negativo.'
  }
  return null
}

function CarregandoCupons() {
  return (
    <div className="space-y-3" aria-label="Carregando cupons">
      {[1, 2, 3].map((item) => (
        <Skeleton key={item} className="h-20 w-full rounded-xl" />
      ))}
    </div>
  )
}

interface FormularioCupomProps {
  cupom: Cupom | null
  enviando: boolean
  erro: string | null
  onSubmit: (payload: CupomRequest) => Promise<void>
  onCancelar: () => void
}

function FormularioCupom({ cupom, enviando, erro, onSubmit, onCancelar }: FormularioCupomProps) {
  const [codigo, setCodigo] = useState(cupom?.codigo ?? '')
  const [tipoDesconto, setTipoDesconto] = useState<TipoDesconto | ''>(cupom?.tipoDesconto ?? '')
  const [valorDesconto, setValorDesconto] = useState(cupom?.valorDesconto.toFixed(2) ?? '')
  const [dataInicio, setDataInicio] = useState(cupom?.dataInicio ?? '')
  const [dataValidade, setDataValidade] = useState(cupom?.dataValidade ?? '')
  const [valorMinimoPedido, setValorMinimoPedido] = useState(
    cupom?.valorMinimoPedido.toFixed(2) ?? '',
  )
  const [erroCampo, setErroCampo] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const erroValidacao = validarFormulario(
      codigo,
      tipoDesconto,
      valorDesconto,
      dataInicio,
      dataValidade,
      valorMinimoPedido,
    )
    if (erroValidacao) {
      setErroCampo(erroValidacao)
      return
    }

    setErroCampo(null)
    await onSubmit({
      codigo: codigo.trim().toUpperCase(),
      tipoDesconto: tipoDesconto as TipoDesconto,
      valorDesconto: Number.parseFloat(valorDesconto.replace(',', '.')),
      dataInicio,
      dataValidade,
      valorMinimoPedido: valorMinimoPedido.trim()
        ? Number.parseFloat(valorMinimoPedido.replace(',', '.'))
        : null,
    })
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      {(erroCampo || erro) && <AlertMessage mensagem={erroCampo ?? erro ?? ''} />}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="codigo-cupom" className="mb-1.5 block text-sm font-bold text-ink-800">
            Código do cupom
          </label>
          <input
            id="codigo-cupom"
            value={codigo}
            onChange={(event) => setCodigo(event.target.value)}
            maxLength={LIMITE_CODIGO}
            autoFocus
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm uppercase text-ink-900 outline-none transition placeholder:normal-case placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
            placeholder="Ex.: DEMO10"
          />
        </div>
        <div>
          <label htmlFor="tipo-desconto-cupom" className="mb-1.5 block text-sm font-bold text-ink-800">
            Tipo de desconto
          </label>
          <select
            id="tipo-desconto-cupom"
            value={tipoDesconto}
            onChange={(event) => setTipoDesconto(event.target.value as TipoDesconto | '')}
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
          >
            <option value="">Selecione o tipo</option>
            <option value="PERCENTUAL">Percentual</option>
            <option value="FIXO">Valor fixo</option>
          </select>
        </div>
        <div>
          <label htmlFor="valor-desconto-cupom" className="mb-1.5 block text-sm font-bold text-ink-800">
            Valor do desconto
          </label>
          <input
            id="valor-desconto-cupom"
            type="number"
            min="0.01"
            step="0.01"
            value={valorDesconto}
            onChange={(event) => setValorDesconto(event.target.value)}
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
            placeholder="0,00"
          />
        </div>
        <div>
          <label htmlFor="valor-minimo-cupom" className="mb-1.5 block text-sm font-bold text-ink-800">
            Valor mínimo do pedido
          </label>
          <input
            id="valor-minimo-cupom"
            type="number"
            min="0"
            step="0.01"
            value={valorMinimoPedido}
            onChange={(event) => setValorMinimoPedido(event.target.value)}
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
            placeholder="0,00"
          />
        </div>
        <div>
          <label htmlFor="data-inicio-cupom" className="mb-1.5 block text-sm font-bold text-ink-800">
            Data de início
          </label>
          <input
            id="data-inicio-cupom"
            type="date"
            value={dataInicio}
            onChange={(event) => setDataInicio(event.target.value)}
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
          />
        </div>
        <div>
          <label htmlFor="data-validade-cupom" className="mb-1.5 block text-sm font-bold text-ink-800">
            Data de validade
          </label>
          <input
            id="data-validade-cupom"
            type="date"
            value={dataValidade}
            onChange={(event) => setDataValidade(event.target.value)}
            disabled={enviando}
            className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-surface-bg"
          />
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
          {enviando ? 'Salvando...' : cupom ? 'Salvar alterações' : 'Cadastrar cupom'}
        </button>
      </div>
    </form>
  )
}

export default function CuponsAdminPage() {
  const { notificar } = useToast()
  const [cupons, setCupons] = useState<Cupom[]>([])
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('TODOS')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [erroOperacao, setErroOperacao] = useState<string | null>(null)
  const [modalFormulario, setModalFormulario] = useState(false)
  const [cupomEmEdicao, setCupomEmEdicao] = useState<Cupom | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [cupomEmOperacao, setCupomEmOperacao] = useState<number | null>(null)
  const [recarregar, setRecarregar] = useState(0)

  useEffect(() => {
    let ativo = true
    listarCuponsAdmin()
      .then((dados) => {
        if (ativo) {
          setCupons(dados)
          setErro(null)
        }
      })
      .catch((error) => {
        if (ativo) setErro(extrairMensagemErro(error, 'Não foi possível carregar os cupons.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [recarregar])

  const cuponsFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase()
    return cupons.filter((cupom) => {
      const correspondeBusca = !termo || cupom.codigo.toLocaleLowerCase().includes(termo)
      const correspondeStatus = filtroStatus === 'TODOS' || cupom.status === filtroStatus
      return correspondeBusca && correspondeStatus
    })
  }, [busca, cupons, filtroStatus])

  function abrirCadastro() {
    setCupomEmEdicao(null)
    setErroOperacao(null)
    setModalFormulario(true)
  }

  function abrirEdicao(cupom: Cupom) {
    setCupomEmEdicao(cupom)
    setErroOperacao(null)
    setModalFormulario(true)
  }

  function fecharFormulario() {
    if (enviando) return
    setModalFormulario(false)
    setCupomEmEdicao(null)
    setErroOperacao(null)
  }

  async function salvarCupom(payload: CupomRequest) {
    setEnviando(true)
    setErroOperacao(null)
    try {
      if (cupomEmEdicao) {
        const atualizado = await atualizarCupom(cupomEmEdicao.id, payload)
        setCupons((atual) => atual.map((item) => (item.id === atualizado.id ? atualizado : item)))
        notificar('Cupom atualizado com sucesso.')
      } else {
        const criado = await criarCupom(payload)
        setCupons((atual) => [criado, ...atual])
        notificar('Cupom cadastrado com sucesso.')
      }
      setModalFormulario(false)
      setCupomEmEdicao(null)
    } catch (error) {
      setErroOperacao(extrairMensagemErro(error, 'Não foi possível salvar o cupom.'))
    } finally {
      setEnviando(false)
    }
  }

  async function alternarStatus(cupom: Cupom) {
    setCupomEmOperacao(cupom.id)
    setErroOperacao(null)
    const novoStatus: StatusCupom = cupom.status === 'ATIVO' ? 'INATIVO' : 'ATIVO'
    try {
      const atualizado = await alterarStatusCupom(cupom.id, { status: novoStatus })
      setCupons((atual) => atual.map((item) => (item.id === atualizado.id ? atualizado : item)))
      notificar(atualizado.status === 'ATIVO' ? 'Cupom ativado.' : 'Cupom inativado.')
    } catch (error) {
      setErroOperacao(extrairMensagemErro(error, 'Não foi possível alterar o status do cupom.'))
    } finally {
      setCupomEmOperacao(null)
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink-500">Crie ofertas para seus clientes</p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">Cupons</h2>
        </div>
        <button
          type="button"
          onClick={abrirCadastro}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo cupom
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <label htmlFor="busca-cupons" className="sr-only">Buscar cupom</label>
          <input
            id="busca-cupons"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar código do cupom"
            className="w-full rounded-xl border border-surface-border bg-surface-card py-2.5 pr-3.5 pl-9 text-sm text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15"
          />
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="filtro-status-cupons" className="sr-only">Filtrar status</label>
          <select
            id="filtro-status-cupons"
            value={filtroStatus}
            onChange={(event) => setFiltroStatus(event.target.value as FiltroStatus)}
            className="rounded-xl border border-surface-border bg-surface-card px-3.5 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15"
          >
            <option value="TODOS">Todos</option>
            <option value="ATIVO">Ativos</option>
            <option value="INATIVO">Inativos</option>
          </select>
          <span className="whitespace-nowrap text-sm font-semibold text-ink-500">
            {cuponsFiltrados.length} {cuponsFiltrados.length === 1 ? 'cupom' : 'cupons'}
          </span>
        </div>
      </div>

      {erroOperacao && !modalFormulario && <AlertMessage mensagem={erroOperacao} />}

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

      {!erro && carregando && <CarregandoCupons />}

      {!erro && !carregando && cuponsFiltrados.length === 0 && (
        <EmptyState
          icone={<TicketPercent className="h-6 w-6" aria-hidden="true" />}
          titulo={busca || filtroStatus !== 'TODOS' ? 'Nenhum cupom encontrado' : 'Nenhum cupom cadastrado'}
          descricao={
            busca || filtroStatus !== 'TODOS'
              ? 'Tente ajustar os filtros.'
              : 'Cadastre o primeiro cupom promocional.'
          }
          acao={!busca && filtroStatus === 'TODOS' ? (
            <button
              type="button"
              onClick={abrirCadastro}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Cadastrar cupom
            </button>
          ) : undefined}
        />
      )}

      {!erro && !carregando && cuponsFiltrados.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-surface-border bg-surface-card shadow-xs md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-surface-bg text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-extrabold">Código</th>
                  <th className="px-5 py-3 font-extrabold">Desconto</th>
                  <th className="px-5 py-3 font-extrabold">Validade</th>
                  <th className="px-5 py-3 font-extrabold">Mínimo</th>
                  <th className="px-5 py-3 font-extrabold">Status</th>
                  <th className="px-5 py-3 text-right font-extrabold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {cuponsFiltrados.map((cupom) => (
                  <tr key={cupom.id} className="transition hover:bg-surface-bg/60">
                    <td className="px-5 py-4 font-extrabold tracking-wide text-ink-900">{cupom.codigo}</td>
                    <td className="px-5 py-4 font-bold text-ink-900">{formatarDesconto(cupom)}</td>
                    <td className="px-5 py-4 text-ink-600">
                      {formatarData(cupom.dataInicio)} até {formatarData(cupom.dataValidade)}
                    </td>
                    <td className="px-5 py-4 text-ink-600">
                      {cupom.valorMinimoPedido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => void alternarStatus(cupom)}
                        disabled={cupomEmOperacao === cupom.id}
                        className={`rounded-full px-2.5 py-1 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          cupom.status === 'ATIVO'
                            ? 'bg-alface-100 text-alface-700 hover:bg-alface-200'
                            : 'bg-surface-bg text-ink-500 hover:bg-surface-border'
                        }`}
                      >
                        {cupomEmOperacao === cupom.id ? 'Atualizando...' : cupom.status === 'ATIVO' ? 'Ativo' : 'Inativo'}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end">
                        <button type="button" onClick={() => abrirEdicao(cupom)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-ink-600 transition hover:bg-surface-bg hover:text-brand-700">
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Editar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 md:hidden">
            {cuponsFiltrados.map((cupom) => (
              <article key={cupom.id} className="rounded-2xl border border-surface-border bg-surface-card p-4 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold tracking-wide text-ink-900">{cupom.codigo}</h3>
                    <p className="mt-1 text-sm font-bold text-ink-700">{formatarDesconto(cupom)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void alternarStatus(cupom)}
                    disabled={cupomEmOperacao === cupom.id}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      cupom.status === 'ATIVO'
                        ? 'bg-alface-100 text-alface-700 hover:bg-alface-200'
                        : 'bg-surface-bg text-ink-500 hover:bg-surface-border'
                    }`}
                  >
                    {cupomEmOperacao === cupom.id ? 'Atualizando...' : cupom.status === 'ATIVO' ? 'Ativo' : 'Inativo'}
                  </button>
                </div>
                <div className="mt-3 space-y-1 text-xs text-ink-500">
                  <p>Validade: {formatarData(cupom.dataInicio)} até {formatarData(cupom.dataValidade)}</p>
                  <p>Mínimo do pedido: {cupom.valorMinimoPedido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
                </div>
                <div className="mt-4 border-t border-surface-border pt-3">
                  <button type="button" onClick={() => abrirEdicao(cupom)} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-surface-border px-2.5 py-2 text-xs font-bold text-ink-700 transition hover:bg-surface-bg">
                    <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Editar cupom
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <Modal
        aberto={modalFormulario}
        titulo={cupomEmEdicao ? 'Editar cupom' : 'Novo cupom'}
        onFechar={fecharFormulario}
        largura="lg"
      >
        {modalFormulario && (
          <FormularioCupom
            key={cupomEmEdicao?.id ?? 'novo'}
            cupom={cupomEmEdicao}
            enviando={enviando}
            erro={erroOperacao}
            onSubmit={salvarCupom}
            onCancelar={fecharFormulario}
          />
        )}
      </Modal>
    </section>
  )
}
