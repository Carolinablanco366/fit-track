import { describe, expect, it } from 'vitest'

import { analizarHistorial, estimar1RM, valorRecord } from './records'
import type { Entrenamiento, ModoRegistro, Serie } from './tipos'

const ent = (id: string, dia: number): Entrenamiento => ({
  id,
  titulo: id,
  inicio: new Date(2026, 10, dia).getTime(),
  fin: new Date(2026, 10, dia, 1).getTime(),
  estado: 'terminado',
})
let n = 0
const serie = (
  entrenamientoId: string,
  ejercicioId: string,
  valores: Partial<Serie>,
  extra: Partial<Serie> = {},
): Serie => ({
  id: `s${++n}`,
  entrenamientoId,
  ejercicioId,
  ordenEjercicio: 0,
  orden: n,
  tipo: 'efectiva',
  completadaEn: 1,
  ...valores,
  ...extra,
})
const registros: Record<string, ModoRegistro> = { hip: 'peso-reps', dominadas: 'reps', plancha: 'tiempo' }
const analizar = (e: Entrenamiento[], s: Serie[]) => analizarHistorial(e, s, (id) => registros[id])

describe('estimar1RM (Epley)', () => {
  it('calcula con hasta 12 repeticiones', () => {
    expect(estimar1RM(100, 1)).toBe(100)
    expect(estimar1RM(100, 10)).toBe(133.3)
    expect(estimar1RM(60, 12)).toBe(84)
    expect(estimar1RM(60, 13)).toBeUndefined()
    expect(estimar1RM(0, 10)).toBeUndefined()
  })

  it('valor por tipo de récord', () => {
    const s = { pesoKg: 80, reps: 8 }
    expect(valorRecord(s, 'peso')).toBe(80)
    expect(valorRecord(s, 'serie')).toBe(640)
    expect(valorRecord(s, 'rm')).toBe(101.3)
    expect(valorRecord({ reps: 12 }, 'reps')).toBe(12)
    expect(valorRecord({ duracionSeg: 45 }, 'duracion')).toBe(45)
  })
})

describe('analizarHistorial', () => {
  it('la primera vez no es récord; después cuenta cada tipo superado', () => {
    const e1 = ent('e1', 1)
    const e2 = ent('e2', 3)
    const e3 = ent('e3', 5)
    const series = [
      serie('e1', 'hip', { pesoKg: 60, reps: 10 }),
      serie('e1', 'hip', { pesoKg: 60, reps: 8 }),
      // e2: más peso (65) pero menos 1RM? 65×6 = 78 vs 60×10 = 80 → solo peso
      serie('e2', 'hip', { pesoKg: 65, reps: 6 }),
      // e3: supera peso, 1RM y mejor serie
      serie('e3', 'hip', { pesoKg: 70, reps: 10 }),
    ]
    const r = analizar([e3, e1, e2], series)
    expect(r.recordsPorEntrenamiento.get('e1')).toBeUndefined()
    expect(r.recordsPorEntrenamiento.get('e2')?.map((x) => [x.tipo, x.valor, x.anterior])).toEqual([['peso', 65, 60]])
    expect(r.recordsPorEntrenamiento.get('e3')?.map((x) => [x.tipo, x.valor, x.anterior])).toEqual([
      ['peso', 70, 65],
      ['rm', 93.3, 80],
      ['serie', 700, 600],
    ])
    const mejores = r.mejores.get('hip')!
    expect(mejores.peso?.valor).toBe(70)
    expect(mejores.peso?.entrenamientoId).toBe('e3')
  })

  it('igualar una marca no es récord', () => {
    const r = analizar(
      [ent('a', 1), ent('b', 2)],
      [serie('a', 'hip', { pesoKg: 60, reps: 10 }), serie('b', 'hip', { pesoKg: 60, reps: 10 })],
    )
    expect(r.recordsPorEntrenamiento.size).toBe(0)
  })

  it('ignora calentamientos, series sin completar y entrenamientos en curso', () => {
    const enCurso: Entrenamiento = { ...ent('c', 3), estado: 'en-curso' }
    const r = analizar(
      [ent('a', 1), ent('b', 2), enCurso],
      [
        serie('a', 'hip', { pesoKg: 60, reps: 10 }),
        serie('b', 'hip', { pesoKg: 100, reps: 5 }, { tipo: 'calentamiento' }),
        serie('b', 'hip', { pesoKg: 100, reps: 5 }, { completadaEn: undefined }),
        serie('c', 'hip', { pesoKg: 120, reps: 5 }),
      ],
    )
    expect(r.recordsPorEntrenamiento.size).toBe(0)
    expect(r.mejores.get('hip')?.peso?.valor).toBe(60)
  })

  it('usa repeticiones y duración según el tipo de registro', () => {
    const r = analizar(
      [ent('a', 1), ent('b', 2)],
      [
        serie('a', 'dominadas', { reps: 5 }),
        serie('a', 'plancha', { duracionSeg: 30 }),
        serie('b', 'dominadas', { reps: 7 }),
        serie('b', 'plancha', { duracionSeg: 45 }),
      ],
    )
    expect(r.recordsPorEntrenamiento.get('b')?.map((x) => [x.ejercicioId, x.tipo, x.valor])).toEqual([
      ['dominadas', 'reps', 7],
      ['plancha', 'duracion', 45],
    ])
  })
})
