import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { idBiblioteca, sincronizarBiblioteca } from './biblioteca/sincronizar'
import { BaseFit } from './db'
import {
  actualizarSerie,
  agregarEjerciciosASesion,
  agregarSerie,
  ajustarDescanso,
  calcularResumen,
  completarSerie,
  descartarEntrenamiento,
  desmarcarSerie,
  diaSugerido,
  ErrorEntrenamiento,
  iniciarEntrenamiento,
  obtenerEnCurso,
  quitarEjercicioDeSesion,
  quitarSerie,
  seriesAnteriores,
  seriesDe,
  terminarDescanso,
  terminarEntrenamiento,
} from './entrenamientos'
import { actualizarPrescripcion, agregarDia, agregarEjerciciosAlDia, crearRutina } from './rutinas'

let base: BaseFit
let n = 0
const hip = idBiblioteca('hip-thrust-barra')
const bulgara = idBiblioteca('sentadilla-bulgara')
const plancha = idBiblioteca('plancha')
const remo = idBiblioteca('remo-mancuerna')

beforeEach(async () => {
  base = new BaseFit(`entrenamientos-${++n}`)
  await sincronizarBiblioteca(base)
})
afterEach(async () => {
  vi.useRealTimers()
  await base.delete()
})

async function rutinaConDias() {
  const rutina = await crearRutina({ nombre: 'Glúteos' }, base)
  const a = await agregarDia(rutina.id, { nombre: 'Día A', grupos: ['gluteos'] }, base)
  const b = await agregarDia(rutina.id, { nombre: 'Día B', grupos: ['espalda'], diasSemana: [3] }, base)
  await agregarEjerciciosAlDia(a.id, [hip, bulgara, plancha], base)
  await agregarEjerciciosAlDia(b.id, [remo], base)
  const itemHip = (await base.ejerciciosDia.where('ejercicioId').equals(hip).first())!
  await actualizarPrescripcion(itemHip.id, { series: 4, repsMin: 6, repsMax: 10, descansoSeg: 120, notas: 'Pausa' }, base)
  return { rutina, a, b }
}

const valores = async (id: string) => (await seriesDe(id, base)).map((s) => [s.ejercicioId, s.ordenEjercicio, s.orden])

describe('Iniciar', () => {
  it('desde un día crea las series planificadas y copia los objetivos', async () => {
    const { rutina, a } = await rutinaConDias()
    const e = await iniciarEntrenamiento({ diaId: a.id }, base)
    expect(e).toMatchObject({ titulo: 'Día A', rutinaId: rutina.id, diaId: a.id, estado: 'en-curso' })
    expect(e.objetivos?.[hip]).toEqual({ repsMin: 6, repsMax: 10, descansoSeg: 120, notas: 'Pausa' })
    expect(e.objetivos?.[plancha]).toMatchObject({ duracionSeg: 30 })
    const series = await seriesDe(e.id, base)
    expect(series.filter((s) => s.ejercicioId === hip)).toHaveLength(4)
    expect(series.filter((s) => s.ejercicioId === bulgara)).toHaveLength(3)
    expect(series.every((s) => s.tipo === 'efectiva' && s.completadaEn === undefined)).toBe(true)
  })

  it('libre arranca vacío y permite agregar ejercicios sin repetir', async () => {
    const e = await iniciarEntrenamiento({}, base)
    expect(e.titulo).toBe('Entrenamiento libre')
    expect(await agregarEjerciciosASesion(e.id, [hip, remo, hip], base)).toBe(2)
    expect(await agregarEjerciciosASesion(e.id, [hip], base)).toBe(0)
    expect((await seriesDe(e.id, base)).length).toBe(6)
  })

  it('no permite dos entrenamientos en curso', async () => {
    await iniciarEntrenamiento({}, base)
    await expect(iniciarEntrenamiento({}, base)).rejects.toThrow('Ya tenés un entrenamiento en curso')
  })
})

