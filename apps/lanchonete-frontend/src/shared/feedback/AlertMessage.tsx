import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

interface AlertMessageProps {
  tipo?: 'erro' | 'sucesso' | 'info'
  mensagem: string
}

export function AlertMessage({ tipo = 'erro', mensagem }: AlertMessageProps) {
  const estilos =
    tipo === 'erro'
      ? 'border-brand-600/25 bg-brand-50 text-brand-700'
      : tipo === 'sucesso'
        ? 'border-alface-600/30 bg-alface-100 text-alface-700'
        : 'border-cheddar-500/40 bg-cheddar-100 text-ink-900'

  return (
    <div
      role={tipo === 'erro' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${estilos}`}
    >
      {tipo === 'erro' && <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
      {tipo === 'sucesso' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
      {tipo === 'info' && <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
      <span>{mensagem}</span>
    </div>
  )
}
