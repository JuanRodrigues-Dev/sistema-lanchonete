import { type ReactNode, useCallback, useState } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { ToastContext, type TipoToast } from './toastContext'

interface ItemToast {
  id: number
  mensagem: string
  tipo: TipoToast
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ItemToast[]>([])

  const notificar = useCallback((mensagem: string, tipo: TipoToast = 'sucesso') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((atual) => [...atual, { id, mensagem, tipo }])
    window.setTimeout(() => {
      setToasts((atual) => atual.filter((item) => item.id !== id))
    }, 3600)
  }, [])

  function fechar(id: number) {
    setToasts((atual) => atual.filter((item) => item.id !== id))
  }

  return (
    <ToastContext.Provider value={{ notificar }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-5 bottom-5 z-50 flex w-full max-w-sm flex-col gap-2.5"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
              item.tipo === 'erro'
                ? 'bg-brand-700'
                : item.tipo === 'sucesso'
                  ? 'bg-brand-950 ring-1 ring-alface-600/40'
                  : 'bg-brand-950 ring-1 ring-cheddar-500/40'
            }`}
          >
            {item.tipo === 'sucesso' && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-alface-600" aria-hidden="true" />
            )}
            {item.tipo === 'erro' && (
              <AlertCircle className="h-4 w-4 shrink-0 text-cheddar-400" aria-hidden="true" />
            )}
            {item.tipo === 'info' && (
              <Info className="h-4 w-4 shrink-0 text-cheddar-500" aria-hidden="true" />
            )}
            <span className="flex-1">{item.mensagem}</span>
            <button
              type="button"
              onClick={() => fechar(item.id)}
              aria-label="Fechar notificação"
              className="cursor-pointer rounded-md p-0.5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
