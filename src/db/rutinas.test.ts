import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { idBiblioteca, sincronizarBiblioteca } from './biblioteca/sincronizar'
import { BaseFit } from './db'
import {
  activarRutina,
  actualizarDia,
  actualizarPrescripcion,
  agregarDia,
  agregarEjerciciosAlDia,
  crearRutina,
  duplicarRutina,
  eliminarDia,
  eliminarRutina,
  ErrorRutina,
  moverDia,
  moverEjercicioDelDia,
  nombreSugeridoDia,
  quitarEjercicioDelDia,
} from './rutinas'

let base: BaseFit
let n = 0
const hip = idBiblioteca('hip-thrust-barra')
const bulgara = idBiblioteca('sentadilla-bulgara')
const abduccion = idBiblioteca('abduccion-maquina')
const plancha = idBiblioteca('plancha')

beforeEach(async () => {
  base = new BaseFit(`rutinas-${++n}`)
  await sincronizarBiblioteca(base)
})
afterEach(async () => {
  await base.delete()
})

const ordenDia = async (diaId: string) =>
  (await base.ejerciciosDia.where('diaId').equals(diaId).sortBy('orden')).map((e) => [e.ejercicioId, e.orden])

describe('Rutinas', () => {
  it('la primera rutina queda activa y se puede cambiar la activa', async () => {
    const a = await crearRutina({ nombre: 'Fuerza' }, base)
    const b = await crearRutina({ nombre: 'Glúteos 4 días' }, base)
    expect(a.activa).toBe(true)
    expect(b.activa).toBe(false)
    await activarRutina(b.id, base)
    expect((await base.rutinas.get(a.id))?.activa).toBe(false)
    expect((await base.rutinas.get(b.id))?.activa).toBe(true)
  })

  it('valida el nombre con mensajes en español', async () => {
    const e = await crearRutina({ nombre: ' ' }, base).catch((x: unknown) => x)
    expect(e).toBeInstanceOf(ErrorRutina)
    expect((e as ErrorRutina).campos.nombre).toBe('Escribí un nombre de al menos 2 letras')
  })

  it('sugiere nombres de día con letras', () => {
    expect(nombreSugeridoDia(0)).toBe('Día A')
    expect(nombreSugeridoDia(2)).toBe('Día C')
  })
})

describe('Días', () => {
  it('agrega días al final, con grupos y días de la semana ordenados', async () => {
    const r = await crearRutina({ nombre: 'Rutina' }, base)
    const a = await agregarDia(r.id, { nombre: 'Día A', grupos: ['gluteos', 'isquiotibiales', 'gluteos'], diasSemana: [4, 1] }, base)
    const b = await agregarDia(r.id, { nombre: 'Día B', grupos: ['espalda'] }, base)
    expect([a.orden, b.orden]).toEqual([0, 1])
    expect(a.grupos).toEqual(['gluteos', 'isquiotibiales'])
    expect(a.diasSemana).toEqual([1, 4])
    await actualizarDia(b.id, { nombre: 'Día B · Espalda', grupos: ['espalda', 'biceps'], diasSemana: [3] }, base)
    expect(await base.diasRutina.get(b.id)).toMatchObject({ nombre: 'Día B · Espalda', grupos: ['espalda', 'biceps'] })
  })

  it('reordena días y renumera al eliminar, borrando sus ejercicios', async () => {
    const r = await crearRutina({ nombre: 'Rutina' }, base)
    const a = await agregarDia(r.id, { nombre: 'A', grupos: [] }, base)
    const b = await agregarDia(r.id, { nombre: 'B', grupos: [] }, base)
    const c = await agregarDia(r.id, { nombre: 'C', grupos: [] }, base)
    await moverDia(c.id, -1, base)
    await moverDia(a.id, -1, base) // ya es el primero: no cambia
    const nombres = async () => (await base.diasRutina.where('rutinaId').equals(r.id).sortBy('orden')).map((d) => d.nombre)
    expect(await nombres()).toEqual(['A', 'C', 'B'])

    await agregarEjerciciosAlDia(c.id, [hip], base)
    await eliminarDia(c.id, base)
    expect(await nombres()).toEqual(['A', 'B'])
    expect((await base.diasRutina.get(b.id))?.orden).toBe(1)
    expect(await base.ejerciciosDia.where('diaId').equals(c.id).count()).toBe(0)
  })
})

