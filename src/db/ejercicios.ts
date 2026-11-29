import { z } from 'zod'

import { normalizar } from '../lib/texto'
import { db as baseDefecto, nuevoId, type BaseFit } from './db'
import {
  EQUIPAMIENTOS,
  GRUPOS_MUSCULARES,
  MODOS_REGISTRO,
  MUSCULOS,
  TIPOS_EJERCICIO,
  type Ejercicio,
} from './tipos'

export const esquemaEjercicio = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, { error: 'Escribí un nombre de al menos 2 letras' })
    .max(60, { error: 'El nombre puede tener hasta 60 caracteres' }),
  grupoPrincipal: z.enum(GRUPOS_MUSCULARES, { error: 'Elegí el grupo muscular principal' }),
  musculosSecundarios: z
    .array(z.enum(MUSCULOS))
    .max(6, { error: 'Elegí hasta 6 músculos secundarios' })
    .transform((m) => [...new Set(m)]),
  equipamiento: z.enum(EQUIPAMIENTOS, { error: 'Elegí el equipamiento' }),
  tipo: z.enum(TIPOS_EJERCICIO, { error: 'Elegí el tipo de ejercicio' }),
  registro: z.enum(MODOS_REGISTRO, { error: 'Elegí cómo se registra' }),
  descripcion: z.string().trim().max(500, { error: 'La descripción puede tener hasta 500 caracteres' }),
  consejos: z
    .array(z.string())
    .transform((c) => c.map((x) => x.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(200)).max(8, { error: 'Podés agregar hasta 8 consejos' })),
})

export type DatosEjercicio = z.input<typeof esquemaEjercicio>

/** Datos del formulario: grupo y equipamiento pueden no estar elegidos todavía. */
export type BorradorEjercicio = Omit<DatosEjercicio, 'grupoPrincipal' | 'equipamiento'> & {
  grupoPrincipal: DatosEjercicio['grupoPrincipal'] | null
  equipamiento: DatosEjercicio['equipamiento'] | null
}

/** Error con mensajes por campo, listos para mostrar en el formulario. */
export class ErrorEjercicio extends Error {
  readonly campos: Partial<Record<keyof DatosEjercicio, string>>
  constructor(campos: Partial<Record<keyof DatosEjercicio, string>>) {
    super(Object.values(campos)[0] ?? 'Datos inválidos')
    this.name = 'ErrorEjercicio'
    this.campos = campos
  }
}

function validar(datos: BorradorEjercicio) {
  const r = esquemaEjercicio.safeParse(datos)
  if (r.success) return r.data
  const campos: Partial<Record<keyof DatosEjercicio, string>> = {}
  for (const issue of r.error.issues) {
    const campo = issue.path[0] as keyof DatosEjercicio
    campos[campo] ??= issue.message
  }
  throw new ErrorEjercicio(campos)
}

/** Busca un ejercicio visible con el mismo nombre (sin importar tildes ni mayúsculas). */
export async function buscarDuplicado(
  nombre: string,
  excluirId?: string,
  base: BaseFit = baseDefecto,
): Promise<Ejercicio | undefined> {
  const n = normalizar(nombre)
  return base.ejercicios
    .where('nombreNormalizado')
    .equals(n)
    .filter((e) => !e.archivado && e.id !== excluirId)
    .first()
}

async function asegurarNombreUnico(nombre: string, excluirId: string | undefined, base: BaseFit) {
  const existente = await buscarDuplicado(nombre, excluirId, base)
  if (existente) {
    throw new ErrorEjercicio({
      nombre:
        existente.origen === 'biblioteca'
          ? `"${existente.nombre}" ya está en la biblioteca`
          : `Ya tenés un ejercicio llamado "${existente.nombre}"`,
    })
  }
}

async function obtenerPropio(id: string, base: BaseFit): Promise<Ejercicio> {
  const ejercicio = await base.ejercicios.get(id)
  if (!ejercicio || ejercicio.archivado) throw new Error('El ejercicio no existe')
  if (ejercicio.origen !== 'propio') throw new Error('Los ejercicios de la biblioteca no se pueden modificar')
  return ejercicio
}

export async function crearEjercicioPropio(datos: BorradorEjercicio, base: BaseFit = baseDefecto): Promise<Ejercicio> {
  const validos = validar(datos)
  return base.transaction('rw', base.ejercicios, async () => {
    await asegurarNombreUnico(validos.nombre, undefined, base)
    const ahora = Date.now()
    const ejercicio: Ejercicio = {
      ...validos,
      id: nuevoId(),
      origen: 'propio',
      nombreNormalizado: normalizar(validos.nombre),
      creadoEn: ahora,
      actualizadoEn: ahora,
    }
    await base.ejercicios.add(ejercicio)
    return ejercicio
  })
}

export async function actualizarEjercicioPropio(
  id: string,
  datos: BorradorEjercicio,
  base: BaseFit = baseDefecto,
): Promise<Ejercicio> {
  const validos = validar(datos)
  return base.transaction('rw', base.ejercicios, async () => {
    const actual = await obtenerPropio(id, base)
    await asegurarNombreUnico(validos.nombre, id, base)
    const actualizado: Ejercicio = {
      ...actual,
      ...validos,
      nombreNormalizado: normalizar(validos.nombre),
      actualizadoEn: Date.now(),
    }
    await base.ejercicios.put(actualizado)
    return actualizado
  })
}

/**
 * Elimina un ejercicio propio. Si ya se usa en una rutina o en un
 * entrenamiento, se archiva para conservar el historial.
 */
export async function eliminarEjercicioPropio(
  id: string,
  base: BaseFit = baseDefecto,
): Promise<'eliminado' | 'archivado'> {
  return base.transaction('rw', base.ejercicios, base.ejerciciosDia, base.series, async () => {
    await obtenerPropio(id, base)
    const enUso =
      (await base.ejerciciosDia.where('ejercicioId').equals(id).count()) > 0 ||
      (await base.series.where('ejercicioId').equals(id).count()) > 0
    if (enUso) {
      await base.ejercicios.update(id, { archivado: true, actualizadoEn: Date.now() })
      return 'archivado'
    }
    await base.ejercicios.delete(id)
    return 'eliminado'
  })
}

/** Datos para precargar el formulario a partir de un ejercicio existente. */
export function aDatos(e: Ejercicio): DatosEjercicio {
  return {
    nombre: e.nombre,
    grupoPrincipal: e.grupoPrincipal,
    musculosSecundarios: e.musculosSecundarios,
    equipamiento: e.equipamiento,
    tipo: e.tipo,
    registro: e.registro,
    descripcion: e.descripcion,
    consejos: e.consejos,
  }
}
