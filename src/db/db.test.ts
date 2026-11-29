import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { normalizar } from '../lib/texto'
import { BIBLIOTECA, VERSION_BIBLIOTECA, type EjercicioBiblioteca } from './biblioteca/ejercicios'
import { idBiblioteca, sincronizarBiblioteca } from './biblioteca/sincronizar'
import { BaseFit } from './db'
import {
  actualizarEjercicioPropio,
  buscarDuplicado,
  crearEjercicioPropio,
  eliminarEjercicioPropio,
  ErrorEjercicio,
  type DatosEjercicio,
} from './ejercicios'
import { EQUIPAMIENTOS, GRUPOS_MUSCULARES, MUSCULOS } from './tipos'

let base: BaseFit
let contador = 0

beforeEach(async () => {
  base = new BaseFit(`test-${++contador}`)
  await base.open()
})

afterEach(async () => {
  await base.delete()
})

const datos = (extra: Partial<DatosEjercicio> = {}): DatosEjercicio => ({
  nombre: 'Patada de glúteo con banda',
  grupoPrincipal: 'gluteos',
  musculosSecundarios: ['isquiotibiales'],
  equipamiento: 'banda',
  tipo: 'aislamiento',
  registro: 'reps',
  descripcion: 'En cuadrupedia, extendé la cadera contra la banda.',
  consejos: ['Abdomen firme', '  ', 'Sin arquear la espalda'],
  ...extra,
})

describe('Biblioteca inicial', () => {
  it('tiene alrededor de 80 ejercicios completos y en español', () => {
    expect(BIBLIOTECA.length).toBeGreaterThanOrEqual(78)
    for (const e of BIBLIOTECA) {
      expect(e.nombre.length, e.clave).toBeGreaterThan(3)
      expect(e.descripcion.length, e.clave).toBeGreaterThan(40)
      expect(e.consejos.length, e.clave).toBeGreaterThan(0)
      expect(GRUPOS_MUSCULARES).toContain(e.grupoPrincipal)
      expect(EQUIPAMIENTOS).toContain(e.equipamiento)
      for (const m of e.musculosSecundarios) expect(MUSCULOS).toContain(m)
    }
  })

  it('no tiene claves ni nombres repetidos', () => {
    const claves = BIBLIOTECA.map((e) => e.clave)
    const nombres = BIBLIOTECA.map((e) => normalizar(e.nombre))
    expect(new Set(claves).size).toBe(claves.length)
    expect(new Set(nombres).size).toBe(nombres.length)
  })

  it('cubre todos los grupos y da prioridad a glúteos y piernas', () => {
    const porGrupo = (g: string) => BIBLIOTECA.filter((e) => e.grupoPrincipal === g).length
    for (const g of GRUPOS_MUSCULARES) expect(porGrupo(g), g).toBeGreaterThanOrEqual(3)
    expect(porGrupo('gluteos')).toBeGreaterThanOrEqual(12)
    const piernas = ['gluteos', 'cuadriceps', 'isquiotibiales', 'aductores', 'abductores', 'gemelos']
    const totalPiernas = BIBLIOTECA.filter((e) => piernas.includes(e.grupoPrincipal)).length
    expect(totalPiernas / BIBLIOTECA.length).toBeGreaterThan(0.45)
    for (const nombre of ['hip thrust', 'puente de gluteos', 'patada de gluteo', 'abduccion', 'peso muerto rumano']) {
      expect(BIBLIOTECA.some((e) => normalizar(e.nombre).includes(nombre)), nombre).toBe(true)
    }
  })
})

describe('Sincronización de la biblioteca', () => {
  it('carga la biblioteca una sola vez (idempotente)', async () => {
    const r1 = await sincronizarBiblioteca(base)
    expect(r1.agregados).toBe(BIBLIOTECA.length)
    const r2 = await sincronizarBiblioteca(base)
    expect(r2.actualizada).toBe(false)
    expect(await base.ejercicios.count()).toBe(BIBLIOTECA.length)
  })

  it('al actualizar la versión conserva los propios, actualiza textos y no duplica', async () => {
    await sincronizarBiblioteca(base)
    const propio = await crearEjercicioPropio(datos(), base)

    const nueva: EjercicioBiblioteca[] = BIBLIOTECA.map((e) =>
      e.clave === 'hip-thrust-barra' ? { ...e, descripcion: 'Descripción mejorada del hip thrust con barra.' } : e,
    )
    nueva.push({ ...BIBLIOTECA[0]!, clave: 'nuevo-ejercicio', nombre: 'Ejercicio nuevo de la biblioteca' })

    const r = await sincronizarBiblioteca(base, nueva, VERSION_BIBLIOTECA + 1)
    expect(r).toMatchObject({ actualizada: true, agregados: 1, actualizados: BIBLIOTECA.length })
    expect(await base.ejercicios.count()).toBe(BIBLIOTECA.length + 2)
    expect((await base.ejercicios.get(idBiblioteca('hip-thrust-barra')))?.descripcion).toBe(
      'Descripción mejorada del hip thrust con barra.',
    )
    expect(await base.ejercicios.get(propio.id)).toEqual(propio)
  })

  it('no agrega un ejercicio de la biblioteca si ya existe uno propio con ese nombre', async () => {
    await sincronizarBiblioteca(base)
    await crearEjercicioPropio(datos({ nombre: 'Patada de burro' }), base)
    const nueva = [...BIBLIOTECA, { ...BIBLIOTECA[0]!, clave: 'patada-burro', nombre: 'Patada de BURRO' }]
    const r = await sincronizarBiblioteca(base, nueva, VERSION_BIBLIOTECA + 1)
    expect(r.omitidos).toBe(1)
    expect(await base.ejercicios.where('nombreNormalizado').equals('patada de burro').count()).toBe(1)
  })

  it('archiva (no borra) los ejercicios retirados de la biblioteca', async () => {
    await sincronizarBiblioteca(base)
    const sinCrunch = BIBLIOTECA.filter((e) => e.clave !== 'crunch')
    const r = await sincronizarBiblioteca(base, sinCrunch, VERSION_BIBLIOTECA + 1)
    expect(r.retirados).toBe(1)
    expect((await base.ejercicios.get(idBiblioteca('crunch')))?.archivado).toBe(true)
  })
})