describe('Ejercicios del día', () => {
  it('agrega con valores iniciales según el tipo de registro y sin repetir', async () => {
    const r = await crearRutina({ nombre: 'Rutina' }, base)
    const d = await agregarDia(r.id, { nombre: 'A', grupos: ['gluteos'] }, base)
    expect(await agregarEjerciciosAlDia(d.id, [hip, bulgara, hip, plancha, 'no-existe'], base)).toBe(3)
    expect(await agregarEjerciciosAlDia(d.id, [hip, abduccion], base)).toBe(1)
    expect(await ordenDia(d.id)).toEqual([[hip, 0], [bulgara, 1], [plancha, 2], [abduccion, 3]])

    const items = await base.ejerciciosDia.where('diaId').equals(d.id).toArray()
    expect(items.find((e) => e.ejercicioId === hip)).toMatchObject({ series: 3, repsMin: 8, repsMax: 12, descansoSeg: 90 })
    const p = items.find((e) => e.ejercicioId === plancha)
    expect(p).toMatchObject({ series: 3, duracionSeg: 30 })
    expect(p?.repsMin).toBeUndefined()
  })

  it('actualiza series, repeticiones, descanso y notas con validación', async () => {
    const r = await crearRutina({ nombre: 'Rutina' }, base)
    const d = await agregarDia(r.id, { nombre: 'A', grupos: [] }, base)
    await agregarEjerciciosAlDia(d.id, [hip], base)
    const [item] = await base.ejerciciosDia.toArray()
    await actualizarPrescripcion(item!.id, { series: 4, repsMin: 6, repsMax: 8, descansoSeg: 120, notas: ' Pausa arriba ' }, base)
    expect(await base.ejerciciosDia.get(item!.id)).toMatchObject({ series: 4, repsMin: 6, repsMax: 8, descansoSeg: 120, notas: 'Pausa arriba' })

    await expect(actualizarPrescripcion(item!.id, { series: 3, repsMin: 12, repsMax: 8 }, base)).rejects.toThrow(
      'El mínimo de repeticiones no puede superar al máximo',
    )
    await expect(actualizarPrescripcion(item!.id, { series: 0 }, base)).rejects.toThrow('Las series van de 1 a 20')
  })

  it('reordena y quita ejercicios manteniendo el orden consecutivo', async () => {
    const r = await crearRutina({ nombre: 'Rutina' }, base)
    const d = await agregarDia(r.id, { nombre: 'A', grupos: [] }, base)
    await agregarEjerciciosAlDia(d.id, [hip, bulgara, abduccion], base)
    const idDe = async (ej: string) => (await base.ejerciciosDia.where('ejercicioId').equals(ej).first())!.id
    await moverEjercicioDelDia(await idDe(abduccion), -1, base)
    expect(await ordenDia(d.id)).toEqual([[hip, 0], [abduccion, 1], [bulgara, 2]])
    await quitarEjercicioDelDia(await idDe(hip), base)
    expect(await ordenDia(d.id)).toEqual([[abduccion, 0], [bulgara, 1]])
  })
})

describe('Duplicar y eliminar rutinas', () => {
  it('duplica la rutina completa con nuevos IDs, sin afectar la original', async () => {
    const r = await crearRutina({ nombre: 'Glúteos', notas: 'Bloque 1' }, base)
    const d = await agregarDia(r.id, { nombre: 'A', grupos: ['gluteos'] }, base)
    await agregarEjerciciosAlDia(d.id, [hip, bulgara], base)
    const copia = await duplicarRutina(r.id, base)
    expect(copia).toMatchObject({ nombre: 'Glúteos (copia)', notas: 'Bloque 1', activa: false })
    const diasCopia = await base.diasRutina.where('rutinaId').equals(copia.id).toArray()
    expect(diasCopia).toHaveLength(1)
    expect(diasCopia[0]!.id).not.toBe(d.id)
    expect(await ordenDia(diasCopia[0]!.id)).toEqual([[hip, 0], [bulgara, 1]])
    expect(await base.ejerciciosDia.count()).toBe(4)
  })

  it('elimina en cascada y pasa la activa a otra rutina', async () => {
    const a = await crearRutina({ nombre: 'Rutina A' }, base)
    const b = await crearRutina({ nombre: 'Rutina B' }, base)
    const d = await agregarDia(a.id, { nombre: 'Día', grupos: [] }, base)
    await agregarEjerciciosAlDia(d.id, [hip], base)
    expect(await eliminarRutina(a.id, base)).toBe('eliminada')
    expect(await base.rutinas.get(a.id)).toBeUndefined()
    expect(await base.diasRutina.count()).toBe(0)
    expect(await base.ejerciciosDia.count()).toBe(0)
    expect((await base.rutinas.get(b.id))?.activa).toBe(true)
  })

  it('archiva una rutina con entrenamientos para conservar el historial', async () => {
    const r = await crearRutina({ nombre: 'Con historial' }, base)
    await base.entrenamientos.add({ id: 'e1', titulo: 'Día A', inicio: Date.now(), estado: 'terminado', rutinaId: r.id })
    expect(await eliminarRutina(r.id, base)).toBe('archivada')
    expect(await base.rutinas.get(r.id)).toMatchObject({ archivada: true, activa: false })
    await expect(agregarDia(r.id, { nombre: 'X', grupos: [] }, base)).rejects.toThrow('La rutina no existe')
  })
})
