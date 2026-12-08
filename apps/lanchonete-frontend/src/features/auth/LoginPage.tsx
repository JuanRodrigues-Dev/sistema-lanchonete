import { type FormEvent, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Flame, Lock, LogIn, User } from 'lucide-react'
import logoExplosao from '../../assets/logo-explosao-de-sabor.jpg'
import { extrairMensagemErro } from '../../api/http'
import { rotaPadraoPorPapel } from './authService'
import { useAuth } from './useAuth'

const CONTAS_DEMO = [
  { rotulo: 'Admin', login: 'admin.demo' },
  { rotulo: 'Balcão', login: 'balcao.demo' },
  { rotulo: 'Cozinha', login: 'cozinha.demo' },
  { rotulo: 'Atendente', login: 'atendente.demo' },
] as const

export default function LoginPage() {
  const { usuario, signIn } = useAuth()
  const navigate = useNavigate()

  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  if (usuario) {
    return <Navigate to={rotaPadraoPorPapel(usuario.papel)} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      const autenticado = await signIn({ login: login.trim(), senha })
      navigate(rotaPadraoPorPapel(autenticado.papel), { replace: true })
    } catch (err) {
      setErro(extrairMensagemErro(err, 'Usuário ou senha inválidos.'))
    } finally {
      setEnviando(false)
    }
  }

  function preencherDemo(loginDemo: string) {
    setLogin(loginDemo)
    setSenha('Lanche123!')
    setErro(null)
  }

  return (
    <div className="grid min-h-screen bg-surface-bg lg:grid-cols-2">
      {/* Painel institucional da marca */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-950 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-brand-600/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-cheddar-500/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3">
          <img
            src={logoExplosao}
            alt="Logo Explosão de Sabor"
            className="h-12 w-12 rounded-full border-2 border-cheddar-500 bg-white object-cover"
          />
          <div>
            <span className="block text-lg font-extrabold tracking-tight">Explosão de Sabor</span>
            <span className="text-xs font-medium text-cheddar-400">
              Sistema de Gestão e Pedidos
            </span>
          </div>
        </div>

        <div className="relative max-w-md space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600/20 px-3 py-1 text-xs font-bold text-cheddar-400 ring-1 ring-cheddar-500/30">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Painel Interno da Equipe
          </span>
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Operação em tempo real do balcão à chapa.
          </h2>
          <p className="text-sm leading-relaxed text-ink-400">
            Acesse com seu perfil de Atendente, Balcão, Cozinha ou Administrador para acompanhar
            pedidos, gerenciar a fila KDS e controlar o cardápio.
          </p>
        </div>

        <p className="relative text-xs text-ink-400">
          Clientes fazem pedidos diretamente pelo cardápio digital, sem necessidade de login.
        </p>
      </aside>

      {/* Formulário de login */}
      <main className="flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:text-left">
            <img
              src={logoExplosao}
              alt="Explosão de Sabor"
              className="mx-auto mb-4 h-20 w-20 rounded-2xl border-2 border-brand-600 bg-white object-cover shadow-sm lg:hidden"
            />
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">
              Entrar no sistema
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Informe suas credenciais de acesso da equipe Explosão de Sabor.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-surface-border bg-surface-card p-7 shadow-sm"
          >
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="login"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                >
                  Usuário
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login"
                    type="text"
                    required
                    autoFocus
                    autoComplete="username"
                    placeholder="Ex: admin.demo"
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    className="w-full rounded-lg border border-surface-border bg-white py-2.5 pr-3.5 pl-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="senha"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500"
                >
                  Senha
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden="true"
                  />
                  <input
                    id="senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    className="w-full rounded-lg border border-surface-border bg-white py-2.5 pr-10 pl-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha((atual) => !atual)}
                    aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-ink-400 hover:bg-surface-bg hover:text-ink-700"
                  >
                    {mostrarSenha ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {erro && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-brand-600/25 bg-brand-50 px-3.5 py-2.5 text-sm font-medium text-brand-700"
              >
                {erro}
              </div>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {enviando ? 'Entrando...' : 'Entrar no painel'}
            </button>

            {import.meta.env.DEV && (
              <div className="mt-6 border-t border-surface-border pt-4">
                <span className="mb-2 block text-xs font-semibold text-ink-500">
                  Acesso rápido de desenvolvimento (1 clique):
                </span>
                <div className="flex flex-wrap gap-2">
                  {CONTAS_DEMO.map((conta) => (
                    <button
                      key={conta.login}
                      type="button"
                      onClick={() => preencherDemo(conta.login)}
                      className="cursor-pointer rounded-md border border-surface-border bg-surface-bg px-2.5 py-1 text-xs font-semibold text-ink-700 transition hover:border-cheddar-500 hover:bg-cheddar-100"
                    >
                      {conta.rotulo}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-brand-600"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Voltar para o Cardápio Digital
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
