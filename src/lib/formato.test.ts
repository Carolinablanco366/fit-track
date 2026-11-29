import { describe, expect, it } from 'vitest'

import { fechaLarga, formatearNumero, interpretarNumero } from './formato'

describe('formato', () => {
  it('usa coma decimal', () => {
    expect(formatearNumero(82.5)).toBe('82,5')
    expect(formatearNumero(100)).toBe('100')
  })

  it('interpreta coma y punto', () => {
    expect(interpretarNumero('82,5')).toBe(82.5)
    expect(interpretarNumero('82.5')).toBe(82.5)
    expect(interpretarNumero('12')).toBe(12)
    expect(interpretarNumero('')).toBeNull()
    expect(interpretarNumero('abc')).toBeNull()
    expect(interpretarNumero('1,2,3')).toBeNull()
  })

  it('formatea la fecha en español con mayúscula inicial', () => {
    expect(fechaLarga(new Date(2026, 10, 29))).toBe('Domingo, 29 de noviembre')
  })
})