describe('Series', () => {
  it('guarda valores al escribir, valida y completa con descanso persistente', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 29, 10, 0, 0))
    const e = await iniciarEntrenamiento({}, base)
    await agregarEjerciciosASesion(e.id, [hip], base)
    const [s1] = await seriesDe(e.id, base)

    await actualizarSerie(s1!.id, { pesoKg: 60.123 }, base)
    expect((await base.series.get(s1!.id))?.pesoKg).toBe(60.12)
    await actualizarSerie(s1!.id, { pesoKg: undefined }, base)
    expect((await base.series.get(s1!.id))?.pesoKg).toBeUndefined()
    await expect(actualizarSerie(s1!.id, { reps: 8.5 }, base)).rejects.toThrow('Las repeticiones deben ser un número entero')
    await expect(actualizarSerie(s1!.id, { pesoKg: -5 }, base)).rejects.toThrow('El peso va de 0 a 1000 kg')

    expect(await completarSerie(s1!.id, { pesoKg: 60, reps: 10 }, 90, base)).toBe(90)
    expect(await base.series.get(s1!.id)).toMatchObject({ pesoKg: 60, reps: 10, completadaEn: Date.now() })
    expect((await base.entrenamientos.get(e.id))?.descanso).toEqual({ inicio: Date.now(), fin: Date.now() + 90_000 })

    await ajustarDescanso(e.id, 15, base)
    expect((await base.entrenamientos.get(e.id))?.descanso?.fin).toBe(Date.now() + 105_000)
    await ajustarDescanso(e.id, -500, base)
    expect((await base.entrenamientos.get(e.id))?.descanso?.fin).toBe(Date.now())
    await terminarDescanso(e.id, base)
    expect((await base.entrenamientos.get(e.id))?.descanso).toBeUndefined()

    await desmarcarSerie(s1!.id, base)
    expect((await base.series.get(s1!.id))?.completadaEn).toBeUndefined()
    expect((await base.series.get(s1!.id))?.pesoKg).toBe(60)
  })

  it('agrega series copiando la última, las quita renumerando y quita ejercicios', async () => {
    const e = await iniciarEntrenamiento({}, base)
    await agregarEjerciciosASesion(e.id, [hip, remo], base)
    const ultimaHip = (await seriesDe(e.id, base)).filter((s) => s.ejercicioId === hip)[2]!
    await actualizarSerie(ultimaHip.id, { pesoKg: 70, reps: 8 }, base)
    await agregarSerie(e.id, hip, base)
    const hipSeries = (await seriesDe(e.id, base)).filter((s) => s.ejercicioId === hip)
    expect(hipSeries).toHaveLength(4)
    expect(hipSeries[3]).toMatchObject({ orden: 3, pesoKg: 70, reps: 8 })
    expect(hipSeries[3]!.completadaEn).toBeUndefined()

    await quitarSerie(hipSeries[0]!.id, base)
    expect((await seriesDe(e.id, base)).filter((s) => s.ejercicioId === hip).map((s) => s.orden)).toEqual([0, 1, 2])

    await quitarEjercicioDeSesion(e.id, remo, base)
    expect((await seriesDe(e.id, base)).some((s) => s.ejercicioId === remo)).toBe(false)
  })
})

