import Dexie, { type Table } from 'dexie'
import { z } from 'zod'

import { obtenerAjustes } from './ajustes'
import { sincronizarBiblioteca } from './biblioteca/sincronizar'
import { db as baseDefecto, type BaseFit } from './db'
import { EQUIPAMIENTOS, GRUPOS_MUSCULARES, MODOS_REGISTRO, TIPOS_EJERCICIO, type Meta } from './tipos'

/**
 * Copia de seguridad.
 *
 * Garantías:
 * - Exportar solo lee: nunca modifica ni borra.
 * - Importar exige un archivo válido (formato, versión, estructura, huella
 *   SHA-256 y referencias entre datos) y reemplaza todo en UNA transacción:
 *   si algo falla, los datos actuales quedan intactos.
 * - Antes de reemplazar se guarda un resguardo de los datos actuales en una
 *   base aparte, que permite deshacer la importación.
 */

export const APP_RESPALDO = 'fit-by-caro'
export const FORMATO_RESPALDO = 1
/** Tamaño máximo de archivo aceptado (protege contra archivos equivocados). */
export const TAMANO_MAXIMO = 50 * 1024 * 1024

/** Metadatos propios del dispositivo: no viajan en la copia ni se pisan al importar. */
const META_LOCAL = new Set(['ultimaCopia', 'recordatorioPospuesto', 'guiaInstalacionOculta'])

/** Tablas en el orden en que se exportan (todas las de la base). */
export const TABLAS = [
  'ejercicios',
  'rutinas',
  'diasRutina',
  'ejerciciosDia',
  'entrenamientos',
  'series',
  'pesosCorporales',
  'medidas',
  'habitos',
  'meta',
] as const
export type NombreTabla = (typeof TABLAS)[number]

export type Respaldo = {
  app: typeof APP_RESPALDO
  formato: number
  versionApp: string
  versionBase: number
  exportadoEn: string
  /** SHA-256 de `JSON.stringify(datos)`: detecta archivos dañados o modificados. */
  huella: string
  datos: Record<NombreTabla, unknown[]>
}

/* ── Utilidades ─────────────────────────────────────────────────────────── */

