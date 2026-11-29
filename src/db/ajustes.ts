import { z } from 'zod'

import { db as baseDefecto, type BaseFit } from './db'

const rango = (min: number, max: number, nombre: string) =>
  z
    .object({
      min: z.number().int().min(min, { error: `${nombre}: el mínimo va de ${min} a ${max}` }).max(max),
      max: z.number().int().min(min).max(max, { error: `${nombre}: el máximo va de ${min} a ${max}` }),
    })
    .refine((r) => r.min <= r.max, { error: `${nombre}: el mínimo no puede superar al máximo` })

export const esquemaAjustes = z.object({
  /** Días de entrenamiento por semana: con el mínimo se cumple el objetivo, con el máximo es semana perfecta. */
  objetivoSemanal: rango(1, 7, 'Días por semana'),
  /** Ejercicios recomendados por día de rutina. */
  ejerciciosPorDia: rango(1, 15, 'Ejercicios por día'),
  /** Meta diaria de agua en mililitros. */
  metaAguaMl: z.number().int().min(500, { error: 'La meta de agua va de 0,5 a 6 litros' }).max(6000, { error: 'La meta de agua va de 0,5 a 6 litros' }),
  /** Días sin copia de seguridad antes de mostrar el recordatorio. */
  recordatorioCopiaDias: z
    .number()
    .int()
    .min(1, { error: 'El recordatorio va de 1 a 30 días' })
    .max(30, { error: 'El recordatorio va de 1 a 30 días' }),
  /** Meta de horas de sueño. */
  metaSuenoHoras: z.number().min(4, { error: 'La meta de sueño va de 4 a 12 horas' }).max(12, { error: 'La meta de sueño va de 4 a 12 horas' }),
})
export type Ajustes = z.output<typeof esquemaAjustes>

export const AJUSTES_INICIALES: Ajustes = {
  objetivoSemanal: { min: 5, max: 6 },
  ejerciciosPorDia: { min: 4, max: 6 },
  metaAguaMl: 2000,
  metaSuenoHoras: 8,
  recordatorioCopiaDias: 7,
}

const CLAVE = 'ajustes'

export async function obtenerAjustes(base: BaseFit = baseDefecto): Promise<Ajustes> {
  const guardado = await base.meta.get(CLAVE)
  const r = esquemaAjustes.safeParse({ ...AJUSTES_INICIALES, ...(guardado?.valor as object | undefined) })
  return r.success ? r.data : AJUSTES_INICIALES
}

export async function guardarAjustes(cambios: Partial<Ajustes>, base: BaseFit = baseDefecto): Promise<Ajustes> {
  const actuales = await obtenerAjustes(base)
  const r = esquemaAjustes.safeParse({ ...actuales, ...cambios })
  if (!r.success) throw new Error(r.error.issues[0]?.message ?? 'Ajustes inválidos')
  await base.meta.put({ clave: CLAVE, valor: r.data })
  return r.data
}
