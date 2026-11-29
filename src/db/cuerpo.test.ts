import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { eliminarPeso, promedioSemanal, registrarMedidas, registrarPeso, resumenMedidas } from './cuerpo'
import { BaseFit } from './db'
import { guardarHabitos, resumenSemanaHabitos, sumarAgua } from './habitos'
import type { Entrenamiento } from './tipos'

let base: BaseFit
let n = 0
const HOY = new Date(2026, 10, 29, 20)

beforeEach(() => {
  base = new BaseFit(`cuerpo-${++n}`)
})
afterEach(async () => {
  await base.delete()
})

describe('Peso corporal', () => {
  it('uno por día: registrar de nuevo el mismo día lo reemplaza', async () => {
    const a = await registrarPeso({ fecha: '2026-11-28', pesoKg: 62.44 }, base, HOY)
    expect(a.pesoKg).toBe(62.4)
    const b = await registrarPeso({ fecha: '2026-11-28', pesoKg: 62.1 }, base, HOY)
    expect(b.id).toBe(a.id)
    expect(await base.pesosCorporales.count()).toBe(1)
    await eliminarPeso(a.id, base)
    expect(await base.pesosCorporales.count()).toBe(0)
  })

  it('valida rango y fechas futuras', async () => {
    await expect(registrarPeso({ fecha: '2026-11-28', pesoKg: 10 }, base, HOY)).rejects.toThrow('El peso va de 20 a 300 kg')
    await expect(registrarPeso({ fecha: '2026-11-30', pesoKg: 60 }, base, HOY)).rejects.toThrow('No se pueden registrar fechas futuras')
    await expect(registrarPeso({ fecha: '28/11/2026', pesoKg: 60 }, base, HOY)).rejects.toThrow('Indicá una fecha válida')
  })

  it('promedio de los últimos 7 días', () => {
    const r = [
      { id: '1', fecha: '2026-11-20', pesoKg: 70 },
      { id: '2', fecha: '2026-11-23', pesoKg: 62 },
      { id: '3', fecha: '2026-11-26', pesoKg: 63 },
      { id: '4', fecha: '2026-11-29', pesoKg: 61.5 },
    ]
    expect(promedioSemanal(r, '2026-11-29')).toBe(62.2)
    expect(promedioSemanal(r, '2026-11-10')).toBeUndefined()
  })
})

describe('Medidas', () => {
  it('combina medidas del mismo día y resume cambios por zona', async () => {
    await registrarMedidas({ fecha: '2026-10-01', valoresCm: { cintura: 70, gluteos: 96 } }, base, HOY)
    await registrarMedidas({ fecha: '2026-11-28', valoresCm: { cintura: 68.5 } }, base, HOY)
    await registrarMedidas({ fecha: '2026-11-28', valoresCm: { gluteos: 98, muslo: 56 } }, base, HOY)
    expect(await base.medidas.count()).toBe(2)
    const resumen = resumenMedidas(await base.medidas.toArray())
    expect(resumen.map((z) => [z.zona, z.actual, z.cambio])).toEqual([
      ['cintura', 68.5, -1.5],
      ['gluteos', 98, 2],
      ['muslo', 56, undefined],
    ])
    expect(resumen[0]!.puntos).toEqual([
      { fecha: '2026-10-01', valor: 70 },
      { fecha: '2026-11-28', valor: 68.5 },
    ])
  })

  it('exige al menos una medida válida', async () => {
    await expect(registrarMedidas({ fecha: '2026-11-28', valoresCm: {} }, base, HOY)).rejects.toThrow('Completá al menos una medida')
    await expect(registrarMedidas({ fecha: '2026-11-28', valoresCm: { brazo: 5 } }, base, HOY)).rejects.toThrow(
      'Las medidas van de 10 a 300 cm',
    )
  })
})

describe('Hábitos', () => {
  it('guarda por día, suma agua sin bajar de cero y borra campos', async () => {
    await sumarAgua('2026-11-29', 250, base, HOY)
    await sumarAgua('2026-11-29', 250, base, HOY)
    await sumarAgua('2026-11-29', -1000, base, HOY)
    expect((await base.habitos.get('2026-11-29'))?.aguaMl).toBe(0)
    await guardarHabitos('2026-11-29', { suenoHoras: 7.4, energia: 4, nota: ' Bien ' }, base, HOY)
    expect(await base.habitos.get('2026-11-29')).toEqual({ fecha: '2026-11-29', aguaMl: 0, suenoHoras: 7.5, energia: 4, nota: 'Bien' })
    await guardarHabitos('2026-11-29', { energia: undefined, nota: '' }, base, HOY)
    expect(await base.habitos.get('2026-11-29')).toEqual({ fecha: '2026-11-29', aguaMl: 0, suenoHoras: 7.5 })
    await expect(guardarHabitos('2026-11-30', { aguaMl: 500 }, base, HOY)).rejects.toThrow('No se pueden registrar fechas futuras')
  })

  it('toques rápidos de agua no se pierden', async () => {
    await Promise.all(Array.from({ length: 6 }, () => sumarAgua('2026-11-29', 250, base, HOY)))
    expect((await base.habitos.get('2026-11-29'))?.aguaMl).toBe(1500)
  })

  it('resumen semanal con promedios, meta de agua y energía según entrenamiento', () => {
    const ent = (f: string): Entrenamiento => ({ id: f, titulo: 'x', inicio: new Date(`${f}T09:00`).getTime(), estado: 'terminado' })
    const r = resumenSemanaHabitos(
      [
        { fecha: '2026-11-23', aguaMl: 2000, suenoHoras: 7, energia: 5 },
        { fecha: '2026-11-24', aguaMl: 1500, suenoHoras: 8, energia: 3 },
        { fecha: '2026-11-26', aguaMl: 2500, energia: 4 },
        { fecha: '2026-11-17', energia: 2 },
      ],
      [ent('2026-11-23'), ent('2026-11-26')],
      2000,
      HOY,
    )
    expect(r.dias.map((d) => d.fecha)).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'])
    expect(r).toMatchObject({
      promedioAguaMl: 2000,
      promedioSuenoHoras: 7.5,
      promedioEnergia: 4,
      diasMetaAgua: 2,
      energiaConEntrenamiento: 4.5,
      energiaSinEntrenamiento: 2.5,
    })
  })
})