async function sha256(texto: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function tabla(base: BaseFit, nombre: NombreTabla): Table {
  return base.table(nombre)
}

async function leerTodo(base: BaseFit): Promise<Record<NombreTabla, unknown[]>> {
  const datos = {} as Record<NombreTabla, unknown[]>
  await base.transaction('r', TABLAS.map((t) => tabla(base, t)), async () => {
    for (const t of TABLAS) {
      const filas = await tabla(base, t).toArray()
      datos[t] = t === 'meta' ? (filas as Meta[]).filter((m) => !META_LOCAL.has(m.clave)) : filas
    }
  })
  return datos
}

/* ── Exportar ───────────────────────────────────────────────────────────── */

export async function crearRespaldo(base: BaseFit = baseDefecto, ahora = new Date()): Promise<Respaldo> {
  const datos = await leerTodo(base)
  return {
    app: APP_RESPALDO,
    formato: FORMATO_RESPALDO,
    versionApp: __APP_VERSION__,
    versionBase: base.verno,
    exportadoEn: ahora.toISOString(),
    huella: await sha256(JSON.stringify(datos)),
    datos,
  }
}

export function nombreArchivo(fecha = new Date()): string {
  const d = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`
  return `fit-by-caro-copia-${d}.json`
}

/* ── Resumen (vista previa y comparación) ───────────────────────────────── */

export type ResumenDatos = {
  entrenamientos: number
  series: number
  ejerciciosPropios: number
  rutinas: number
  pesos: number
  medidas: number
  diasHabitos: number
  primerEntrenamiento?: number
  ultimoEntrenamiento?: number
}

type Fila = Record<string, unknown>

export function resumirDatos(datos: Record<NombreTabla, unknown[]>): ResumenDatos {
  const ent = (datos.entrenamientos as Fila[]).filter((e) => e.estado === 'terminado')
  const inicios = ent.map((e) => e.inicio as number).sort((a, b) => a - b)
  return {
    entrenamientos: ent.length,
    series: (datos.series as Fila[]).filter((s) => s.completadaEn !== undefined).length,
    ejerciciosPropios: (datos.ejercicios as Fila[]).filter((e) => e.origen === 'propio' && !e.archivado).length,
    rutinas: (datos.rutinas as Fila[]).filter((r) => !r.archivada).length,
    pesos: datos.pesosCorporales.length,
    medidas: datos.medidas.length,
    diasHabitos: datos.habitos.length,
    ...(inicios.length ? { primerEntrenamiento: inicios[0], ultimoEntrenamiento: inicios.at(-1) } : {}),
  }
}

export async function resumenActual(base: BaseFit = baseDefecto): Promise<ResumenDatos> {
  return resumirDatos(await leerTodo(base))
}

/** Hay algo que valga la pena respaldar. */
export async function hayDatos(base: BaseFit = baseDefecto): Promise<boolean> {
  const r = await resumenActual(base)
  const rutinasTotales = await base.rutinas.count()
  return r.entrenamientos + r.ejerciciosPropios + rutinasTotales + r.pesos + r.medidas + r.diasHabitos > 0
}

/* ── Validar ────────────────────────────────────────────────────────────── */

const id = z.string().min(1)
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const numero = z.number().finite()

const ESQUEMAS: Record<NombreTabla, z.ZodType> = {
  ejercicios: z.looseObject({
    id,
    origen: z.enum(['biblioteca', 'propio']),
    nombre: z.string().min(1),
    nombreNormalizado: z.string(),
    grupoPrincipal: z.enum(GRUPOS_MUSCULARES),
    musculosSecundarios: z.array(z.string()),
    equipamiento: z.enum(EQUIPAMIENTOS),
    tipo: z.enum(TIPOS_EJERCICIO),
    registro: z.enum(MODOS_REGISTRO),
    descripcion: z.string(),
    consejos: z.array(z.string()),
    creadoEn: numero,
    actualizadoEn: numero,
  }),
  rutinas: z.looseObject({ id, nombre: z.string().min(1), creadaEn: numero, actualizadaEn: numero }),
  diasRutina: z.looseObject({ id, rutinaId: id, nombre: z.string(), orden: numero, grupos: z.array(z.enum(GRUPOS_MUSCULARES)) }),
  ejerciciosDia: z.looseObject({ id, diaId: id, ejercicioId: id, orden: numero, series: numero }),
  entrenamientos: z.looseObject({ id, titulo: z.string(), inicio: numero, estado: z.enum(['en-curso', 'terminado']) }),
  series: z.looseObject({
    id,
    entrenamientoId: id,
    ejercicioId: id,
    ordenEjercicio: numero,
    orden: numero,
    tipo: z.enum(['calentamiento', 'efectiva']),
    pesoKg: numero.optional(),
    reps: numero.optional(),
    duracionSeg: numero.optional(),
  }),
  pesosCorporales: z.looseObject({ id, fecha, pesoKg: numero.positive() }),
  medidas: z.looseObject({ id, fecha, valoresCm: z.record(z.string(), numero) }),
  habitos: z.looseObject({ fecha }),
  meta: z.looseObject({ clave: z.string().min(1), valor: z.unknown() }),
}

const NOMBRE_TABLA: Record<NombreTabla, string> = {
  ejercicios: 'ejercicios',
  rutinas: 'rutinas',
  diasRutina: 'días de rutina',
  ejerciciosDia: 'ejercicios de rutina',
  entrenamientos: 'entrenamientos',
  series: 'series',
  pesosCorporales: 'registros de peso',
  medidas: 'medidas',
  habitos: 'hábitos',
  meta: 'configuración',
}

export type ResultadoValidacion =
  | { valido: true; respaldo: Respaldo; resumen: ResumenDatos }
  | { valido: false; errores: string[] }

const invalido = (...errores: string[]): ResultadoValidacion => ({ valido: false, errores })

/** Revisa el archivo completo antes de permitir importarlo. Nunca toca la base. */
export async function validarRespaldo(texto: string, versionBaseActual = baseDefecto.verno): Promise<ResultadoValidacion> {
  if (texto.length > TAMANO_MAXIMO) return invalido('El archivo es demasiado grande para ser una copia de FIT BY CARO.')

  let json: unknown
  try {
    json = JSON.parse(texto)
  } catch {
    return invalido('El archivo no se puede leer: está dañado o no es una copia de seguridad.')
  }
  if (typeof json !== 'object' || json === null) return invalido('El archivo no es una copia de seguridad de FIT BY CARO.')
  const r = json as Partial<Respaldo>
  if (r.app !== APP_RESPALDO) return invalido('El archivo no es una copia de seguridad de FIT BY CARO.')
  if (typeof r.formato !== 'number' || r.formato > FORMATO_RESPALDO) {
    return invalido('La copia es de una versión más nueva de la app. Actualizá FIT BY CARO e intentá de nuevo.')
  }
  if (typeof r.versionBase !== 'number' || r.versionBase > versionBaseActual) {
    return invalido('La copia es de una versión más nueva de la app. Actualizá FIT BY CARO e intentá de nuevo.')
  }
  if (typeof r.exportadoEn !== 'string' || Number.isNaN(Date.parse(r.exportadoEn))) {
    return invalido('La copia no tiene una fecha válida.')
  }
  if (typeof r.datos !== 'object' || r.datos === null) return invalido('La copia no contiene datos.')

  const errores: string[] = []
  for (const t of TABLAS) {
    const filas = (r.datos as Record<string, unknown>)[t]
    if (!Array.isArray(filas)) {
      errores.push(`Faltan los ${NOMBRE_TABLA[t]}.`)
      continue
    }
    const malas = filas.filter((f) => !ESQUEMAS[t].safeParse(f).success).length
    if (malas) errores.push(`Hay ${malas} ${NOMBRE_TABLA[t]} con datos inválidos.`)
    const clave = t === 'habitos' ? 'fecha' : t === 'meta' ? 'clave' : 'id'
    const claves = filas.map((f) => (f as Fila)?.[clave])
    if (new Set(claves).size !== claves.length) errores.push(`Hay ${NOMBRE_TABLA[t]} repetidos.`)
  }
  if (errores.length) return invalido(...errores)

  if (typeof r.huella !== 'string' || (await sha256(JSON.stringify(r.datos))) !== r.huella) {
    return invalido('La copia está dañada o fue modificada: su contenido no coincide con su huella de verificación.')
  }

  // Referencias entre datos.
  const d = r.datos as Record<NombreTabla, Fila[]>
  const ids = (t: NombreTabla) => new Set(d[t].map((f) => f.id))
  const ejercicios = ids('ejercicios')
  const entrenamientos = ids('entrenamientos')
  const rutinas = ids('rutinas')
  const dias = ids('diasRutina')
  const huerfanas = (t: NombreTabla, campo: string, validos: Set<unknown>) =>
    d[t].filter((f) => !validos.has(f[campo])).length
  const referencias: Array<[NombreTabla, string, Set<unknown>]> = [
    ['series', 'entrenamientoId', entrenamientos],
    ['series', 'ejercicioId', ejercicios],
    ['ejerciciosDia', 'diaId', dias],
    ['ejerciciosDia', 'ejercicioId', ejercicios],
    ['diasRutina', 'rutinaId', rutinas],
  ]
  for (const [t, campo, validos] of referencias) {
    const n = huerfanas(t, campo, validos)
    if (n) errores.push(`Hay ${n} ${NOMBRE_TABLA[t]} que apuntan a datos que no están en la copia.`)
  }
  if (d.entrenamientos.filter((e) => e.estado === 'en-curso').length > 1) {
    errores.push('La copia tiene más de un entrenamiento en curso.')
  }
  if (errores.length) return invalido(...errores)

  const respaldo = r as Respaldo
  return { valido: true, respaldo, resumen: resumirDatos(respaldo.datos) }
}

/* ── Resguardo previo a importar (base aparte) ──────────────────────────── */

class BaseResguardo extends Dexie {
  declare copias: Table<{ id: string; creadoEn: number; contenido: string }, string>
  constructor(nombre: string) {
    super(nombre)
    this.version(1).stores({ copias: 'id' })
  }
}

const resguardoDe = (base: BaseFit) => new BaseResguardo(`${base.name}-resguardo`)

export async function obtenerResguardo(base: BaseFit = baseDefecto): Promise<{ creadoEn: number } | null> {
  const r = resguardoDe(base)
  try {
    const copia = await r.copias.get('previa')
    return copia ? { creadoEn: copia.creadoEn } : null
  } finally {
    r.close()
  }
}

/* ── Importar ───────────────────────────────────────────────────────────── */

async function reemplazarTodo(base: BaseFit, datos: Record<NombreTabla, unknown[]>) {
  await base.transaction('rw', TABLAS.map((t) => tabla(base, t)), async () => {
    const locales = (await base.meta.toArray()).filter((m) => META_LOCAL.has(m.clave))
    for (const t of TABLAS) {
      await tabla(base, t).clear()
      const filas = t === 'meta' ? (datos.meta as Meta[]).filter((m) => !META_LOCAL.has(m.clave)) : datos[t]
      await tabla(base, t).bulkAdd(filas)
    }
    await base.meta.bulkPut(locales)
  })
}

/**
 * Reemplaza todos los datos por los de la copia (ya validada).
 * 1. Guarda un resguardo de los datos actuales (para poder deshacer).
 * 2. Reemplaza todo en una sola transacción: si falla, no cambia nada.
 */
export async function importarRespaldo(respaldo: Respaldo, base: BaseFit = baseDefecto): Promise<void> {
  const actual = await crearRespaldo(base)
  const r = resguardoDe(base)
  try {
    await r.copias.put({ id: 'previa', creadoEn: Date.now(), contenido: JSON.stringify(actual) })
  } finally {
    r.close()
  }
  await reemplazarTodo(base, respaldo.datos)
  // Por si la copia es de una biblioteca anterior: se actualiza sin tocar lo propio.
  await sincronizarBiblioteca(base)
}

/** Vuelve a los datos que había antes de la última importación. */
export async function deshacerImportacion(base: BaseFit = baseDefecto): Promise<void> {
  const r = resguardoDe(base)
  let contenido: string | undefined
  try {
    contenido = (await r.copias.get('previa'))?.contenido
  } finally {
    r.close()
  }
  if (!contenido) throw new Error('No hay datos anteriores para restaurar')
  const validacion = await validarRespaldo(contenido, base.verno)
  if (!validacion.valido) throw new Error('El resguardo no se pudo leer')
  await reemplazarTodo(base, validacion.respaldo.datos)
  const r2 = resguardoDe(base)
  try {
    await r2.copias.delete('previa')
  } finally {
    r2.close()
  }
}

/* ── Última copia y recordatorio ────────────────────────────────────────── */

const DIA_MS = 86_400_000
const inicioDelDia = (t: number) => {
  const d = new Date(t)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export async function registrarCopia(base: BaseFit = baseDefecto, ahora = Date.now()) {
  await base.meta.put({ clave: 'ultimaCopia', valor: ahora })
  await base.meta.delete('recordatorioPospuesto')
}

/** Oculta el recordatorio hasta mañana. */
export async function posponerRecordatorio(base: BaseFit = baseDefecto, ahora = Date.now()) {
  await base.meta.put({ clave: 'recordatorioPospuesto', valor: inicioDelDia(ahora) + DIA_MS })
}

export type EstadoCopia = {
  ultima?: number
  /** Días completos desde la última copia (por fecha de calendario). */
  dias?: number
  /** Corresponde recordar hacer una copia. */
  pendiente: boolean
  /** El recordatorio está visible (pendiente, con datos y no pospuesto). */
  mostrarRecordatorio: boolean
  cadaDias: number
}

export async function estadoCopia(base: BaseFit = baseDefecto, ahora = Date.now()): Promise<EstadoCopia> {
  const [ultimaMeta, pospuesto, ajustes, conDatos] = await Promise.all([
    base.meta.get('ultimaCopia'),
    base.meta.get('recordatorioPospuesto'),
    obtenerAjustes(base),
    hayDatos(base),
  ])
  const ultima = typeof ultimaMeta?.valor === 'number' ? ultimaMeta.valor : undefined
  const cadaDias = ajustes.recordatorioCopiaDias
  const dias = ultima !== undefined ? Math.round((inicioDelDia(ahora) - inicioDelDia(ultima)) / DIA_MS) : undefined
  const pendiente = dias === undefined || dias >= cadaDias
  const pospuestoHasta = typeof pospuesto?.valor === 'number' ? pospuesto.valor : 0
  return {
    ...(ultima !== undefined ? { ultima, dias } : {}),
    pendiente,
    mostrarRecordatorio: pendiente && conDatos && ahora >= pospuestoHasta,
    cadaDias,
  }
}