describe('Terminar y descartar', () => {
  it('termina descartando series sin completar y renumerando', async () => {
    const { a } = await rutinaConDias()
    const e = await iniciarEntrenamiento({ diaId: a.id }, base)
    const series = await seriesDe(e.id, base)
    // Hip: 2 de 4 completadas; búlgara: ninguna; plancha: 1.
    const hipS = series.filter((s) => s.ejercicioId === hip)
    await completarSerie(hipS[0]!.id, { pesoKg: 60, reps: 10 }, 0, base)
    await completarSerie(hipS[2]!.id, { pesoKg: 65, reps: 8 }, 0, base)
    await completarSerie(series.find((s) => s.ejercicioId === plancha)!.id, { duracionSeg: 45 }, 0, base)

    const fin = await terminarEntrenamiento(e.id, { notas: '  Buena sesión  ' }, base)
    expect(fin).toMatchObject({ estado: 'terminado', notas: 'Buena sesión' })
    expect(fin.fin).toBeGreaterThanOrEqual(fin.inicio)
    expect(await valores(e.id)).toEqual([[hip, 0, 0], [hip, 0, 1], [plancha, 1, 0]])
    expect(await obtenerEnCurso(base)).toBeUndefined()
    await expect(actualizarSerie(hipS[0]!.id, { reps: 1 }, base)).rejects.toThrow('El entrenamiento ya terminó')
  })

  it('exige al menos una serie completada', async () => {
    const e = await iniciarEntrenamiento({}, base)
    await agregarEjerciciosASesion(e.id, [hip], base)
    const error = await terminarEntrenamiento(e.id, {}, base).catch((x: unknown) => x)
    expect(error).toBeInstanceOf(ErrorEntrenamiento)
    expect((error as Error).message).toBe('Completá al menos una serie o descartá el entrenamiento')
  })

  it('descartar borra el entrenamiento y sus series', async () => {
    const e = await iniciarEntrenamiento({}, base)
    await agregarEjerciciosASesion(e.id, [hip], base)
    await descartarEntrenamiento(e.id, base)
    expect(await base.entrenamientos.count()).toBe(0)
    expect(await base.series.count()).toBe(0)
  })
})

describe('Valores anteriores, resumen y día sugerido', () => {
  it('devuelve las series del último entrenamiento terminado con ese ejercicio', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    for (const [dia, peso] of [[1, 50], [3, 55]] as const) {
      vi.setSystemTime(new Date(2026, 10, dia, 10))
      const e = await iniciarEntrenamiento({}, base)
      await agregarEjerciciosASesion(e.id, [hip], base)
      const s = await seriesDe(e.id, base)
      await completarSerie(s[0]!.id, { pesoKg: peso, reps: 10 }, 0, base)
      await completarSerie(s[1]!.id, { pesoKg: peso, reps: 9 }, 0, base)
      await terminarEntrenamiento(e.id, {}, base)
    }
    vi.setSystemTime(new Date(2026, 10, 5, 10))
    const actual = await iniciarEntrenamiento({}, base)
    await agregarEjerciciosASesion(actual.id, [hip], base)
    await completarSerie((await seriesDe(actual.id, base))[0]!.id, { pesoKg: 100, reps: 1 }, 0, base)

    const anteriores = await seriesAnteriores(hip, actual.id, base)
    expect(anteriores.map((s) => [s.pesoKg, s.reps])).toEqual([[55, 10], [55, 9]])
    expect(await seriesAnteriores(remo, undefined, base)).toEqual([])
  })

  it('calcula duración, series, ejercicios y volumen (sin calentamiento)', () => {
    const e = { id: 'e', titulo: 'x', inicio: 0, fin: 45 * 60_000, estado: 'terminado' as const }
    const s = (pesoKg: number, reps: number, tipo: 'efectiva' | 'calentamiento' = 'efectiva', ejercicioId = 'a') => ({
      id: Math.random().toString(), entrenamientoId: 'e', ejercicioId, ordenEjercicio: 0, orden: 0, tipo, pesoKg, reps, completadaEn: 1,
    })
    expect(calcularResumen(e, [s(60, 10), s(60, 8), s(20, 10, 'calentamiento'), s(10, 12, 'efectiva', 'b')])).toEqual({
      duracionSeg: 2700,
      seriesCompletadas: 4,
      ejercicios: 2,
      volumenKg: 1200,
    })
  })

  it('sugiere el día de la semana, luego el siguiente al último entrenado', async () => {
    const { rutina, a, b } = await rutinaConDias()
    const miercoles = new Date(2026, 10, 25)
    const jueves = new Date(2026, 10, 26)
    expect((await diaSugerido(rutina.id, miercoles, base))?.id).toBe(b.id)
    expect((await diaSugerido(rutina.id, jueves, base))?.id).toBe(a.id)

    const e = await iniciarEntrenamiento({ diaId: a.id }, base)
    await completarSerie((await seriesDe(e.id, base))[0]!.id, { pesoKg: 60, reps: 10 }, 0, base)
    await terminarEntrenamiento(e.id, {}, base)
    expect((await diaSugerido(rutina.id, jueves, base))?.id).toBe(b.id)
  })
})
