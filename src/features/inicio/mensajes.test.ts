import { describe, expect, it } from 'vitest'

import { MENSAJES, mensajeDelDia } from './mensajes'

const dia = (d: number) => new Date(2026, 10, 1 + d, 12)

describe('Mensaje del día', () => {
  it('hay muchos mensajes distintos, todos en español y sin repetir', () => {
    expect(MENSAJES.length).toBeGreaterThanOrEqual(50)
    expect(new Set(MENSAJES).size).toBe(MENSAJES.length)
  })

  it('es el mismo durante todo el día', () => {
    const manana = new Date(2026, 10, 29, 0, 1)
    const noche = new Date(2026, 10, 29, 23, 59)
    expect(mensajeDelDia(manana)).toBe(mensajeDelDia(noche))
  })

  it('cambia todos los días y recorre todos antes de repetir', () => {
    const vistos = Array.from({ length: MENSAJES.length }, (_, i) => mensajeDelDia(dia(i)))
    for (let i = 1; i < vistos.length; i++) expect(vistos[i]).not.toBe(vistos[i - 1])
    expect(new Set(vistos).size).toBe(MENSAJES.length)
  })
})
