import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { guardarAjustes } from './ajustes'
import { idBiblioteca, sincronizarBiblioteca } from './biblioteca/sincronizar'
import { registrarMedidas, registrarPeso } from './cuerpo'
import { BaseFit } from './db'
import { crearEjercicioPropio } from './ejercicios'
import { completarSerie, iniciarEntrenamiento, seriesDe, terminarEntrenamiento } from './entrenamientos'
import { guardarHabitos } from './habitos'
import {
  crearRespaldo,
  deshacerImportacion,
  estadoCopia,
  importarRespaldo,
  nombreArchivo,
  obtenerResguardo,
  posponerRecordatorio,
  registrarCopia,
  TABLAS,
  validarRespaldo,
  type Respaldo,
} from './respaldo'
import { agregarDia, agregarEjerciciosAlDia, crearRutina } from './rutinas'

let n = 0
const bases: BaseFit[] = []
const nueva = () => {
  const b = new BaseFit(`respaldo-${++n}`)
  bases.push(b)
  return b
}
afterEach(async () => {
  for (const b of bases.splice(0)) {
    await b.delete()
    await new BaseFit(`${b.name}-resguardo`).delete()
  }
  vi.restoreAllMocks()
})

const HOY = new Date(2026, 10, 29, 20)

/** Llena una base con un poco de todo. */
async function poblar(base: BaseFit, nombreRutina = 'Glúteos') {
  await sincronizarBiblioteca(base)
  const propio = await crearEjercicioPropio(
    { nombre: `Patada con banda ${nombreRutina}`, grupoPrincipal: 'gluteos', musculosSecundarios: [], equipamiento: 'banda', tipo: 'aislamiento', registro: 'reps', descripcion: '', consejos: [] },
    base,
  )
  const rutina = await crearRutina({ nombre: nombreRutina, notas: 'Bloque 1' }, base)
  const dia = await agregarDia(rutina.id, { nombre: 'Día A', grupos: ['gluteos'], diasSemana: [1] }, base)
  await agregarEjerciciosAlDia(dia.id, [idBiblioteca('hip-thrust-barra'), propio.id], base)
  const e = await iniciarEntrenamiento({ diaId: dia.id }, base)
  for (const s of (await seriesDe(e.id, base)).slice(0, 3)) await completarSerie(s.id, { pesoKg: 60, reps: 10 }, 0, base)
  await terminarEntrenamiento(e.id, { notas: 'Bien' }, base)
  await registrarPeso({ fecha: '2026-11-28', pesoKg: 62.4 }, base, HOY)
  await registrarMedidas({ fecha: '2026-11-28', valoresCm: { cintura: 68 } }, base, HOY)
  await guardarHabitos('2026-11-28', { aguaMl: 2000, energia: 4, nota: 'ok' }, base, HOY)
  await guardarAjustes({ objetivoSemanal: { min: 4, max: 6 } }, base)
  return { rutina, propio }
}

const contenido = async (base: BaseFit) => {
  const r = await crearRespaldo(base)
  return r.datos
}

describe('Exportar', () => {
  it('incluye todas las tablas de la base (también las que se agreguen en el futuro)', async () => {
    const base = nueva()
    await base.open()
    expect(base.tables.map((t) => t.name).sort()).toEqual([...TABLAS].sort())
  })

  it('incluye todos los datos, con huella y sin metadatos propios del dispositivo', async () => {
    const base = nueva()
    await poblar(base)
    await registrarCopia(base)
    const r = await crearRespaldo(base, HOY)
    expect(r).toMatchObject({ app: 'fit-by-caro', formato: 1, versionBase: base.verno, exportadoEn: HOY.toISOString() })
    expect(r.huella).toMatch(/^[0-9a-f]{64}$/)
    for (const t of TABLAS) expect(r.datos[t].length, t).toBeGreaterThan(0)
    const claves = (r.datos.meta as Array<{ clave: string }>).map((m) => m.clave)
    expect(claves).toContain('ajustes')
    expect(claves).not.toContain('ultimaCopia')
    expect(nombreArchivo(HOY)).toBe('fit-by-caro-copia-2026-11-29.json')
  })

  it('exportar no modifica nada', async () => {
    const base = nueva()
    await poblar(base)
    const antes = await contenido(base)
    await crearRespaldo(base)
    expect(await contenido(base)).toEqual(antes)
  })
})

describe('Ida y vuelta', () => {
  it('importar en otra base reproduce exactamente todos los datos', async () => {
    const origen = nueva()
    await poblar(origen)
    const texto = JSON.stringify(await crearRespaldo(origen))
    const destino = nueva()
    await sincronizarBiblioteca(destino)
    const v = await validarRespaldo(texto)
    expect(v.valido).toBe(true)
    if (!v.valido) return
    expect(v.resumen).toMatchObject({ entrenamientos: 1, series: 3, ejerciciosPropios: 1, rutinas: 1, pesos: 1, medidas: 1, diasHabitos: 1 })
    await importarRespaldo(v.respaldo, destino)
    expect(await contenido(destino)).toEqual(await contenido(origen))
  })

  it('reemplaza los datos actuales, conserva la fecha de la última copia y permite deshacer', async () => {
    const actual = nueva()
    await poblar(actual, 'Rutina actual')
    await registrarCopia(actual, HOY.getTime())
    const antes = await contenido(actual)

    const otra = nueva()
    await poblar(otra, 'Rutina del archivo')
    const v = await validarRespaldo(JSON.stringify(await crearRespaldo(otra)))
    if (!v.valido) throw new Error('debería ser válido')

    await importarRespaldo(v.respaldo, actual)
    expect((await actual.rutinas.toArray()).map((r) => r.nombre)).toEqual(['Rutina del archivo'])
    expect((await actual.meta.get('ultimaCopia'))?.valor).toBe(HOY.getTime())
    expect(await obtenerResguardo(actual)).not.toBeNull()

    await deshacerImportacion(actual)
    expect(await contenido(actual)).toEqual(antes)
    expect(await obtenerResguardo(actual)).toBeNull()
  })

  it('si la importación falla a mitad de camino, los datos actuales quedan intactos', async () => {
    const actual = nueva()
    await poblar(actual, 'Rutina actual')
    const antes = await contenido(actual)
    const otra = nueva()
    await poblar(otra, 'Otra')
    const v = await validarRespaldo(JSON.stringify(await crearRespaldo(otra)))
    if (!v.valido) throw new Error('debería ser válido')

    // Forzar un error después de haber vaciado varias tablas.
    vi.spyOn(actual.table('pesosCorporales'), 'bulkAdd').mockRejectedValueOnce(new Error('Falla simulada'))
    await expect(importarRespaldo(v.respaldo, actual)).rejects.toThrow('Falla simulada')
    expect(await contenido(actual)).toEqual(antes)
  })
})

