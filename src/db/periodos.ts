import { inicioSemana } from './estadisticas'
import { estimar1RM } from './records'
import { GRUPOS_MUSCULARES, type Entrenamiento, type GrupoMuscular, type ModoRegistro, type Serie } from './tipos'

export type Periodo = 'semana' | 'mes' | 'anio'

export type Cubeta = { inicio: number; fin: number; etiqueta: string; titulo: string }

export type Rango = {
  inicio: number
  fin: number
  /** Período inmediatamente anterior y de igual duración (para comparar). */
  anterior: { inicio: number; fin: number }
  cubetas: Cubeta[]
}

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const sumarDias = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const ddmm = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`

/**
 * - Semana: la semana actual (lunes a domingo), por día.
 * - Mes: las últimas 4 semanas (incluida la actual), por semana.
 * - Año: los últimos 12 meses (incluido el actual), por mes.
 */
export function rangoPeriodo(periodo: Periodo, hoy: Date): Rango {
  let cubetas: Cubeta[]
  if (periodo === 'semana') {
    const lunes = inicioSemana(hoy)
    cubetas = DIAS.map((etiqueta, i) => {
      const d = sumarDias(lunes, i)
      return { inicio: d.getTime(), fin: sumarDias(d, 1).getTime(), etiqueta, titulo: `${etiqueta} ${ddmm(d)}` }
    })
  } else if (periodo === 'mes') {
    const lunes = inicioSemana(hoy)
    cubetas = [3, 2, 1, 0].map((atras) => {
      const d = sumarDias(lunes, -7 * atras)
      return {
        inicio: d.getTime(),
        fin: sumarDias(d, 7).getTime(),
        etiqueta: ddmm(d),
        titulo: `Semana del ${ddmm(d)}`,
      }
    })
  } else {
    cubetas = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(hoy.getFullYear(), hoy.getMonth() - 11 + i, 1)
      return {
        inicio: d.getTime(),
        fin: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(),
        etiqueta: MESES[d.getMonth()]!,
        titulo: `${MESES_LARGOS[d.getMonth()]} ${d.getFullYear()}`,
      }
    })
  }
  const inicio = cubetas[0]!.inicio
  const fin = cubetas.at(-1)!.fin
  let anteriorInicio: number
  if (periodo === 'anio') anteriorInicio = new Date(new Date(inicio).getFullYear() - 1, new Date(inicio).getMonth(), 1).getTime()
  else anteriorInicio = sumarDias(new Date(inicio), -(periodo === 'semana' ? 7 : 28)).getTime()
  return { inicio, fin, anterior: { inicio: anteriorInicio, fin: inicio }, cubetas }
}

export type ResumenPeriodo = { entrenamientos: number; dias: number; volumenKg: number; series: number; duracionSeg: number }

export type EstadisticasPeriodo = {
  rango: Rango
  resumen: ResumenPeriodo
  anterior: ResumenPeriodo
  volumenPorCubeta: number[]
  /** Series efectivas por grupo muscular principal, de mayor a menor (solo grupos con series). */
  seriesPorGrupo: Array<{ grupo: GrupoMuscular; series: number }>
}

const redondear = (v: number) => Math.round(v * 10) / 10

export function estadisticasPeriodo(
  entrenamientos: Entrenamiento[],
  series: Serie[],
  grupoDe: (ejercicioId: string) => GrupoMuscular | undefined,
  periodo: Periodo,
  hoy: Date,
): EstadisticasPeriodo {
  const rango = rangoPeriodo(periodo, hoy)
  const terminados = entrenamientos.filter((e) => e.estado === 'terminado')
  const efectivas = new Map<string, Serie[]>()
  for (const s of series) {
    if (s.completadaEn === undefined || s.tipo !== 'efectiva') continue
    efectivas.set(s.entrenamientoId, [...(efectivas.get(s.entrenamientoId) ?? []), s])
  }
  const volumenDe = (id: string) => (efectivas.get(id) ?? []).reduce((t, s) => t + (s.pesoKg ?? 0) * (s.reps ?? 0), 0)

  const resumir = (desde: number, hasta: number): ResumenPeriodo => {
    const dentro = terminados.filter((e) => e.inicio >= desde && e.inicio < hasta)
    return {
      entrenamientos: dentro.length,
      dias: new Set(dentro.map((e) => new Date(e.inicio).toDateString())).size,
      volumenKg: redondear(dentro.reduce((t, e) => t + volumenDe(e.id), 0)),
      series: dentro.reduce((t, e) => t + (efectivas.get(e.id)?.length ?? 0), 0),
      duracionSeg: dentro.reduce((t, e) => t + Math.max(0, Math.round(((e.fin ?? e.inicio) - e.inicio) / 1000)), 0),
    }
  }

  const volumenPorCubeta = rango.cubetas.map((c) =>
    redondear(terminados.filter((e) => e.inicio >= c.inicio && e.inicio < c.fin).reduce((t, e) => t + volumenDe(e.id), 0)),
  )

  const conteo = new Map<GrupoMuscular, number>()
  for (const e of terminados) {
    if (e.inicio < rango.inicio || e.inicio >= rango.fin) continue
    for (const s of efectivas.get(e.id) ?? []) {
      const g = grupoDe(s.ejercicioId)
      if (g) conteo.set(g, (conteo.get(g) ?? 0) + 1)
    }
  }
  const seriesPorGrupo = GRUPOS_MUSCULARES.filter((g) => conteo.has(g))
    .map((grupo) => ({ grupo, series: conteo.get(grupo)! }))
    .sort((a, b) => b.series - a.series)

  return {
    rango,
    resumen: resumir(rango.inicio, rango.fin),
    anterior: resumir(rango.anterior.inicio, rango.anterior.fin),
    volumenPorCubeta,
    seriesPorGrupo,
  }
}

/* ── Progreso de un ejercicio ───────────────────────────────────────────── */

export type MetricaFuerza = 'peso' | 'rm' | 'volumen' | 'reps' | 'duracion'

export const METRICAS_POR_REGISTRO: Record<ModoRegistro, MetricaFuerza[]> = {
  'peso-reps': ['peso', 'rm', 'volumen'],
  reps: ['reps'],
  tiempo: ['duracion'],
}

export type PuntoProgreso = { fecha: number; entrenamientoId: string; valor: number }

/** Mejor valor de la métrica en cada entrenamiento del período, en orden cronológico. */
export function progresoEjercicio(
  ejercicioId: string,
  metrica: MetricaFuerza,
  entrenamientos: Entrenamiento[],
  series: Serie[],
  desde: number,
  hasta: number,
): PuntoProgreso[] {
  const porId = new Map(entrenamientos.filter((e) => e.estado === 'terminado').map((e) => [e.id, e]))
  const grupos = new Map<string, Serie[]>()
  for (const s of series) {
    if (s.ejercicioId !== ejercicioId || s.completadaEn === undefined || s.tipo !== 'efectiva') continue
    const e = porId.get(s.entrenamientoId)
    if (!e || e.inicio < desde || e.inicio >= hasta) continue
    grupos.set(e.id, [...(grupos.get(e.id) ?? []), s])
  }
  const puntos: PuntoProgreso[] = []
  for (const [id, lista] of grupos) {
    let valor: number | undefined
    if (metrica === 'volumen') valor = lista.reduce((t, s) => t + (s.pesoKg ?? 0) * (s.reps ?? 0), 0)
    else {
      for (const s of lista) {
        const v =
          metrica === 'peso'
            ? s.pesoKg
            : metrica === 'rm'
              ? s.pesoKg !== undefined && s.reps
                ? estimar1RM(s.pesoKg, s.reps)
                : undefined
              : metrica === 'reps'
                ? s.reps
                : s.duracionSeg
        if (v !== undefined && (valor === undefined || v > valor)) valor = v
      }
    }
    if (valor !== undefined && valor > 0) puntos.push({ fecha: porId.get(id)!.inicio, entrenamientoId: id, valor: redondear(valor) })
  }
  return puntos.sort((a, b) => a.fecha - b.fecha)
}
