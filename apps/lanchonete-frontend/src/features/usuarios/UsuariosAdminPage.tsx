import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Edit2, Plus, Search, UserRound, X } from 'lucide-react'
import { extrairMensagemErro } from '../../api/http'
import { useAuth } from '../auth/useAuth'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { EmptyState } from '../../shared/feedback/EmptyState'
import { Modal } from '../../shared/feedback/Modal'
import { Skeleton } from '../../shared/feedback/Skeleton'
import { useToast } from '../../shared/feedback/useToast'
import type { AtualizarUsuarioRequest, CriarUsuarioRequest, PapelUsuario, UsuarioAdmin } from '../../types/auth'
import { atualizarUsuario, criarUsuario, listarUsuariosAdmin } from './usuarioService'

const papeis: PapelUsuario[] = ['ATENDENTE', 'BALCAO', 'COZINHA', 'ADMIN']
const rotulos: Record<PapelUsuario, string> = { ATENDENTE: 'Atendente', BALCAO: 'Balcão', COZINHA: 'Cozinha', ADMIN: 'Administrador' }
const inputClass = 'w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:bg-surface-bg'

function FormularioUsuario({ usuario, enviando, erro, onSubmit, onCancelar }: { usuario: UsuarioAdmin | null; enviando: boolean; erro: string | null; onSubmit: (payload: CriarUsuarioRequest | AtualizarUsuarioRequest) => Promise<void>; onCancelar: () => void }) {
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [login, setLogin] = useState(usuario?.login ?? '')
  const [senha, setSenha] = useState('')
  const [papel, setPapel] = useState<PapelUsuario>(usuario?.papel ?? 'ATENDENTE')
  const [erroCampo, setErroCampo] = useState<string | null>(null)
  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!nome.trim() || nome.trim().length > 120) return setErroCampo('Informe um nome de até 120 caracteres.')
    if (!usuario && !/^[a-zA-Z0-9._-]{3,60}$/.test(login.trim())) return setErroCampo('O login deve ter de 3 a 60 caracteres válidos.')
    if (!usuario && senha.length < 6) return setErroCampo('A senha deve ter pelo menos 6 caracteres.')
    if (usuario && senha && senha.length < 6) return setErroCampo('A nova senha deve ter pelo menos 6 caracteres.')
    setErroCampo(null)
    await onSubmit(usuario ? { nome: nome.trim(), papel, ...(senha ? { senha } : {}) } : { nome: nome.trim(), login: login.trim(), senha, papel })
  }
  return <form onSubmit={(event) => void enviar(event)} className="space-y-4">
    {(erroCampo || erro) && <AlertMessage mensagem={erroCampo ?? erro ?? ''} />}
    <div><label htmlFor="nome-usuario" className="mb-1.5 block text-sm font-bold text-ink-800">Nome</label><input id="nome-usuario" className={inputClass} value={nome} maxLength={120} onChange={(e) => setNome(e.target.value)} disabled={enviando} /></div>
    <div><label htmlFor="login-usuario" className="mb-1.5 block text-sm font-bold text-ink-800">Login</label><input id="login-usuario" className={inputClass} value={login} maxLength={60} onChange={(e) => setLogin(e.target.value)} disabled={enviando || Boolean(usuario)} /></div>
    <div><label htmlFor="senha-usuario" className="mb-1.5 block text-sm font-bold text-ink-800">{usuario ? 'Nova senha (opcional)' : 'Senha inicial'}</label><input id="senha-usuario" type="password" className={inputClass} value={senha} maxLength={100} onChange={(e) => setSenha(e.target.value)} disabled={enviando} /></div>
    <div><label htmlFor="papel-usuario" className="mb-1.5 block text-sm font-bold text-ink-800">Papel</label><select id="papel-usuario" className={inputClass} value={papel} onChange={(e) => setPapel(e.target.value as PapelUsuario)} disabled={enviando}>{papeis.map((item) => <option key={item} value={item}>{rotulos[item]}</option>)}</select></div>
    <div className="flex justify-end gap-2 border-t border-surface-border pt-4"><button type="button" onClick={onCancelar} disabled={enviando} className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border px-4 py-2.5 text-sm font-bold text-ink-700"><X className="h-4 w-4" aria-hidden="true" />Cancelar</button><button type="submit" disabled={enviando} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{enviando ? 'Salvando...' : usuario ? 'Salvar alterações' : 'Cadastrar usuário'}</button></div>
  </form>
}