describe('Validar', () => {
  let valido: Respaldo
  beforeEach(async () => {
    const base = nueva()
    await poblar(base)
    valido = await crearRespaldo(base)
  })
  const errores = async (texto: string) => {
    const r = await validarRespaldo(texto)
    return r.valido ? [] : r.errores
  }
  const modificar = (cambio: (r: Respaldo) => void) => {
    const copia = structuredClone(valido)
    cambio(copia)
    return JSON.stringify(copia)
  }

  it('rechaza archivos que no son copias de FIT BY CARO', async () => {
    expect(await errores('esto no es json')).toEqual(['El archivo no se puede leer: está dañado o no es una copia de seguridad.'])
    expect(await errores('{"hola": 1}')).toEqual(['El archivo no es una copia de seguridad de FIT BY CARO.'])
    expect(await errores(JSON.stringify(valido).slice(0, 500))).toEqual([
      'El archivo no se puede leer: está dañado o no es una copia de seguridad.',
    ])
  })

  it('rechaza copias de versiones más nuevas', async () => {
    expect(await errores(modificar((r) => (r.formato = 2)))).toEqual([
      'La copia es de una versión más nueva de la app. Actualizá FIT BY CARO e intentá de nuevo.',
    ])
    expect(await errores(modificar((r) => (r.versionBase = 99)))).toHaveLength(1)
  })

  it('detecta contenido dañado o modificado con la huella', async () => {
    const e = await errores(modificar((r) => ((r.datos.pesosCorporales[0] as { pesoKg: number }).pesoKg = 99)))
    expect(e).toEqual(['La copia está dañada o fue modificada: su contenido no coincide con su huella de verificación.'])
  })

  it('detecta tablas faltantes, filas inválidas, repetidas y referencias rotas', async () => {
    expect(await errores(modificar((r) => delete (r.datos as Partial<Respaldo['datos']>).series))).toContain('Faltan los series.')
    expect(await errores(modificar((r) => ((r.datos.entrenamientos[0] as { estado: string }).estado = 'raro')))).toContain(
      'Hay 1 entrenamientos con datos inválidos.',
    )
    expect(await errores(modificar((r) => r.datos.rutinas.push(r.datos.rutinas[0])))).toContain('Hay rutinas repetidos.')
    // Referencia rota con huella recalculada (archivo "bien formado" pero incoherente).
    const roto = structuredClone(valido)
    ;(roto.datos.series[0] as { ejercicioId: string }).ejercicioId = 'no-existe'
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(roto.datos)))
    roto.huella = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
    expect(await errores(JSON.stringify(roto))).toEqual(['Hay 1 series que apuntan a datos que no están en la copia.'])
  })

  it('validar nunca modifica la base', async () => {
    const base = nueva()
    await poblar(base)
    const antes = await contenido(base)
    await validarRespaldo(JSON.stringify(valido))
    await validarRespaldo('basura')
    expect(await contenido(base)).toEqual(antes)
  })
})

describe('Recordatorio de copia', () => {
  const dia = (d: number, h = 10) => new Date(2026, 10, d, h).getTime()

  it('sin datos no recuerda nada; con datos y sin copia, sí', async () => {
    const base = nueva()
    await sincronizarBiblioteca(base)
    expect(await estadoCopia(base, dia(29))).toMatchObject({ pendiente: true, mostrarRecordatorio: false, cadaDias: 7 })
    await registrarPeso({ fecha: '2026-11-28', pesoKg: 62 }, base, HOY)
    expect(await estadoCopia(base, dia(29))).toMatchObject({ pendiente: true, mostrarRecordatorio: true })
  })

  it('cada 7 días, cuenta días de calendario y se puede posponer hasta mañana', async () => {
    const base = nueva()
    await registrarPeso({ fecha: '2026-11-01', pesoKg: 62 }, base, HOY)
    await registrarCopia(base, dia(20, 23))
    expect(await estadoCopia(base, dia(26, 8))).toMatchObject({ dias: 6, pendiente: false, mostrarRecordatorio: false })
    expect(await estadoCopia(base, dia(27, 8))).toMatchObject({ dias: 7, pendiente: true, mostrarRecordatorio: true })
    await posponerRecordatorio(base, dia(27, 9))
    expect((await estadoCopia(base, dia(27, 22))).mostrarRecordatorio).toBe(false)
    expect((await estadoCopia(base, dia(28, 8))).mostrarRecordatorio).toBe(true)
    await registrarCopia(base, dia(28, 9))
    expect(await estadoCopia(base, dia(28, 10))).toMatchObject({ dias: 0, pendiente: false })
  })
})
