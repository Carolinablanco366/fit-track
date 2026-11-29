import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { AJUSTES_INICIALES, guardarAjustes, obtenerAjustes } from './ajustes'
import { BaseFit } from './db'
import { calcularRacha, claveDia, diaDeSemana, inicioSemana, resumenSemanas, variacion } from './estadisticas'
import type { Entrenamiento, Serie } from './tipos'

let n = 0
const ent = (fecha: Date, minutos = 60, estado: Entrenamiento['estado'] = 'terminado'): Entrenamiento => ({
  id: `e${++n}`,
  titulo: 'x',
  inicio: fecha.getTime(),
  fin: fecha.getTime() + minutos * 60_000,
  estado,
})
const serie = (e: Entrenamiento, pesoKg: number, reps: number, tipo: Serie['tipo'] = 'efectiva'): Serie => ({
  id: `s${++n}`,
  entrenamientoId: e.id,
  ejercicioId: 'a',
  ordenEjercicio: 0,
  orden: 0,
  tipo,
  pesoKg,
  reps,
  completadaEn: 1,
})
// Domingo 29/11/2026: la semana empieza el lunes 23/11.
const hoy = new Date(2026, 10, 29, 20)

describe('Semanas', () => {
  it('la semana empieza el lunes', () => {
    expect(inicioSemana(hoy)).toEqual(new Date(2026, 10, 23))
    expect(inicioSemana(new Date(2026, 10, 23, 0, 30))).toEqual(new Date(2026, 10, 23))
    expect(diaDeSemana(new Date(2026, 10, 23))).toBe(1)
    expect(diaDeSemana(hoy)).toBe(7)
    expect(claveDia(hoy)).toBe('2026-11-29')
  })

  it('resume días entrenados, sesiones, volumen y tiempo por semana', () => {
    const lunes = ent(new Date(2026, 10, 23, 9), 50)
    const lunesTarde = ent(new Date(2026, 10, 23, 19), 20)
    const jueves = ent(new Date(2026, 10, 26, 9), 60)
    const semanaPasada = ent(new Date(2026, 10, 17, 9), 45)
    const enCurso = ent(new Date(2026, 10, 29, 9), 10, 'en-curso')
    const series = [
      serie(lunes, 60, 10),
      serie(lunes, 20, 10, 'calentamiento'),
      serie(jueves, 50, 10),
      serie(semanaPasada, 40, 10),
    ]
    const semanas = resumenSemanas([lunes, lunesTarde, jueves, semanaPasada, enCurso], series, hoy, 3)
    expect(semanas.map((s) => s.inicio)).toEqual([new Date(2026, 10, 9), new Date(2026, 10, 16), new Date(2026, 10, 23)])
    expect(semanas[2]).toMatchObject({ diasEntrenados: [1, 4], entrenamientos: 3, volumenKg: 1100, duracionSeg: 130 * 60 })
    expect(semanas[1]).toMatchObject({ diasEntrenados: [2], entrenamientos: 1, volumenKg: 400 })
    expect(semanas[0]).toMatchObject({ diasEntrenados: [], entrenamientos: 0 })
  })

  it('variación porcentual', () => {
    expect(variacion(110, 100)).toBe(10)
    expect(variacion(80, 100)).toBe(-20)
    expect(variacion(50, 0)).toBeUndefined()
  })
})

describe('Racha', () => {
  const semanaCon = (lunes: Date, dias: number) =>
    Array.from({ length: dias }, (_, i) => ent(new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i, 9)))

  it('cuenta semanas seguidas que cumplen el mínimo de días', () => {
    const e = [
      ...semanaCon(new Date(2026, 10, 2), 5),
      ...semanaCon(new Date(2026, 10, 9), 6),
      ...semanaCon(new Date(2026, 10, 16), 5),
    ]
    // Semana actual con 2 días: todavía no cumple, pero no corta la racha.
    e.push(...semanaCon(new Date(2026, 10, 23), 2))
    expect(calcularRacha(e, 5, hoy)).toBe(3)
    // Si la semana actual ya cumple, suma.
    e.push(...semanaCon(new Date(2026, 10, 25), 3))
    expect(calcularRacha(e, 5, hoy)).toBe(4)
  })

  it('una semana sin cumplir corta la racha; dos sesiones el mismo día cuentan como un día', () => {
    const e = [...semanaCon(new Date(2026, 10, 2), 5), ...semanaCon(new Date(2026, 10, 9), 4)]
    e.push(...semanaCon(new Date(2026, 10, 16), 4), ent(new Date(2026, 10, 16, 19)))
    expect(calcularRacha(e, 5, hoy)).toBe(0)
  })
})

describe('Ajustes', () => {
  let base: BaseFit
  beforeEach(() => {
    base = new BaseFit(`ajustes-${++n}`)
  })
  afterEach(async () => {
    await base.delete()
  })

  it('arranca con 5–6 días por semana y 4–6 ejercicios por día', async () => {
    expect(await obtenerAjustes(base)).toEqual(AJUSTES_INICIALES)
    expect(AJUSTES_INICIALES).toEqual({
      objetivoSemanal: { min: 5, max: 6 },
      ejerciciosPorDia: { min: 4, max: 6 },
      metaAguaMl: 2000,
      metaSuenoHoras: 8,
      recordatorioCopiaDias: 7,
    })
  })

  it('guarda cambios y valida', async () => {
    await guardarAjustes({ objetivoSemanal: { min: 4, max: 5 } }, base)
    expect(await obtenerAjustes(base)).toEqual({ ...AJUSTES_INICIALES, objetivoSemanal: { min: 4, max: 5 } })
    await expect(guardarAjustes({ objetivoSemanal: { min: 6, max: 5 } }, base)).rejects.toThrow(
      'Días por semana: el mínimo no puede superar al máximo',
    )
    await expect(guardarAjustes({ objetivoSemanal: { min: 5, max: 8 } }, base)).rejects.toThrow()
  })
})
