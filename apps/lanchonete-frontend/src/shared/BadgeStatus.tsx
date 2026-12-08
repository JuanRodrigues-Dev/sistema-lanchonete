type VarianteBadge = 'neutro' | 'alerta' | 'brasa' | 'info' | 'sucesso' | 'perigo'

const ESTILOS_VARIANTE: Record<VarianteBadge, string> = {
  neutro: 'bg-surface-bg text-ink-500 ring-surface-border',
  alerta: 'bg-cheddar-100 text-ink-900 ring-cheddar-500/40',
  brasa: 'bg-brasa-100 text-brasa-600 ring-brasa-500/30',
  info: 'bg-sky-100 text-sky-800 ring-sky-500/25',
  sucesso: 'bg-alface-100 text-alface-700 ring-alface-600/30',
  perigo: 'bg-brand-50 text-brand-700 ring-brand-600/25',
}

const VARIANTES_POR_STATUS: Record<string, VarianteBadge> = {
  NOVO_PEDIDO: 'alerta',
  AGUARDANDO_CONFIRMACAO: 'alerta',
  CONFIRMADO: 'info',
  EM_PREPARO: 'brasa',
  CONCLUIDO: 'sucesso',
  SAIU_PARA_ENTREGA: 'info',
  ENTREGUE: 'sucesso',
  AGUARDANDO_RETIRADA: 'info',
  RETIRADO: 'sucesso',
  SERVIDO: 'sucesso',
  CANCELADO: 'perigo',
  PENDENTE: 'alerta',
  PAGO: 'sucesso',
  FIADO: 'info',
  DISPONIVEL: 'sucesso',
  INDISPONIVEL: 'perigo',
  ATIVO: 'sucesso',
  INATIVO: 'perigo',
}

const ROTULOS_POR_STATUS: Record<string, string> = {
  NOVO_PEDIDO: 'Novo pedido',
  AGUARDANDO_CONFIRMACAO: 'Aguardando confirmação',
  CONFIRMADO: 'Confirmado',
  EM_PREPARO: 'Em preparo',
  CONCLUIDO: 'Concluído',
  SAIU_PARA_ENTREGA: 'Saiu para entrega',
  ENTREGUE: 'Entregue',
  AGUARDANDO_RETIRADA: 'Aguardando retirada',
  RETIRADO: 'Retirado',
  SERVIDO: 'Servido',
  CANCELADO: 'Cancelado',
  PENDENTE: 'Pendente',
  PAGO: 'Pago',
  FIADO: 'Fiado',
  DISPONIVEL: 'Disponível',
  INDISPONIVEL: 'Indisponível',
  ATIVO: 'Ativo',
  INATIVO: 'Inativo',
}

interface BadgeStatusProps {
  status: string
}

export function BadgeStatus({ status }: BadgeStatusProps) {
  const variante = VARIANTES_POR_STATUS[status] ?? 'neutro'
  const rotulo = ROTULOS_POR_STATUS[status] ?? status

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${ESTILOS_VARIANTE[variante]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {rotulo}
    </span>
  )
}