export default function UsuariosAdminPage() {
  const { usuario: usuarioAtual } = useAuth()
  const { notificar } = useToast()
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [modal, setModal] = useState(false)
  const [editando, setEditando] = useState<UsuarioAdmin | null>(null)
  const [erroOperacao, setErroOperacao] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [chaveRecarga, setChaveRecarga] = useState(0)
  useEffect(() => {
    let ativo = true
    listarUsuariosAdmin()
      .then((lista) => {
        if (!ativo) return
        setUsuarios(lista)
        setErro(null)
      })
      .catch((e) => {
        if (ativo) setErro(extrairMensagemErro(e, 'Não foi possível carregar os usuários.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [chaveRecarga])
  const filtrados = useMemo(() => { const termo = busca.trim().toLocaleLowerCase(); return termo ? usuarios.filter((u) => `${u.nome} ${u.login}`.toLocaleLowerCase().includes(termo)) : usuarios }, [busca, usuarios])
  function abrir(usuario: UsuarioAdmin | null) { setEditando(usuario); setErroOperacao(null); setModal(true) }
  async function salvar(payload: CriarUsuarioRequest | AtualizarUsuarioRequest) { setEnviando(true); setErroOperacao(null); try { const salvo = editando ? await atualizarUsuario(editando.id, payload) : await criarUsuario(payload as CriarUsuarioRequest); setUsuarios((atual) => editando ? atual.map((u) => u.id === salvo.id ? salvo : u) : [...atual, salvo].sort((a, b) => a.nome.localeCompare(b.nome))); notificar(editando ? 'Usuário atualizado com sucesso.' : 'Usuário cadastrado com sucesso.'); setModal(false) } catch (e) { setErroOperacao(extrairMensagemErro(e, 'Não foi possível salvar o usuário.')) } finally { setEnviando(false) } }
  async function alternar(usuario: UsuarioAdmin) { if (usuarioAtual?.id === usuario.id) return; try { const salvo = await atualizarUsuario(usuario.id, { ativo: !usuario.ativo }); setUsuarios((atual) => atual.map((u) => u.id === salvo.id ? salvo : u)); notificar(salvo.ativo ? 'Usuário ativado.' : 'Usuário desativado.') } catch (e) { notificar(extrairMensagemErro(e, 'Não foi possível alterar o status.'), 'erro') } }
  return <section className="mx-auto w-full max-w-6xl space-y-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-semibold text-ink-500">Gerencie os acessos da equipe</p><h2 className="mt-1 text-2xl font-extrabold text-ink-900">Usuários</h2></div><button type="button" onClick={() => abrir(null)} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white"><Plus className="h-4 w-4" aria-hidden="true" />Novo usuário</button></div>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="relative w-full sm:max-w-sm"><Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" /><label htmlFor="busca-usuarios" className="sr-only">Buscar usuário</label><input id="busca-usuarios" className={`${inputClass} pl-9`} placeholder="Buscar por nome ou login" value={busca} onChange={(e) => setBusca(e.target.value)} /></div><span className="text-sm font-semibold text-ink-500">{filtrados.length} usuário(s)</span></div>
    {erro && <div className="space-y-3"><AlertMessage mensagem={erro} /><button type="button" onClick={() => { setCarregando(true); setChaveRecarga((c) => c + 1) }} className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-bold text-white">Tentar novamente</button></div>}
    {!erro && carregando && <div className="space-y-3"><Skeleton className="h-16 w-full rounded-xl" /><Skeleton className="h-16 w-full rounded-xl" /></div>}
    {!erro && !carregando && filtrados.length === 0 && <EmptyState icone={<UserRound className="h-6 w-6" aria-hidden="true" />} titulo={busca ? 'Nenhum usuário encontrado' : 'Nenhum usuário cadastrado'} descricao={busca ? 'Tente outro termo.' : 'Cadastre o primeiro usuário da equipe.'} />}
    {!erro && !carregando && filtrados.length > 0 && <><div className="hidden overflow-hidden rounded-2xl border border-surface-border bg-surface-card md:block"><table className="w-full text-left text-sm"><thead className="border-b border-surface-border bg-surface-bg text-xs uppercase text-ink-500"><tr><th className="px-5 py-3">Usuário</th><th className="px-5 py-3">Papel</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Ações</th></tr></thead><tbody className="divide-y divide-surface-border">{filtrados.map((u) => <tr key={u.id}><td className="px-5 py-4"><strong>{u.nome}</strong><span className="ml-2 text-ink-400">@{u.login}</span></td><td className="px-5 py-4">{rotulos[u.papel]}</td><td className="px-5 py-4"><span className={u.ativo ? 'font-bold text-green-700' : 'font-bold text-ink-400'}>{u.ativo ? 'Ativo' : 'Inativo'}</span></td><td className="px-5 py-4"><div className="flex justify-end gap-2"><button type="button" onClick={() => abrir(u)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-ink-600"><Edit2 className="h-3.5 w-3.5" aria-hidden="true" />Editar</button><button type="button" onClick={() => void alternar(u)} disabled={usuarioAtual?.id === u.id} title={usuarioAtual?.id === u.id ? 'Você não pode desativar sua própria conta' : undefined} className="rounded-lg px-2.5 py-2 text-xs font-bold text-brand-700 disabled:cursor-not-allowed disabled:opacity-40">{u.ativo ? 'Desativar' : 'Ativar'}</button></div></td></tr>)}</tbody></table></div><div className="grid gap-3 md:hidden">{filtrados.map((u) => <article key={u.id} className="rounded-2xl border border-surface-border bg-surface-card p-4"><div className="flex justify-between gap-3"><div><h3 className="font-extrabold">{u.nome}</h3><p className="text-sm text-ink-500">@{u.login} · {rotulos[u.papel]}</p></div><span className={u.ativo ? 'text-xs font-bold text-green-700' : 'text-xs font-bold text-ink-400'}>{u.ativo ? 'Ativo' : 'Inativo'}</span></div><div className="mt-4 flex gap-2 border-t border-surface-border pt-3"><button type="button" onClick={() => abrir(u)} className="flex-1 rounded-lg border border-surface-border px-2.5 py-2 text-xs font-bold">Editar</button><button type="button" onClick={() => void alternar(u)} disabled={usuarioAtual?.id === u.id} className="flex-1 rounded-lg border border-brand-600/20 px-2.5 py-2 text-xs font-bold text-brand-700 disabled:opacity-40">{u.ativo ? 'Desativar' : 'Ativar'}</button></div></article>)}</div></>}
    <Modal aberto={modal} titulo={editando ? 'Editar usuário' : 'Novo usuário'} onFechar={() => { if (!enviando) setModal(false) }} largura="md">{modal && <FormularioUsuario key={editando?.id ?? 'novo'} usuario={editando} enviando={enviando} erro={erroOperacao} onSubmit={salvar} onCancelar={() => setModal(false)} />}</Modal>
  </section>
}
