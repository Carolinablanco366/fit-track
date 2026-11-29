import type { Entrenamiento, Serie } from './tipos'

const DIA_MS = 86_400_000

/** Lunes 00:00 de la semana de la fecha (hora local). */
export function inicioSemana(fecha: Date): Date {
  const d = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
  const diaSemana = (d.getDay() + 6) % 7 // 0 = lunes
  d.setDate(d.getDate() - diaSemana)
  return d
}

/** 1 = lunes … 7 = domingo */
export const diaDeSemana = (fecha: Date) => ((fecha.getDay() + 6) % 7) + 1

/** "2026-11-29" en hora local */
export function claveDia(fecha: Date): string {
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${m}-${d}`
}

export type Semana = {
  inicio: Date
  /** Días con al menos un entrenamiento terminado (1 = lunes … 7 = domingo). */
  diasEntrenados: number[]
  entrenamientos: number
  volumenKg: number
  duracionSeg: number
}

/** Resumen de las últimas `cantidad` semanas, de la más antigua a la actual. */
export function resumenSemanas(
  entrenamientos: Entrenamiento[],
  series: Serie[],
  hoy: Date,
  cantidad = 6,
): Semana[] {
  const actual = inicioSemana(hoy)
  const semanas: Semana[] = Array.from({ length: cantidad }, (_, i) => {
    const inicio = new Date(actual)
    inicio.setDate(inicio.getDate() - 7 * (cantidad - 1 - i))
    return { inicio, diasEntrenados: [], entrenamientos: 0, volumenKg: 0, duracionSeg: 0 }
  })
  const volumenPor = new Map<string, number>()
  for (const s of series) {
    if (s.completadaEn === undefined || s.tipo !== 'efectiva') continue
    volumenPor.set(s.entrenamientoId, (volumenPor.get(s.entrenamientoId) ?? 0) + (s.pesoKg ?? 0) * (s.reps ?? 0))
  }
  for (const e of entrenamientos) {
    if (e.estado !== 'terminado') continue
    const fecha = new Date(e.inicio)
    const semana = semanas.find((s) => s.inicio.getTime() === inicioSemana(fecha).getTime())
    if (!semana) continue
    const dia = diaDeSemana(fecha)
    if (!semana.diasEntrenados.includes(dia)) semana.diasEntrenados.push(dia)
    semana.entrenamientos++
    semana.volumenKg += volumenPor.get(e.id) ?? 0
    semana.duracionSeg += Math.max(0, Math.round(((e.fin ?? e.inicio) - e.inicio) / 1000))
  }
  for (const s of semanas) {
    s.diasEntrenados.sort((a, b) => a - b)
    s.volumenKg = Math.round(s.volumenKg * 10) / 10
  }
  return semanas
}

/**
 * Semanas consecutivas cumpliendo el objetivo mínimo de días. La semana
 * actual suma si ya se cumplió; si todavía no, no corta la racha.
 */
export function calcularRacha(entrenamientos: Entrenamiento[], objetivoMin: number, hoy: Date): number {
  const diasPorSemana = new Map<number, Set<number>>()
  for (const e of entrenamientos) {
    if (e.estado !== 'terminado') continue
    const fecha = new Date(e.inicio)
    const clave = inicioSemana(fecha).getTime()
    if (!diasPorSemana.has(clave)) diasPorSemana.set(clave, new Set())
    diasPorSemana.get(clave)!.add(diaDeSemana(fecha))
  }
  const cumple = (inicio: Date) => (diasPorSemana.get(inicio.getTime())?.size ?? 0) >= objetivoMin
  const semana = inicioSemana(hoy)
  let racha = cumple(semana) ? 1 : 0
  for (;;) {
    semana.setDate(semana.getDate() - 7)
    if (!cumple(semana)) return racha
    racha++
  }
}

/** Variación porcentual redondeada; undefined si no hay base de comparación. */
export function variacion(actual: number, anterior: number): number | undefined {
  if (anterior <= 0) return undefined
  return Math.round(((actual - anterior) / anterior) * 100)
}

export { DIA_MS }
