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

describe('tiempos', () => {
  it('formatea cronómetro, duración y segundos', async () => {
    const { formatearCronometro, formatearDuracion, formatearSegundos } = await import('./formato')
    expect(formatearCronometro(75)).toBe('1:15')
    expect(formatearCronometro(3725)).toBe('1:02:05')
    expect(formatearDuracion(20)).toBe('Menos de 1 min')
    expect(formatearDuracion(2700)).toBe('45 min')
    expect(formatearDuracion(4500)).toBe('1 h 15 min')
    expect(formatearSegundos(90)).toBe('1 min 30 s')
  })
})

describe('fechas', () => {
  it('mes, fecha corta y numérica en español', async () => {
    const { mesAnio, fechaCorta, fechaNumerica } = await import('./formato')
    const d = new Date(2026, 10, 25)
    expect(mesAnio(d)).toBe('Noviembre de 2026')
    expect(fechaCorta(d)).toBe('Mié 25 nov')
    expect(fechaNumerica(d)).toBe('25/11/2026')
  })
})

describe('formatearCompacto', () => {
  it('abrevia miles con "mil"', async () => {
    const { formatearCompacto } = await import('./formato')
    expect(formatearCompacto(950)).toBe('950')
    expect(formatearCompacto(1200)).toBe('1,2 mil')
    expect(formatearCompacto(4000)).toBe('4 mil')
  })
})
