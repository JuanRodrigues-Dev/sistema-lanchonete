import type { ReactNode } from 'react'

interface EmptyStateProps {
  icone?: ReactNode
  titulo: string
  descricao: string
  acao?: ReactNode
}

export function EmptyState({ icone, titulo, descricao, acao }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-surface-border bg-surface-card px-6 py-12 text-center">
      {icone && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-bg text-brand-600">
          {icone}
        </div>
      )}
      <h3 className="text-base font-bold text-ink-900">{titulo}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-500">{descricao}</p>
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  )
}
