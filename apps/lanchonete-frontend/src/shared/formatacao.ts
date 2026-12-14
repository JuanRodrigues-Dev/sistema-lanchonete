import { extrairDigitosTelefone, formatarTelefone } from './telefone'

const FORMATADOR_MOEDA = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const FORMATADOR_DECIMAL = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const FORMATADOR_DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

const FORMATADOR_HORA = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
})

export function formatarMoeda(valor: number | string | null | undefined): string {
  return FORMATADOR_MOEDA.format(Number(valor) || 0)
}

export function formatarValorDecimal(valor: number | string | null | undefined): string {
  return FORMATADOR_DECIMAL.format(Number(valor) || 0)
}

export function formatarDataHora(iso?: string | null): string {
  if (!iso) return '—'
  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? '—' : FORMATADOR_DATA_HORA.format(data)
}

export function formatarHoraCurta(iso?: string | null): string {
  if (!iso) return ''
  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? '' : FORMATADOR_HORA.format(data)
}

export function formatarTelefoneExibicao(
  telefone?: string | null,
  fallbackPresencial = 'Presencial s/ tel.',
): string {
  if (!telefone || telefone.startsWith('PRES-')) {
    return fallbackPresencial
  }
  return formatarTelefone(telefone)
}

export function construirWhatsAppLoja(
  whatsappBruto: string | null | undefined,
  mensagemPadrao: string,
): { rotulo: string; url: string } | null {
  if (!whatsappBruto) return null
  const digitos = extrairDigitosTelefone(whatsappBruto)
  if (digitos.length < 10 || digitos.length > 15) return null

  const comDdi = digitos.length <= 11 ? `55${digitos}` : digitos
  const semDdi = digitos.length > 11 && digitos.startsWith('55') ? digitos.slice(2) : digitos
  return {
    rotulo: formatarTelefone(semDdi),
    url: `https://wa.me/${comDdi}?text=${encodeURIComponent(mensagemPadrao)}`,
  }
}
