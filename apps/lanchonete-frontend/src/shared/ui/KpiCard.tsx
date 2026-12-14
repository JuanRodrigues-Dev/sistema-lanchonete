import type { ReactNode } from 'react'
import { cn } from '../cn'

interface KpiCardProps {
  titulo: string
  valor: ReactNode
  subtitulo?: string
  icone: ReactNode
  classeIcone?: string
  classeValor?: string
  classeBorda?: string
}

export function KpiCard({
  titulo,
  valor,
  subtitulo,
  icone,
  classeIcone = 'bg-surface-bg text-ink-700',
  classeValor = 'text-ink-900',
  classeBorda = 'border-surface-border',
}: KpiCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border bg-surface-card p-4 shadow-xs transition duration-200 hover:shadow-sm',
        classeBorda,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-ink-500">{titulo}</span>
        <span className={cn('rounded-xl p-2', classeIcone)}>{icone}</span>
      </div>
      <p className={cn('mt-2 text-2xl font-black tabular-nums', classeValor)}>{valor}</p>
      {subtitulo && <p className="mt-1 text-xs font-medium text-ink-500">{subtitulo}</p>}
    </div>
  )
}
