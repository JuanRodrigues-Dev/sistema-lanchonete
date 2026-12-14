import { type ReactNode, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '../cn'

interface ModalProps {
  aberto: boolean
  titulo: string
  onFechar: () => void
  children: ReactNode
  largura?: 'sm' | 'md' | 'lg'
}

const LARGURAS = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
}

export function Modal({ aberto, titulo, onFechar, children, largura = 'md' }: ModalProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return

    const elementoAnterior =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    containerRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      elementoAnterior?.focus()
    }
  }, [aberto, onFechar])

  if (!aberto) return null

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar()
      }}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        className={cn(
          'max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-surface-border bg-surface-card p-6 shadow-xl outline-none',
          LARGURAS[largura],
        )}
      >
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-surface-border pb-3">
          <h2 className="text-lg font-extrabold tracking-tight text-ink-900">{titulo}</h2>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar modal"
            className="cursor-pointer rounded-lg p-1.5 text-ink-400 transition active:scale-[0.96] hover:bg-surface-bg hover:text-ink-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
