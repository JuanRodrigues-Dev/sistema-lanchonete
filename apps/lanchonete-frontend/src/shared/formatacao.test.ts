import { describe, expect, it } from 'vitest'
import { cn } from './cn'
import {
  construirWhatsAppLoja,
  formatarMoeda,
  formatarTelefoneExibicao,
  formatarValorDecimal,
} from './formatacao'

describe('formatacao e cn', () => {
  it('combina classes condicionais ignorando valores falsy', () => {
    expect(cn('px-4', false, null, undefined, 'py-2', 'text-sm')).toBe('px-4 py-2 text-sm')
  })

  it('formata valores monetarios e decimais em pt-BR', () => {
    expect(formatarValorDecimal(29.9)).toBe('29,90')
    expect(formatarMoeda(34.5)).toContain('34,50')
  })

  it('trata telefone presencial placeholder e monta link wa.me da loja', () => {
    expect(formatarTelefoneExibicao('PRES-ABC123')).toBe('Presencial s/ tel.')
    expect(formatarTelefoneExibicao('83988887777')).toBe('(83) 98888-7777')

    const whats = construirWhatsAppLoja('83999990000', 'Olá!')
    expect(whats?.rotulo).toBe('(83) 99999-0000')
    expect(whats?.url).toBe('https://wa.me/5583999990000?text=Ol%C3%A1!')
    expect(construirWhatsAppLoja('123', 'Olá!')).toBeNull()
  })
})