describe('Ejercicios propios (CRUD)', () => {
  beforeEach(async () => {
    await sincronizarBiblioteca(base)
  })

  it('crea un ejercicio propio limpiando los datos', async () => {
    const e = await crearEjercicioPropio(datos({ nombre: '  Patada de glúteo con banda  ' }), base)
    expect(e.origen).toBe('propio')
    expect(e.nombre).toBe('Patada de glúteo con banda')
    expect(e.consejos).toEqual(['Abdomen firme', 'Sin arquear la espalda'])
    expect(await base.ejercicios.get(e.id)).toEqual(e)
  })

  it('rechaza duplicados sin importar tildes ni mayúsculas', async () => {
    await expect(crearEjercicioPropio(datos({ nombre: 'HIP THRUST CON BARRA' }), base)).rejects.toThrow(
      'ya está en la biblioteca',
    )
    await crearEjercicioPropio(datos(), base)
    await expect(crearEjercicioPropio(datos({ nombre: 'patada de gluteo con banda' }), base)).rejects.toThrow(
      'Ya tenés un ejercicio',
    )
  })

  it('valida los campos con mensajes en español', async () => {
    const error = await crearEjercicioPropio(datos({ nombre: 'a' }), base).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ErrorEjercicio)
    expect((error as ErrorEjercicio).campos.nombre).toBe('Escribí un nombre de al menos 2 letras')
  })

  it('edita un ejercicio propio y permite mantener su propio nombre', async () => {
    const e = await crearEjercicioPropio(datos(), base)
    const editado = await actualizarEjercicioPropio(e.id, datos({ equipamiento: 'polea', descripcion: 'Nueva' }), base)
    expect(editado).toMatchObject({ id: e.id, equipamiento: 'polea', descripcion: 'Nueva', creadoEn: e.creadoEn })
    await expect(actualizarEjercicioPropio(e.id, datos({ nombre: 'Plancha frontal' }), base)).rejects.toThrow(
      'ya está en la biblioteca',
    )
  })

  it('no permite editar ni eliminar ejercicios de la biblioteca', async () => {
    const id = idBiblioteca('hip-thrust-barra')
    await expect(actualizarEjercicioPropio(id, datos(), base)).rejects.toThrow('no se pueden modificar')
    await expect(eliminarEjercicioPropio(id, base)).rejects.toThrow('no se pueden modificar')
    expect(await base.ejercicios.get(id)).toBeDefined()
  })

  it('elimina un ejercicio sin uso y archiva uno usado en una rutina', async () => {
    const libre = await crearEjercicioPropio(datos(), base)
    expect(await eliminarEjercicioPropio(libre.id, base)).toBe('eliminado')
    expect(await base.ejercicios.get(libre.id)).toBeUndefined()

    const usado = await crearEjercicioPropio(datos({ nombre: 'Otro ejercicio' }), base)
    await base.ejerciciosDia.add({ id: 'x', diaId: 'd', ejercicioId: usado.id, orden: 0, series: 3 })
    expect(await eliminarEjercicioPropio(usado.id, base)).toBe('archivado')
    expect((await base.ejercicios.get(usado.id))?.archivado).toBe(true)
    // Un archivado no bloquea volver a crear ese nombre.
    expect(await buscarDuplicado('Otro ejercicio', undefined, base)).toBeUndefined()
  })
})

describe('Persistencia', () => {
  it('los datos siguen ahí al cerrar y volver a abrir la base', async () => {
    await sincronizarBiblioteca(base)
    const e = await crearEjercicioPropio(datos(), base)
    const nombre = base.name
    base.close()

    const reabierta = new BaseFit(nombre)
    await reabierta.open()
    expect(await reabierta.ejercicios.get(e.id)).toEqual(e)
    expect(await reabierta.ejercicios.count()).toBe(BIBLIOTECA.length + 1)
    reabierta.close()
    base = reabierta
  })
})
