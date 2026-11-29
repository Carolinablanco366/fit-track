import { z } from 'zod'

import { db as baseDefecto, nuevoId, type BaseFit } from './db'
import { GRUPOS_MUSCULARES, type DiaRutina, type EjercicioDia, type Rutina } from './tipos'

/* ── Validación ─────────────────────────────────────────────────────────── */

export class ErrorRutina extends Error {
  readonly campos: Record<string, string>
  constructor(campos: Record<string, string>) {
    super(Object.values(campos)[0] ?? 'Datos inválidos')
    this.name = 'ErrorRutina'
    this.campos = campos
  }
}

function validar<T extends z.ZodType>(esquema: T, datos: unknown): z.output<T> {
  const r = esquema.safeParse(datos)
  if (r.success) return r.data
  const campos: Record<string, string> = {}
  for (const issue of r.error.issues) campos[String(issue.path[0] ?? 'general')] ??= issue.message
  throw new ErrorRutina(campos)
}

export const esquemaRutina = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, { error: 'Escribí un nombre de al menos 2 letras' })
    .max(40, { error: 'El nombre puede tener hasta 40 caracteres' }),
  notas: z.string().trim().max(300, { error: 'Las notas pueden tener hasta 300 caracteres' }).optional(),
})
export type DatosRutina = z.input<typeof esquemaRutina>

export const esquemaDia = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: 'Escribí un nombre para el día' })
    .max(40, { error: 'El nombre puede tener hasta 40 caracteres' }),
  grupos: z.array(z.enum(GRUPOS_MUSCULARES)).transform((g) => [...new Set(g)]),
  diasSemana: z
    .array(z.number().int().min(1).max(7))
    .transform((d) => [...new Set(d)].sort((a, b) => a - b))
    .optional(),
})
export type DatosDia = z.input<typeof esquemaDia>

const entero = (min: number, max: number, mensaje: string) =>
  z.number({ error: mensaje }).int({ error: mensaje }).min(min, { error: mensaje }).max(max, { error: mensaje })

export const esquemaPrescripcion = z
  .object({
    series: entero(1, 20, 'Las series van de 1 a 20'),
    repsMin: entero(1, 100, 'Las repeticiones van de 1 a 100').optional(),
    repsMax: entero(1, 100, 'Las repeticiones van de 1 a 100').optional(),
    duracionSeg: entero(5, 600, 'La duración va de 5 a 600 segundos').optional(),
    descansoSeg: entero(0, 600, 'El descanso va de 0 a 10 minutos').optional(),
    notas: z.string().trim().max(200, { error: 'Las notas pueden tener hasta 200 caracteres' }).optional(),
  })
  .refine((p) => p.repsMin === undefined || p.repsMax === undefined || p.repsMin <= p.repsMax, {
    error: 'El mínimo de repeticiones no puede superar al máximo',
    path: ['repsMin'],
  })
export type Prescripcion = z.input<typeof esquemaPrescripcion>

/** Valores con los que se agrega un ejercicio a un día. */
export const PRESCRIPCION_INICIAL = { series: 3, repsMin: 8, repsMax: 12, duracionSeg: 30, descansoSeg: 90 }

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
/** Nombre sugerido para un día nuevo: "Día A", "Día B"… */
export const nombreSugeridoDia = (cantidad: number) => `Día ${LETRAS[cantidad] ?? cantidad + 1}`

/* ── Rutinas ────────────────────────────────────────────────────────────── */

async function obtenerRutina(id: string, base: BaseFit): Promise<Rutina> {
  const rutina = await base.rutinas.get(id)
  if (!rutina || rutina.archivada) throw new Error('La rutina no existe')
  return rutina
}

/** La primera rutina que se crea queda activa automáticamente. */
export async function crearRutina(datos: DatosRutina, base: BaseFit = baseDefecto): Promise<Rutina> {
  const validos = validar(esquemaRutina, datos)
  return base.transaction('rw', base.rutinas, async () => {
    const hayActiva = (await base.rutinas.filter((r) => !!r.activa && !r.archivada).count()) > 0
    const ahora = Date.now()
    const rutina: Rutina = {
      id: nuevoId(),
      nombre: validos.nombre,
      ...(validos.notas ? { notas: validos.notas } : {}),
      activa: !hayActiva,
      creadaEn: ahora,
      actualizadaEn: ahora,
    }
    await base.rutinas.add(rutina)
    return rutina
  })
}

export async function actualizarRutina(id: string, datos: DatosRutina, base: BaseFit = baseDefecto) {
  const validos = validar(esquemaRutina, datos)
  await base.transaction('rw', base.rutinas, async () => {
    await obtenerRutina(id, base)
    await base.rutinas.update(id, { nombre: validos.nombre, notas: validos.notas || undefined, actualizadaEn: Date.now() })
  })
}

export async function activarRutina(id: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.rutinas, async () => {
    await obtenerRutina(id, base)
    await base.rutinas.toCollection().modify((r) => {
      r.activa = r.id === id
    })
  })
}

