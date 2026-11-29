import { normalizar } from '../../lib/texto'
import { db as baseDefecto, type BaseFit } from '../db'
import type { Ejercicio } from '../tipos'
import { BIBLIOTECA, VERSION_BIBLIOTECA, type EjercicioBiblioteca } from './ejercicios'

const CLAVE_VERSION = 'versionBiblioteca'

export const idBiblioteca = (clave: string) => `bib-${clave}`

export type ResultadoSincronizacion = {
  actualizada: boolean
  agregados: number
  actualizados: number
  retirados: number
  /** Ejercicios de la biblioteca omitidos porque ya existe uno propio con el mismo nombre. */
  omitidos: number
}

/**
 * Lleva la biblioteca inicial a la versión actual.
 *
 * - Es idempotente: si la versión guardada coincide, no hace nada.
 * - Nunca modifica ni elimina ejercicios propios.
 * - Los ejercicios de la biblioteca se identifican por su clave estable, así
 *   que actualizar textos no genera duplicados.
 * - Si ya existe un ejercicio propio con el mismo nombre, no se agrega el de
 *   la biblioteca (se respeta el de la usuaria).
 * - Los ejercicios retirados de la biblioteca se archivan, no se borran,
 *   para no romper el historial.
 */
export async function sincronizarBiblioteca(
  base: BaseFit = baseDefecto,
  biblioteca: EjercicioBiblioteca[] = BIBLIOTECA,
  version: number = VERSION_BIBLIOTECA,
): Promise<ResultadoSincronizacion> {
  return base.transaction('rw', base.ejercicios, base.meta, async () => {
    const resultado: ResultadoSincronizacion = {
      actualizada: false,
      agregados: 0,
      actualizados: 0,
      retirados: 0,
      omitidos: 0,
    }

    const guardada = await base.meta.get(CLAVE_VERSION)
    if (guardada?.valor === version) return resultado

    const existentes = await base.ejercicios.toArray()
    const porClave = new Map(
      existentes.filter((e) => e.origen === 'biblioteca' && e.claveBiblioteca).map((e) => [e.claveBiblioteca!, e]),
    )
    const nombresPropios = new Set(
      existentes.filter((e) => e.origen === 'propio' && !e.archivado).map((e) => e.nombreNormalizado),
    )

    const ahora = Date.now()
    const aGuardar: Ejercicio[] = []
    const clavesVigentes = new Set<string>()

    for (const { clave, ...contenido } of biblioteca) {
      clavesVigentes.add(clave)
      const previo = porClave.get(clave)
      const nombreNormalizado = normalizar(contenido.nombre)

      if (nombresPropios.has(nombreNormalizado)) {
        resultado.omitidos++
        continue
      }

      aGuardar.push({
        ...contenido,
        id: previo?.id ?? idBiblioteca(clave),
        origen: 'biblioteca',
        claveBiblioteca: clave,
        nombreNormalizado,
        archivado: false,
        creadoEn: previo?.creadoEn ?? ahora,
        actualizadoEn: ahora,
      })
      if (previo) resultado.actualizados++
      else resultado.agregados++
    }

    for (const [clave, previo] of porClave) {
      if (!clavesVigentes.has(clave) && !previo.archivado) {
        aGuardar.push({ ...previo, archivado: true, actualizadoEn: ahora })
        resultado.retirados++
      }
    }

    await base.ejercicios.bulkPut(aGuardar)
    await base.meta.put({ clave: CLAVE_VERSION, valor: version })
    resultado.actualizada = true
    return resultado
  })
}
