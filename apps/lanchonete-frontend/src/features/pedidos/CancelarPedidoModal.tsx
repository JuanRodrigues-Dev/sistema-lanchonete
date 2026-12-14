import { type FormEvent, useState } from 'react'
import { Ban } from 'lucide-react'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { Modal } from '../../shared/feedback/Modal'
import { Button } from '../../shared/ui/Button'
import type { Pedido } from '../../types/pedido'

interface CancelarPedidoModalProps {
  pedido: Pedido | null
  cancelando: boolean
  erro: string | null
  descricao?: string
  placeholder?: string
  onConfirmar: (motivo: string) => Promise<void>
  onFechar: () => void
}

function CancelarPedidoFormulario({
  cancelando,
  erroExterno,
  descricao,
  placeholder,
  onConfirmar,
  onFechar,
}: {
  cancelando: boolean
  erroExterno: string | null
  descricao: string
  placeholder: string
  onConfirmar: (motivo: string) => Promise<void>
  onFechar: () => void
}) {
  const [motivo, setMotivo] = useState('')
  const [erroLocal, setErroLocal] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const limpo = motivo.trim()
    if (limpo.length < 3) {
      setErroLocal('Informe uma justificativa clara com pelo menos 3 caracteres.')
      return
    }
    setErroLocal(null)
    await onConfirmar(limpo)
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <p className="text-xs leading-relaxed text-ink-600">{descricao}</p>

      <div>
        <label
          htmlFor="motivo-cancelamento-pedido"
          className="mb-1.5 block text-xs font-bold tracking-wide text-ink-700 uppercase"
        >
          Motivo do cancelamento
        </label>
        <textarea
          id="motivo-cancelamento-pedido"
          rows={3}
          maxLength={500}
          required
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-surface-border bg-surface-bg p-3 text-sm text-ink-900 transition outline-none focus:border-brand-600 focus:bg-surface-card focus:ring-2 focus:ring-brand-600/15"
        />
      </div>

      {(erroLocal || erroExterno) && (
        <AlertMessage tipo="erro" mensagem={erroLocal ?? erroExterno ?? ''} />
      )}

      <div className="flex justify-end gap-2.5 pt-1">
        <Button variante="secondary" disabled={cancelando} onClick={onFechar}>
          Voltar
        </Button>
        <Button type="submit" variante="primary" disabled={cancelando}>
          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
          {cancelando ? 'Cancelando...' : 'Confirmar cancelamento'}
        </Button>
      </div>
    </form>
  )
}

export function CancelarPedidoModal({
  pedido,
  cancelando,
  erro,
  descricao = 'Informe o motivo do cancelamento (obrigatório — RN08). O status do pedido e do pagamento serão atualizados para Cancelado imediatamente.',
  placeholder = 'Ex.: Cliente solicitou cancelamento ou falta de insumo...',
  onConfirmar,
  onFechar,
}: CancelarPedidoModalProps) {
  return (
    <Modal
      aberto={pedido !== null}
      titulo={pedido ? `Cancelar Pedido #${pedido.id}` : 'Cancelar Pedido'}
      onFechar={() => {
        if (!cancelando) onFechar()
      }}
      largura="sm"
    >
      {pedido && (
        <CancelarPedidoFormulario
          key={pedido.id}
          cancelando={cancelando}
          erroExterno={erro}
          descricao={descricao}
          placeholder={placeholder}
          onConfirmar={onConfirmar}
          onFechar={onFechar}
        />
      )}
    </Modal>
  )
}
