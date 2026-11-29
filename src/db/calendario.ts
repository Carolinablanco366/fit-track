import { claveDia } from './estadisticas'
import { calcularResumen, type Resumen } from './entrenamientos'
import type { Entrenamiento, Medidas, PesoCorporal, RegistroHabitos, Serie } from './tipos'

export type Celda = { fecha: string; dia: number; delMes: boolean }

/** Semanas (lunes a domingo) que cubren el mes; incluye días del mes anterior y siguiente para completar. */
export function construirMes(anio: number, mes: number): Celda[][] {
  const primero = new Date(anio, mes, 1)
  const desplazamiento = (primero.getDay() + 6) % 7
  const inicio = new Date(anio, mes, 1 - desplazamiento)
  const semanas: Celda[][] = []
  const cursor = new Date(inicio)
  do {
    const semana: Celda[] = []
    for (let i = 0; i < 7; i++) {
      semana.push({ fecha: claveDia(cursor), dia: cursor.getDate(), delMes: cursor.getMonth() === mes })
      cursor.setDate(cursor.getDate() + 1)
    }
    semanas.push(semana)
  } while (cursor.getMonth() === mes)
  return semanas
}

/**
 * Nivel de actividad del día según las series efectivas:
 * 0 sin entrenamiento · 1 hasta 9 series · 2 de 10 a 19 · 3 desde 20.
 */
export function nivelActividad(series: number, entrenamientos: number): 0 | 1 | 2 | 3 {
  if (entrenamientos === 0) return 0
  if (series >= 20) return 3
  if (series >= 10) return 2
  return 1
}

export type EntrenamientoDelDia = { entrenamiento: Entrenamiento; resumen: Resumen; records: number }

export type DiaCalendario = {
  fecha: string
  entrenamientos: EntrenamientoDelDia[]
  series: number
  nivel: 0 | 1 | 2 | 3
  peso?: PesoCorporal
  medidas?: Medidas
  habitos?: RegistroHabitos
  /** Hay algo registrado además del entrenamiento (peso, medidas o hábitos). */
  otrosRegistros: boolean
}

export type ResumenMes = {
  diasEntrenados: number
  entrenamientos: number
  series: number
  volumenKg: number
  records: number
}

export function datosDelMes(
  anio: number,
  mes: number,
  entrenamientos: Entrenamiento[],
  series: Serie[],
  recordsPor: Map<string, number>,
  pesos: PesoCorporal[],
  medidas: Medidas[],
  habitos: RegistroHabitos[],
): { dias: Map<string, DiaCalendario>; resumen: ResumenMes } {
  const desde = claveDia(new Date(anio, mes, 1))
  const hasta = claveDia(new Date(anio, mes + 1, 0))
  const enMes = (f: string) => f >= desde && f <= hasta
  const dias = new Map<string, DiaCalendario>()
  const dia = (f: string) => {
    if (!dias.has(f)) dias.set(f, { fecha: f, entrenamientos: [], series: 0, nivel: 0, otrosRegistros: false })
    return dias.get(f)!
  }

  const seriesPor = new Map<string, Serie[]>()
  for (const s of series) seriesPor.set(s.entrenamientoId, [...(seriesPor.get(s.entrenamientoId) ?? []), s])

  for (const e of entrenamientos) {
    if (e.estado !== 'terminado') continue
    const f = claveDia(new Date(e.inicio))
    if (!enMes(f)) continue
    const resumen = calcularResumen(e, seriesPor.get(e.id) ?? [])
    const d = dia(f)
    d.entrenamientos.push({ entrenamiento: e, resumen, records: recordsPor.get(e.id) ?? 0 })
    d.series += (seriesPor.get(e.id) ?? []).filter((s) => s.completadaEn !== undefined && s.tipo === 'efectiva').length
  }
  for (const p of pesos) if (enMes(p.fecha)) dia(p.fecha).peso = p
  for (const m of medidas) if (enMes(m.fecha)) dia(m.fecha).medidas = m
  for (const h of habitos) {
    const conDatos = h.aguaMl !== undefined || h.suenoHoras !== undefined || h.energia !== undefined || !!h.nota
    if (enMes(h.fecha) && conDatos) dia(h.fecha).habitos = h
  }

  const resumen: ResumenMes = { diasEntrenados: 0, entrenamientos: 0, series: 0, volumenKg: 0, records: 0 }
  for (const d of dias.values()) {
    d.entrenamientos.sort((a, b) => a.entrenamiento.inicio - b.entrenamiento.inicio)
    d.nivel = nivelActividad(d.series, d.entrenamientos.length)
    d.otrosRegistros = !!(d.peso || d.medidas || d.habitos)
    if (d.entrenamientos.length) resumen.diasEntrenados++
    resumen.entrenamientos += d.entrenamientos.length
    resumen.series += d.series
    for (const e of d.entrenamientos) {
      resumen.volumenKg += e.resumen.volumenKg
      resumen.records += e.records
    }
  }
  resumen.volumenKg = Math.round(resumen.volumenKg * 10) / 10
  return { dias, resumen }
}
