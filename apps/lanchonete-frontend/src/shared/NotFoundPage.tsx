import { Link } from 'react-router-dom'
import { ArrowLeft, UtensilsCrossed } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-3xl border border-surface-border bg-surface-card px-6 py-14 text-center shadow-sm">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-950 text-cheddar-400 shadow-md">
        <UtensilsCrossed className="h-8 w-8" aria-hidden="true" />
      </div>

      <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-extrabold text-brand-700">
        Erro 404
      </span>

      <h1 className="mt-3 text-2xl font-black tracking-tight text-ink-900 sm:text-3xl">
        Página não encontrada
      </h1>

      <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-500">
        O endereço que você acessou não existe ou foi movido. Volte ao cardápio para montar o seu
        pedido.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98] hover:bg-brand-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar ao cardápio
        </Link>
      </div>
    </section>
  )
}
