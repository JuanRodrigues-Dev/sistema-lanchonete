import { Flame, ShoppingBag, UtensilsCrossed } from 'lucide-react'
import logoExplosao from './assets/logo-explosao-de-sabor.jpg'

export default function App() {
  return (
    <div className="min-h-screen bg-surface-bg text-ink-900 flex flex-col">
      <header className="bg-brand-600 text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src={logoExplosao}
              alt="Logo Explosão de Sabor"
              className="h-11 w-11 rounded-full border-2 border-cheddar-500 bg-white object-cover"
            />
            <div>
              <span className="block text-lg font-extrabold tracking-tight leading-none">
                Explosão de Sabor
              </span>
              <span className="text-xs font-medium text-cheddar-100">
                Lanchonete Artesanal
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-cheddar-500 px-4 py-1.5 text-sm font-bold text-ink-900">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            Em construção
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 py-16">
        <section className="w-full max-w-2xl rounded-2xl border border-surface-border bg-surface-card p-8 text-center shadow-sm">
          <img
            src={logoExplosao}
            alt="Explosão de Sabor"
            className="mx-auto mb-6 h-36 w-36 rounded-2xl border-4 border-brand-600 object-cover shadow-md"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cheddar-100 px-3 py-1 text-xs font-bold text-brasa-600">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Setup Frontend T04 concluído
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900">
            Bem-vindo ao Explosão de Sabor
          </h1>
          <p className="mt-2 text-base text-ink-500">
            Base React 19, TypeScript, Vite 8 e Tailwind CSS v4 configurada com a paleta oficial da
            marca. Pronto para os módulos de autenticação, cardápio e painéis em tempo real.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-brand-700">
              <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
              Brand #D91E18
            </span>
            <span className="rounded-lg bg-cheddar-100 px-3 py-1.5 text-ink-900">
              Cheddar #FFB800
            </span>
            <span className="rounded-lg bg-brasa-100 px-3 py-1.5 text-brasa-600">
              Brasa #F26419
            </span>
            <span className="rounded-lg bg-alface-100 px-3 py-1.5 text-alface-700">
              Alface #2E9E47
            </span>
          </div>
        </section>
      </main>
    </div>
  )
}
