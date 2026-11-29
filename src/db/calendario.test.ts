import { describe, expect, it } from 'vitest'

import { construirMes, datosDelMes, nivelActividad } from './calendario'
import type { Entrenamiento, Serie } from './tipos'

describe('construirMes', () => {
  it('noviembre 2026 empieza en domingo: 6 semanas de lunes a domingo', () => {
    const semanas = construirMes(2026, 10)
    expect(semanas).toHaveLength(6)
    expect(semanas[0]!.map((c) => c.dia)).toEqual([26, 27, 28, 29, 30, 31, 1])
    expect(semanas[0]![6]).toEqual({ fecha: '2026-11-01', dia: 1, delMes: true })
    expect(semanas[0]![0]!.delMes).toBe(false)
    expect(semanas.at(-1)!.map((c) => c.dia)).toEqual([30, 1, 2, 3, 4, 5, 6])
  })

  it('febrero 2027 (empieza lunes, 28 días) ocupa 4 semanas exactas', () => {
    const semanas = construirMes(2027, 1)
    expect(semanas).toHaveLength(4)
    expect(semanas.flat().every((c) => c.delMes)).toBe(true)
  })
})

describe('nivelActividad', () => {
  it('sube con las series del día', () => {
    expect(nivelActividad(0, 0)).toBe(0)
    expect(nivelActividad(0, 1)).toBe(1)
    expect(nivelActividad(9, 1)).toBe(1)
    expect(nivelActividad(10, 1)).toBe(2)
    expect(nivelActividad(20, 2)).toBe(3)
  })
})

describe('datosDelMes', () => {
  let n = 0
  const ent = (f: string, hora = 9, estado: Entrenamiento['estado'] = 'terminado'): Entrenamiento => {
    const inicio = new Date(`${f}T${String(hora).padStart(2, '0')}:00`).getTime()
    return { id: `e${++n}`, titulo: `E${n}`, inicio, fin: inicio + 3_600_000, estado }
  }
  const series = (e: Entrenamiento, cantidad: number, extra: Partial<Serie> = {}): Serie[] =>
    Array.from({ length: cantidad }, (_, i) => ({
      id: `s${++n}`, entrenamientoId: e.id, ejercicioId: 'x', ordenEjercicio: 0, orden: i, tipo: 'efectiva',
      pesoKg: 50, reps: 10, completadaEn: 1, ...extra,
    }))

  it('agrupa por día, calcula niveles, resumen y otros registros', () => {
    const a = ent('2026-11-03')
    const b = ent('2026-11-03', 18)
    const c = ent('2026-11-10')
    const fuera = ent('2026-10-31')
    const curso = ent('2026-11-12', 9, 'en-curso')
    const s = [...series(a, 8), ...series(b, 5), ...series(b, 2, { tipo: 'calentamiento' }), ...series(c, 4), ...series(fuera, 30), ...series(curso, 30)]
    const { dias, resumen } = datosDelMes(
      2026, 10, [a, b, c, fuera, curso], s, new Map([[c.id, 2]]),
      [{ id: 'p', fecha: '2026-11-15', pesoKg: 62 }],
      [{ id: 'm', fecha: '2026-10-01', valoresCm: { cintura: 70 } }],
      [{ fecha: '2026-11-10', aguaMl: 2000 }, { fecha: '2026-11-20' }],
    )
    expect(dias.get('2026-11-03')).toMatchObject({ series: 13, nivel: 2, otrosRegistros: false })
    expect(dias.get('2026-11-03')!.entrenamientos.map((x) => x.entrenamiento.id)).toEqual([a.id, b.id])
    expect(dias.get('2026-11-10')).toMatchObject({ series: 4, nivel: 1, otrosRegistros: true })
    expect(dias.get('2026-11-15')).toMatchObject({ nivel: 0, otrosRegistros: true })
    expect(dias.has('2026-11-20')).toBe(false) // hábitos vacíos no cuentan
    expect(dias.has('2026-11-12')).toBe(false) // en curso no cuenta
    expect(resumen).toEqual({ diasEntrenados: 2, entrenamientos: 3, series: 17, volumenKg: 8500, records: 2 })
  })
})
