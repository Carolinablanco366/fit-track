import { z } from 'zod'

import { db as baseDefecto, nuevoId, type BaseFit } from './db'
import { ZONAS_MEDIDA, type Medidas, type PesoCorporal, type ZonaMedida } from './tipos'

export const NOMBRE_ZONA: Record<ZonaMedida, string> = {
  cintura: 'Cintura',
  cadera: 'Cadera',
  gluteos: 'Glúteos',
  muslo: 'Muslo',
  brazo: 'Brazo',
  pecho: 'Pecho',
}

const fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Indicá una fecha válida' })
  .refine((f) => !Number.isNaN(new Date(`${f}T12:00`).getTime()), { error: 'Indicá una fecha válida' })

/** Las fechas futuras no se pueden registrar. */
function validarNoFutura(f: string, hoy: Date) {
  const limite = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59)
  if (new Date(`${f}T00:00`) > limite) throw new Error('No se pueden registrar fechas futuras')
}

const esquemaPeso = z.object({
  fecha,
  pesoKg: z
    .number({ error: 'Indicá tu peso' })
    .min(20, { error: 'El peso va de 20 a 300 kg' })
    .max(300, { error: 'El peso va de 20 a 300 kg' })
    .transform((v) => Math.round(v * 10) / 10),
})

/** Guarda el peso del día (si ya había uno ese día, lo reemplaza). */
export async function registrarPeso(
  datos: z.input<typeof esquemaPeso>,
  base: BaseFit = baseDefecto,
  hoy = new Date(),
): Promise<PesoCorporal> {
  const r = esquemaPeso.safeParse(datos)
  if (!r.success) throw new Error(r.error.issues[0]?.message)
  validarNoFutura(r.data.fecha, hoy)
  return base.transaction('rw', base.pesosCorporales, async () => {
    const previo = await base.pesosCorporales.where('fecha').equals(r.data.fecha).first()
    const registro: PesoCorporal = { id: previo?.id ?? nuevoId(), fecha: r.data.fecha, pesoKg: r.data.pesoKg }
    await base.pesosCorporales.put(registro)
    return registro
  })
}

export async function eliminarPeso(id: string, base: BaseFit = baseDefecto) {
  await base.pesosCorporales.delete(id)
}

const medida = z
  .number()
  .min(10, { error: 'Las medidas van de 10 a 300 cm' })
  .max(300, { error: 'Las medidas van de 10 a 300 cm' })
  .transform((v) => Math.round(v * 10) / 10)

const esquemaMedidas = z.object({
  fecha,
  valoresCm: z
    .object(Object.fromEntries(ZONAS_MEDIDA.map((zona) => [zona, medida.optional()])) as Record<ZonaMedida, z.ZodOptional<typeof medida>>)
    .refine((v) => Object.values(v).some((x) => x !== undefined), { error: 'Completá al menos una medida' }),
})

/** Guarda las medidas del día. Si ya había un registro ese día, se combinan (las nuevas reemplazan). */
export async function registrarMedidas(
  datos: z.input<typeof esquemaMedidas>,
  base: BaseFit = baseDefecto,
  hoy = new Date(),
): Promise<Medidas> {
  const r = esquemaMedidas.safeParse(datos)
  if (!r.success) throw new Error(r.error.issues[0]?.message)
  validarNoFutura(r.data.fecha, hoy)
  const nuevos = Object.fromEntries(Object.entries(r.data.valoresCm).filter(([, v]) => v !== undefined))
  return base.transaction('rw', base.medidas, async () => {
    const previo = await base.medidas.where('fecha').equals(r.data.fecha).first()
    const registro: Medidas = {
      id: previo?.id ?? nuevoId(),
      fecha: r.data.fecha,
      valoresCm: { ...previo?.valoresCm, ...nuevos },
    }
    await base.medidas.put(registro)
    return registro
  })
}

export async function eliminarMedidas(id: string, base: BaseFit = baseDefecto) {
  await base.medidas.delete(id)
}

export type ResumenZona = {
  zona: ZonaMedida
  actual: number
  fechaActual: string
  /** Diferencia con el primer registro de esa zona (undefined si hay uno solo). */
  cambio?: number
  fechaInicial?: string
  puntos: Array<{ fecha: string; valor: number }>
}

/** Último valor, cambio desde el primero y evolución de cada zona medida. */
export function resumenMedidas(registros: Medidas[]): ResumenZona[] {
  const ordenados = [...registros].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const resultado: ResumenZona[] = []
  for (const zona of ZONAS_MEDIDA) {
    const puntos = ordenados
      .filter((r) => r.valoresCm[zona] !== undefined)
      .map((r) => ({ fecha: r.fecha, valor: r.valoresCm[zona]! }))
    if (puntos.length === 0) continue
    const primero = puntos[0]!
    const ultimo = puntos.at(-1)!
    resultado.push({
      zona,
      actual: ultimo.valor,
      fechaActual: ultimo.fecha,
      ...(puntos.length > 1
        ? { cambio: Math.round((ultimo.valor - primero.valor) * 10) / 10, fechaInicial: primero.fecha }
        : {}),
      puntos,
    })
  }
  return resultado
}

/** Promedio móvil de los últimos 7 días (para suavizar las variaciones diarias de peso). */
export function promedioSemanal(registros: PesoCorporal[], hasta: string): number | undefined {
  const fin = new Date(`${hasta}T12:00`)
  const inicio = new Date(fin)
  inicio.setDate(inicio.getDate() - 6)
  const desde = `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}-${String(inicio.getDate()).padStart(2, '0')}`
  const dentro = registros.filter((r) => r.fecha >= desde && r.fecha <= hasta)
  if (dentro.length === 0) return undefined
  return Math.round((dentro.reduce((t, r) => t + r.pesoKg, 0) / dentro.length) * 10) / 10
}