async function tocarRutina(rutinaId: string, base: BaseFit) {
  await base.rutinas.update(rutinaId, { actualizadaEn: Date.now() })
}

/** Copia la rutina con todos sus días y ejercicios (nuevos IDs). */
export async function duplicarRutina(id: string, base: BaseFit = baseDefecto): Promise<Rutina> {
  return base.transaction('rw', base.rutinas, base.diasRutina, base.ejerciciosDia, async () => {
    const original = await obtenerRutina(id, base)
    const ahora = Date.now()
    const copia: Rutina = {
      ...original,
      id: nuevoId(),
      nombre: `${original.nombre} (copia)`.slice(0, 40),
      activa: false,
      creadaEn: ahora,
      actualizadaEn: ahora,
    }
    await base.rutinas.add(copia)
    const dias = await base.diasRutina.where('rutinaId').equals(id).toArray()
    for (const dia of dias) {
      const nuevoDia: DiaRutina = { ...dia, id: nuevoId(), rutinaId: copia.id }
      await base.diasRutina.add(nuevoDia)
      const ejercicios = await base.ejerciciosDia.where('diaId').equals(dia.id).toArray()
      await base.ejerciciosDia.bulkAdd(ejercicios.map((e) => ({ ...e, id: nuevoId(), diaId: nuevoDia.id })))
    }
    return copia
  })
}

/**
 * Elimina la rutina con sus días y ejercicios. Si ya tiene entrenamientos
 * registrados, se archiva para conservar el historial.
 */
export async function eliminarRutina(id: string, base: BaseFit = baseDefecto): Promise<'eliminada' | 'archivada'> {
  return base.transaction('rw', [base.rutinas, base.diasRutina, base.ejerciciosDia, base.entrenamientos], async () => {
    const rutina = await obtenerRutina(id, base)
    let resultado: 'eliminada' | 'archivada'
    if ((await base.entrenamientos.where('rutinaId').equals(id).count()) > 0) {
      await base.rutinas.update(id, { archivada: true, activa: false, actualizadaEn: Date.now() })
      resultado = 'archivada'
    } else {
      const dias = await base.diasRutina.where('rutinaId').equals(id).primaryKeys()
      await base.ejerciciosDia.where('diaId').anyOf(dias).delete()
      await base.diasRutina.bulkDelete(dias)
      await base.rutinas.delete(id)
      resultado = 'eliminada'
    }
    // Si era la activa, pasa a serlo la editada más recientemente.
    if (rutina.activa) {
      const siguiente = (await base.rutinas.orderBy('actualizadaEn').reverse().toArray()).find((r) => !r.archivada)
      if (siguiente) await base.rutinas.update(siguiente.id, { activa: true })
    }
    return resultado
  })
}

/* ── Días ───────────────────────────────────────────────────────────────── */

async function obtenerDia(id: string, base: BaseFit): Promise<DiaRutina> {
  const dia = await base.diasRutina.get(id)
  if (!dia) throw new Error('El día no existe')
  return dia
}

export async function agregarDia(rutinaId: string, datos: DatosDia, base: BaseFit = baseDefecto): Promise<DiaRutina> {
  const validos = validar(esquemaDia, datos)
  return base.transaction('rw', base.rutinas, base.diasRutina, async () => {
    await obtenerRutina(rutinaId, base)
    const ultimo = await base.diasRutina.where('[rutinaId+orden]').between([rutinaId, -Infinity], [rutinaId, Infinity]).last()
    const dia: DiaRutina = {
      id: nuevoId(),
      rutinaId,
      orden: (ultimo?.orden ?? -1) + 1,
      nombre: validos.nombre,
      grupos: validos.grupos,
      diasSemana: validos.diasSemana ?? [],
    }
    await base.diasRutina.add(dia)
    await tocarRutina(rutinaId, base)
    return dia
  })
}

export async function actualizarDia(id: string, datos: DatosDia, base: BaseFit = baseDefecto) {
  const validos = validar(esquemaDia, datos)
  await base.transaction('rw', base.rutinas, base.diasRutina, async () => {
    const dia = await obtenerDia(id, base)
    await base.diasRutina.update(id, {
      nombre: validos.nombre,
      grupos: validos.grupos,
      diasSemana: validos.diasSemana ?? [],
    })
    await tocarRutina(dia.rutinaId, base)
  })
}

export async function eliminarDia(id: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.rutinas, base.diasRutina, base.ejerciciosDia, async () => {
    const dia = await obtenerDia(id, base)
    await base.ejerciciosDia.where('diaId').equals(id).delete()
    await base.diasRutina.delete(id)
    const restantes = await base.diasRutina.where('rutinaId').equals(dia.rutinaId).sortBy('orden')
    await base.diasRutina.bulkPut(restantes.map((d, i) => ({ ...d, orden: i })))
    await tocarRutina(dia.rutinaId, base)
  })
}

