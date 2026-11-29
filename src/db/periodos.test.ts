import { describe, expect, it } from 'vitest'

import { estadisticasPeriodo, progresoEjercicio, rangoPeriodo } from './periodos'
import type { Entrenamiento, GrupoMuscular, Serie } from './tipos'

const HOY = new Date(2026, 10, 29, 20) // domingo
let n = 0
const ent = (fecha: Date, minutos = 60): Entrenamiento => ({
  id: `e${++n}`, titulo: 'x', inicio: fecha.getTime(), fin: fecha.getTime() + minutos * 60_000, estado: 'terminado',
})
const serie = (e: Entrenamiento, ejercicioId: string, pesoKg: number, reps: number, tipo: Serie['tipo'] = 'efectiva'): Serie => ({
  id: `s${++n}`, entrenamientoId: e.id, ejercicioId, ordenEjercicio: 0, orden: 0, tipo, pesoKg, reps, completadaEn: 1,
})
const grupos: Record<string, GrupoMuscular> = { hip: 'gluteos', abd: 'abductores', remo: 'espalda' }

describe('rangoPeriodo', () => {
  it('semana: lunes a domingo por día; el anterior es la semana pasada', () => {
    const r = rangoPeriodo('semana', HOY)
    expect(r.cubetas.map((c) => c.etiqueta)).toEqual(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'])
    expect(new Date(r.inicio)).toEqual(new Date(2026, 10, 23))
    expect(new Date(r.fin)).toEqual(new Date(2026, 10, 30))
    expect(new Date(r.anterior.inicio)).toEqual(new Date(2026, 10, 16))
    expect(r.cubetas[6]!.titulo).toBe('Dom 29/11')
  })

  it('mes: últimas 4 semanas; año: últimos 12 meses', () => {
    const mes = rangoPeriodo('mes', HOY)
    expect(mes.cubetas.map((c) => c.etiqueta)).toEqual(['2/11', '9/11', '16/11', '23/11'])
    expect(new Date(mes.anterior.inicio)).toEqual(new Date(2026, 9, 5))
    const anio = rangoPeriodo('anio', HOY)
    expect(anio.cubetas.map((c) => c.etiqueta)).toEqual(['Dic', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov'])
    expect(new Date(anio.inicio)).toEqual(new Date(2025, 11, 1))
    expect(new Date(anio.fin)).toEqual(new Date(2026, 11, 1))
    expect(anio.cubetas[0]!.titulo).toBe('diciembre 2025')
  })
})

describe('estadisticasPeriodo', () => {
  const lunes = ent(new Date(2026, 10, 23, 9), 50)
  const lunesTarde = ent(new Date(2026, 10, 23, 19), 20)
  const jueves = ent(new Date(2026, 10, 26, 9), 60)
  const pasada = ent(new Date(2026, 10, 17, 9), 45)
  const series = [
    serie(lunes, 'hip', 60, 10), serie(lunes, 'hip', 60, 8), serie(lunes, 'abd', 40, 15),
    serie(lunes, 'hip', 20, 10, 'calentamiento'),
    serie(lunesTarde, 'remo', 20, 10),
    serie(jueves, 'hip', 70, 8),
    serie(pasada, 'hip', 50, 10),
  ]
  const todos = [lunes, lunesTarde, jueves, pasada]

  it('resume el período y el anterior', () => {
    const e = estadisticasPeriodo(todos, series, (id) => grupos[id], 'semana', HOY)
    expect(e.resumen).toEqual({ entrenamientos: 3, dias: 2, volumenKg: 2440, series: 5, duracionSeg: 130 * 60 })
    expect(e.anterior).toEqual({ entrenamientos: 1, dias: 1, volumenKg: 500, series: 1, duracionSeg: 45 * 60 })
    expect(e.volumenPorCubeta).toEqual([1880, 0, 0, 560, 0, 0, 0])
  })

  it('cuenta series efectivas por grupo muscular, de mayor a menor', () => {
    const e = estadisticasPeriodo(todos, series, (id) => grupos[id], 'semana', HOY)
    expect(e.seriesPorGrupo).toEqual([
      { grupo: 'gluteos', series: 3 },
      { grupo: 'abductores', series: 1 },
      { grupo: 'espalda', series: 1 },
    ])
    const mes = estadisticasPeriodo(todos, series, (id) => grupos[id], 'mes', HOY)
    expect(mes.volumenPorCubeta).toEqual([0, 0, 500, 2440])
  })
})

describe('progresoEjercicio', () => {
  it('mejor valor por sesión según la métrica, en orden cronológico', () => {
    const a = ent(new Date(2026, 10, 2, 9))
    const b = ent(new Date(2026, 10, 9, 9))
    const s = [serie(a, 'hip', 60, 10), serie(a, 'hip', 65, 6), serie(b, 'hip', 70, 8), serie(b, 'hip', 100, 2, 'calentamiento')]
    const desde = new Date(2026, 10, 1).getTime()
    const hasta = new Date(2026, 11, 1).getTime()
    expect(progresoEjercicio('hip', 'peso', [b, a], s, desde, hasta).map((p) => p.valor)).toEqual([65, 70])
    expect(progresoEjercicio('hip', 'rm', [a, b], s, desde, hasta).map((p) => p.valor)).toEqual([80, 88.7])
    expect(progresoEjercicio('hip', 'volumen', [a, b], s, desde, hasta).map((p) => p.valor)).toEqual([990, 560])
    expect(progresoEjercicio('hip', 'peso', [a, b], s, new Date(2026, 10, 5).getTime(), hasta)).toHaveLength(1)
  })
})
