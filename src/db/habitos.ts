import { z } from 'zod'

import { db as baseDefecto, type BaseFit } from './db'
import { claveDia, inicioSemana } from './estadisticas'
import type { Entrenamiento, RegistroHabitos } from './tipos'

export const VASO_ML = 250

export const NOMBRE_ENERGIA = ['Muy baja', 'Baja', 'Normal', 'Alta', 'Muy alta'] as const

const esquema = z.object({
  aguaMl: z.number().int().min(0, { error: 'El agua va de 0 a 10 litros' }).max(10_000, { error: 'El agua va de 0 a 10 litros' }).optional(),
  suenoHoras: z
    .number()
    .min(0, { error: 'El sueño va de 0 a 24 horas' })
    .max(24, { error: 'El sueño va de 0 a 24 horas' })
    .transform((v) => Math.round(v * 4) / 4)
    .optional(),
  energia: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
  nota: z.string().trim().max(300, { error: 'La nota puede tener hasta 300 caracteres' }).optional(),
})
export type CambiosHabitos = z.input<typeof esquema>

/** Actualiza el registro del día (solo los campos indicados; `undefined` borra el campo). */
export async function guardarHabitos(
  fecha: string,
  cambios: CambiosHabitos,
  base: BaseFit = baseDefecto,
  hoy = new Date(),
): Promise<RegistroHabitos> {
  if (fecha > claveDia(hoy)) throw new Error('No se pueden registrar fechas futuras')
  const r = esquema.safeParse(cambios)
  if (!r.success) throw new Error(r.error.issues[0]?.message)
  return base.transaction('rw', base.habitos, async () => {
    const previo: RegistroHabitos = (await base.habitos.get(fecha)) ?? { fecha }
    const nuevo: RegistroHabitos = { ...previo }
    for (const campo of ['aguaMl', 'suenoHoras', 'energia', 'nota'] as const) {
      if (!(campo in cambios)) continue
      const valor = r.data[campo]
      if (valor === undefined || valor === '') delete nuevo[campo]
      else (nuevo as Record<string, unknown>)[campo] = valor
    }
    await base.habitos.put(nuevo)
    return nuevo
  })
}

/** Suma (o resta) agua al día, sin bajar de 0. */
export async function sumarAgua(fecha: string, ml: number, base: BaseFit = baseDefecto, hoy = new Date()) {
  // Leer y escribir en la misma transacción: dos toques rápidos no se pisan.
  return base.transaction('rw', base.habitos, async () => {
    const actual = (await base.habitos.get(fecha))?.aguaMl ?? 0
    return guardarHabitos(fecha, { aguaMl: Math.max(0, Math.min(10_000, actual + ml)) }, base, hoy)
  })
}

export type ResumenHabitos = {
  dias: Array<{ fecha: string; registro?: RegistroHabitos }>
  promedioAguaMl?: number
  promedioSuenoHoras?: number
  promedioEnergia?: number
  diasMetaAgua: number
  /** Energía promedio en días con y sin entrenamiento (si hay datos de ambos). */
  energiaConEntrenamiento?: number
  energiaSinEntrenamiento?: number
}

const promedio = (valores: number[]) =>
  valores.length ? Math.round((valores.reduce((t, v) => t + v, 0) / valores.length) * 10) / 10 : undefined

/** Resumen de la semana (lunes a domingo) que contiene `hoy`, solo con días ya transcurridos. */
export function resumenSemanaHabitos(
  registros: RegistroHabitos[],
  entrenamientos: Entrenamiento[],
  metaAguaMl: number,
  hoy: Date,
): ResumenHabitos {
  const lunes = inicioSemana(hoy)
  const porFecha = new Map(registros.map((r) => [r.fecha, r]))
  const dias = Array.from({ length: 7 }, (_, i) => {
    const f = claveDia(new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i))
    return { fecha: f, registro: porFecha.get(f) }
  })
  const pasados = dias.filter((d) => d.fecha <= claveDia(hoy)).map((d) => d.registro).filter((r): r is RegistroHabitos => !!r)
  const conEntreno = new Set(
    entrenamientos.filter((e) => e.estado === 'terminado').map((e) => claveDia(new Date(e.inicio))),
  )
  // Para la relación energía–entrenamiento se usan las últimas 4 semanas.
  const desde = claveDia(new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() - 21))
  const recientes = registros.filter((r) => r.fecha >= desde && r.fecha <= claveDia(hoy) && r.energia)
  const con = recientes.filter((r) => conEntreno.has(r.fecha)).map((r) => r.energia!)
  const sin = recientes.filter((r) => !conEntreno.has(r.fecha)).map((r) => r.energia!)

  return {
    dias,
    promedioAguaMl: promedio(pasados.filter((r) => r.aguaMl !== undefined).map((r) => r.aguaMl!)),
    promedioSuenoHoras: promedio(pasados.filter((r) => r.suenoHoras !== undefined).map((r) => r.suenoHoras!)),
    promedioEnergia: promedio(pasados.filter((r) => r.energia !== undefined).map((r) => r.energia!)),
    diasMetaAgua: pasados.filter((r) => (r.aguaMl ?? 0) >= metaAguaMl).length,
    ...(con.length && sin.length ? { energiaConEntrenamiento: promedio(con), energiaSinEntrenamiento: promedio(sin) } : {}),
  }
}
