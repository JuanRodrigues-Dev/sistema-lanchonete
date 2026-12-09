import { describe, expect, it } from 'vitest'
import { extrairDigitosTelefone, formatarTelefone } from './telefone'

describe('telefone utils', () => {
  it('extrai somente digitos removendo mascara e espacos', () => {
    expect(extrairDigitosTelefone('(83) 98888-7777')).toBe('83988887777')
    expect(extrairDigitosTelefone('')).toBe('')
  })

  it('formata celular de 11 digitos e fixo de 10 digitos progressivamente', () => {
    expect(formatarTelefone('83')).toBe('(83')
    expect(formatarTelefone('839888')).toBe('(83) 9888')
    expect(formatarTelefone('8333334444')).toBe('(83) 3333-4444')
    expect(formatarTelefone('8398888777799')).toBe('(83) 98888-7777')
  })
})
