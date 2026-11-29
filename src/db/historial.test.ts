import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { idBiblioteca, sincronizarBiblioteca } from './biblioteca/sincronizar'
import { BaseFit } from './db'
import { agregarEjerciciosASesion, completarSerie, iniciarEntrenamiento, seriesDe, terminarEntrenamiento } from './entrenamientos'
import { cargarAnalisis, eliminarEntrenamiento, guardarEdicion, listarHistorial } from './historial'

let base: BaseFit
let n = 0
const hip = idBiblioteca('hip-thrust-barra')
const remo = idBiblioteca('remo-mancuerna')

beforeEach(async () => {
  base = new BaseFit(`historial-${++n}`)
  await sincronizarBiblioteca(base)
  vi.useFakeTimers({ toFake: ['Date'] })
})
afterEach(async () => {
  vi.useRealTimers()
  await base.delete()
})

async function sesion(dia: number, valores: Array<[string, number, number]>) {
  vi.setSystemTime(new Date(2026, 10, dia, 10))
  const e = await iniciarEntrenamiento({}, base)
  await agregarEjerciciosASesion(e.id, [...new Set(valores.map((v) => v[0]))], base)
  const series = await seriesDe(e.id, base)
  const usadas = new Set<string>()
  for (const [ej, peso, reps] of valores) {
    const s = series.find((x) => x.ejercicioId === ej && !usadas.has(x.id))!
    usadas.add(s.id)
    await completarSerie(s.id, { pesoKg: peso, reps }, 0, base)
  }
  vi.setSystemTime(new Date(2026, 10, dia, 11))
  return terminarEntrenamiento(e.id, {}, base)
}

describe('Historial', () => {
  it('lista del más reciente al más antiguo con resumen y récords', async () => {
    await sesion(1, [[hip, 60, 10], [remo, 20, 10]])
    await sesion(3, [[hip, 70, 8]])
    const lista = await listarHistorial(base)
    expect(lista.map((i) => [i.entrenamiento.inicio, i.resumen.volumenKg, i.resumen.duracionSeg, i.records])).toEqual([
      [new Date(2026, 10, 3, 10).getTime(), 560, 3600, 2], // peso 70 > 60 y 1RM 88,7 > 80; serie 560 < 600
      [new Date(2026, 10, 1, 10).getTime(), 800, 3600, 0],
    ])
  })

  it('editar valores, fecha, duración y notas recalcula los récords', async () => {
    await sesion(1, [[hip, 60, 10]])
    const e2 = await sesion(3, [[hip, 70, 8], [hip, 70, 6]])
    expect((await cargarAnalisis(base)).recordsPorEntrenamiento.get(e2.id)?.length).toBe(2)

    const [s1, s2] = await seriesDe(e2.id, base)
    vi.setSystemTime(new Date(2026, 10, 10))
    await guardarEdicion(
      e2.id,
      {
        inicio: new Date(2026, 10, 4, 18, 30).getTime(),
        duracionMin: 50,
        notas: ' Corregido ',
        series: [{ id: s1!.id, pesoKg: 55, reps: 8 }],
        eliminar: [s2!.id],
      },
      base,
    )
    const editado = await base.entrenamientos.get(e2.id)
    expect(editado).toMatchObject({ inicio: new Date(2026, 10, 4, 18, 30).getTime(), notas: 'Corregido' })
    expect(editado!.fin! - editado!.inicio).toBe(50 * 60_000)
    expect((await seriesDe(e2.id, base)).map((s) => [s.pesoKg, s.reps, s.orden])).toEqual([[55, 8, 0]])
    expect((await cargarAnalisis(base)).recordsPorEntrenamiento.get(e2.id)).toBeUndefined()
  })

  it('valida la edición y no deja el entrenamiento sin series', async () => {
    const e = await sesion(1, [[hip, 60, 10]])
    const [s] = await seriesDe(e.id, base)
    const base0 = { inicio: e.inicio, duracionMin: 60, notas: '', series: [], eliminar: [] }
    await expect(guardarEdicion(e.id, { ...base0, eliminar: [s!.id] }, base)).rejects.toThrow('Tiene que quedar al menos una serie')
    await expect(guardarEdicion(e.id, { ...base0, duracionMin: 0 }, base)).rejects.toThrow('La duración va de 1 a 600 minutos')
    await expect(guardarEdicion(e.id, { ...base0, inicio: Date.now() + 86_400_000 }, base)).rejects.toThrow('La fecha no puede ser futura')
    await expect(
      guardarEdicion(e.id, { ...base0, series: [{ id: s!.id, pesoKg: 60, reps: 2.5 }] }, base),
    ).rejects.toThrow('Las repeticiones deben ser un número entero')
  })

  it('eliminar borra el entrenamiento y sus series', async () => {
    const e = await sesion(1, [[hip, 60, 10]])
    await eliminarEntrenamiento(e.id, base)
    expect(await base.entrenamientos.count()).toBe(0)
    expect(await base.series.count()).toBe(0)
  })
})