/** Mueve un elemento una posición y renumera el orden de forma consecutiva. */
function mover<T extends { id: string; orden: number }>(lista: T[], id: string, direccion: -1 | 1): T[] | null {
  const ordenada = [...lista].sort((a, b) => a.orden - b.orden)
  const i = ordenada.findIndex((x) => x.id === id)
  const j = i + direccion
  if (i < 0 || j < 0 || j >= ordenada.length) return null
  ;[ordenada[i], ordenada[j]] = [ordenada[j]!, ordenada[i]!]
  return ordenada.map((x, k) => ({ ...x, orden: k }))
}

export async function moverDia(id: string, direccion: -1 | 1, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.rutinas, base.diasRutina, async () => {
    const dia = await obtenerDia(id, base)
    const nuevos = mover(await base.diasRutina.where('rutinaId').equals(dia.rutinaId).toArray(), id, direccion)
    if (nuevos) {
      await base.diasRutina.bulkPut(nuevos)
      await tocarRutina(dia.rutinaId, base)
    }
  })
}

/* ── Ejercicios del día ─────────────────────────────────────────────────── */

/** Agrega ejercicios al final del día. Los que ya están en el día se ignoran. */
export async function agregarEjerciciosAlDia(
  diaId: string,
  ejercicioIds: string[],
  base: BaseFit = baseDefecto,
): Promise<number> {
  return base.transaction('rw', [base.rutinas, base.diasRutina, base.ejerciciosDia, base.ejercicios], async () => {
    const dia = await obtenerDia(diaId, base)
    const actuales = await base.ejerciciosDia.where('diaId').equals(diaId).toArray()
    const yaEstan = new Set(actuales.map((e) => e.ejercicioId))
    let orden = actuales.reduce((m, e) => Math.max(m, e.orden), -1)
    const nuevos: EjercicioDia[] = []
    for (const ejercicioId of new Set(ejercicioIds)) {
      if (yaEstan.has(ejercicioId)) continue
      const ejercicio = await base.ejercicios.get(ejercicioId)
      if (!ejercicio || ejercicio.archivado) continue
      const { series, repsMin, repsMax, duracionSeg, descansoSeg } = PRESCRIPCION_INICIAL
      nuevos.push({
        id: nuevoId(),
        diaId,
        ejercicioId,
        orden: ++orden,
        series,
        descansoSeg,
        ...(ejercicio.registro === 'tiempo' ? { duracionSeg } : { repsMin, repsMax }),
      })
    }
    await base.ejerciciosDia.bulkAdd(nuevos)
    if (nuevos.length) await tocarRutina(dia.rutinaId, base)
    return nuevos.length
  })
}

export async function actualizarPrescripcion(id: string, datos: Prescripcion, base: BaseFit = baseDefecto) {
  const v = validar(esquemaPrescripcion, datos)
  await base.transaction('rw', base.rutinas, base.diasRutina, base.ejerciciosDia, async () => {
    const actual = await base.ejerciciosDia.get(id)
    if (!actual) throw new Error('El ejercicio no está en la rutina')
    await base.ejerciciosDia.put({
      id: actual.id,
      diaId: actual.diaId,
      ejercicioId: actual.ejercicioId,
      orden: actual.orden,
      series: v.series,
      ...(v.repsMin !== undefined ? { repsMin: v.repsMin } : {}),
      ...(v.repsMax !== undefined ? { repsMax: v.repsMax } : {}),
      ...(v.duracionSeg !== undefined ? { duracionSeg: v.duracionSeg } : {}),
      ...(v.descansoSeg !== undefined ? { descansoSeg: v.descansoSeg } : {}),
      ...(v.notas ? { notas: v.notas } : {}),
    })
    const dia = await obtenerDia(actual.diaId, base)
    await tocarRutina(dia.rutinaId, base)
  })
}

export async function quitarEjercicioDelDia(id: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.rutinas, base.diasRutina, base.ejerciciosDia, async () => {
    const actual = await base.ejerciciosDia.get(id)
    if (!actual) return
    await base.ejerciciosDia.delete(id)
    const restantes = await base.ejerciciosDia.where('diaId').equals(actual.diaId).sortBy('orden')
    await base.ejerciciosDia.bulkPut(restantes.map((e, i) => ({ ...e, orden: i })))
    const dia = await obtenerDia(actual.diaId, base)
    await tocarRutina(dia.rutinaId, base)
  })
}

export async function moverEjercicioDelDia(id: string, direccion: -1 | 1, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.rutinas, base.diasRutina, base.ejerciciosDia, async () => {
    const actual = await base.ejerciciosDia.get(id)
    if (!actual) return
    const nuevos = mover(await base.ejerciciosDia.where('diaId').equals(actual.diaId).toArray(), id, direccion)
    if (nuevos) {
      await base.ejerciciosDia.bulkPut(nuevos)
      const dia = await obtenerDia(actual.diaId, base)
      await tocarRutina(dia.rutinaId, base)
    }
  })
}
