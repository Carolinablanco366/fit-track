import { z } from 'zod'

import { db as baseDefecto, nuevoId, type BaseFit } from './db'
import type { DiaRutina, Entrenamiento, ObjetivoEjercicio, Serie } from './tipos'

export const DESCANSO_POR_DEFECTO = 90
export const SERIES_POR_DEFECTO = 3

export class ErrorEntrenamiento extends Error {
  constructor(mensaje: string) {
    super(mensaje)
    this.name = 'ErrorEntrenamiento'
  }
}

/* ── Consultas ──────────────────────────────────────────────────────────── */

export async function obtenerEnCurso(base: BaseFit = baseDefecto): Promise<Entrenamiento | undefined> {
  return base.entrenamientos.where('estado').equals('en-curso').first()
}

async function obtener(id: string, base: BaseFit): Promise<Entrenamiento> {
  const e = await base.entrenamientos.get(id)
  if (!e) throw new ErrorEntrenamiento('El entrenamiento no existe')
  return e
}

async function obtenerEnCursoPorId(id: string, base: BaseFit): Promise<Entrenamiento> {
  const e = await obtener(id, base)
  if (e.estado !== 'en-curso') throw new ErrorEntrenamiento('El entrenamiento ya terminó')
  return e
}

export async function seriesDe(entrenamientoId: string, base: BaseFit = baseDefecto): Promise<Serie[]> {
  return base.series
    .where('[entrenamientoId+ordenEjercicio+orden]')
    .between([entrenamientoId, -Infinity, -Infinity], [entrenamientoId, Infinity, Infinity])
    .toArray()
}

/**
 * Series completadas del último entrenamiento terminado en el que se hizo
 * este ejercicio (para mostrar "la vez anterior" y precargar valores).
 */
export async function seriesAnteriores(
  ejercicioId: string,
  excluirEntrenamientoId?: string,
  base: BaseFit = baseDefecto,
): Promise<Serie[]> {
  const series = await base.series
    .where('ejercicioId')
    .equals(ejercicioId)
    .filter((s) => s.completadaEn !== undefined && s.entrenamientoId !== excluirEntrenamientoId)
    .toArray()
  if (series.length === 0) return []
  const ids = [...new Set(series.map((s) => s.entrenamientoId))]
  const entrenamientos = (await base.entrenamientos.bulkGet(ids)).filter(
    (e): e is Entrenamiento => !!e && e.estado === 'terminado',
  )
  const ultimo = entrenamientos.sort((a, b) => b.inicio - a.inicio)[0]
  if (!ultimo) return []
  return series.filter((s) => s.entrenamientoId === ultimo.id).sort((a, b) => a.orden - b.orden)
}

/**
 * Día sugerido de la rutina activa:
 * 1. el que tenga asignado el día de la semana de hoy;
 * 2. si no, el siguiente al último día entrenado de esa rutina;
 * 3. si no, el primero.
 * Se prefieren días con ejercicios.
 */
export async function diaSugerido(
  rutinaId: string,
  hoy: Date = new Date(),
  base: BaseFit = baseDefecto,
): Promise<DiaRutina | undefined> {
  const todos = await base.diasRutina.where('rutinaId').equals(rutinaId).sortBy('orden')
  const conEjercicios: DiaRutina[] = []
  for (const d of todos) if ((await base.ejerciciosDia.where('diaId').equals(d.id).count()) > 0) conEjercicios.push(d)
  const dias = conEjercicios.length > 0 ? conEjercicios : todos
  if (dias.length === 0) return undefined

  const diaSemana = ((hoy.getDay() + 6) % 7) + 1 // 1 = lunes … 7 = domingo
  const deHoy = dias.find((d) => d.diasSemana?.includes(diaSemana))
  if (deHoy) return deHoy

  const ultimo = (await base.entrenamientos.where('rutinaId').equals(rutinaId).toArray())
    .filter((e) => e.estado === 'terminado' && e.diaId)
    .sort((a, b) => b.inicio - a.inicio)[0]
  if (ultimo) {
    const i = dias.findIndex((d) => d.id === ultimo.diaId)
    if (i >= 0) return dias[(i + 1) % dias.length]
    const anterior = todos.find((d) => d.id === ultimo.diaId)
    if (anterior) return dias.find((d) => d.orden > anterior.orden) ?? dias[0]
  }
  return dias[0]
}

/* ── Iniciar ────────────────────────────────────────────────────────────── */

/** Crea las series de un ejercicio. Los valores van vacíos: la interfaz muestra los anteriores como sugerencia. */
function crearSeries(entrenamientoId: string, ejercicioId: string, ordenEjercicio: number, cantidad: number): Serie[] {
  return Array.from({ length: cantidad }, (_, orden) => ({
    id: nuevoId(),
    entrenamientoId,
    ejercicioId,
    ordenEjercicio,
    orden,
    tipo: 'efectiva' as const,
  }))
}

/** Empieza un entrenamiento a partir de un día de rutina, o uno libre si no se indica día. */
export async function iniciarEntrenamiento(
  opciones: { diaId?: string } = {},
  base: BaseFit = baseDefecto,
): Promise<Entrenamiento> {
  return base.transaction('rw', [base.entrenamientos, base.series, base.diasRutina, base.ejerciciosDia, base.rutinas], async () => {
    if (await obtenerEnCurso(base)) {
      throw new ErrorEntrenamiento('Ya tenés un entrenamiento en curso')
    }
    const entrenamiento: Entrenamiento = {
      id: nuevoId(),
      titulo: 'Entrenamiento libre',
      inicio: Date.now(),
      estado: 'en-curso',
      objetivos: {},
    }
    const series: Serie[] = []

    if (opciones.diaId) {
      const dia = await base.diasRutina.get(opciones.diaId)
      const rutina = dia && (await base.rutinas.get(dia.rutinaId))
      if (!dia || !rutina || rutina.archivada) throw new ErrorEntrenamiento('El día de rutina no existe')
      entrenamiento.titulo = dia.nombre
      entrenamiento.rutinaId = rutina.id
      entrenamiento.diaId = dia.id
      const items = await base.ejerciciosDia.where('diaId').equals(dia.id).sortBy('orden')
      items.forEach((item, i) => {
        const objetivo: ObjetivoEjercicio = {}
        if (item.repsMin !== undefined) objetivo.repsMin = item.repsMin
        if (item.repsMax !== undefined) objetivo.repsMax = item.repsMax
        if (item.duracionSeg !== undefined) objetivo.duracionSeg = item.duracionSeg
        if (item.descansoSeg !== undefined) objetivo.descansoSeg = item.descansoSeg
        if (item.notas) objetivo.notas = item.notas
        entrenamiento.objetivos![item.ejercicioId] = objetivo
        series.push(...crearSeries(entrenamiento.id, item.ejercicioId, i, item.series))
      })
    }

    await base.entrenamientos.add(entrenamiento)
    await base.series.bulkAdd(series)
    return entrenamiento
  })
}

/* ── Durante el entrenamiento ───────────────────────────────────────────── */

/** Agrega ejercicios al final de la sesión, con 3 series. Ignora los que ya están. */
export async function agregarEjerciciosASesion(
  entrenamientoId: string,
  ejercicioIds: string[],
  base: BaseFit = baseDefecto,
): Promise<number> {
  return base.transaction('rw', base.entrenamientos, base.series, base.ejercicios, async () => {
    await obtenerEnCursoPorId(entrenamientoId, base)
    const actuales = await seriesDe(entrenamientoId, base)
    const presentes = new Set(actuales.map((s) => s.ejercicioId))
    let orden = actuales.reduce((m, s) => Math.max(m, s.ordenEjercicio), -1)
    const nuevas: Serie[] = []
    for (const id of new Set(ejercicioIds)) {
      const ejercicio = await base.ejercicios.get(id)
      if (presentes.has(id) || !ejercicio || ejercicio.archivado) continue
      nuevas.push(...crearSeries(entrenamientoId, id, ++orden, SERIES_POR_DEFECTO))
    }
    await base.series.bulkAdd(nuevas)
    return new Set(nuevas.map((s) => s.ejercicioId)).size
  })
}

const opcional = (max: number, mensaje: string) =>
  z.number({ error: mensaje }).min(0, { error: mensaje }).max(max, { error: mensaje }).optional()

const esquemaValores = z.object({
  pesoKg: opcional(1000, 'El peso va de 0 a 1000 kg').transform((v) => (v === undefined ? v : Math.round(v * 100) / 100)),
  reps: opcional(1000, 'Las repeticiones van de 0 a 1000').refine((v) => v === undefined || Number.isInteger(v), {
    error: 'Las repeticiones deben ser un número entero',
  }),
  duracionSeg: opcional(36000, 'La duración no es válida'),
})
export type ValoresSerie = z.input<typeof esquemaValores>

function validarValores(valores: ValoresSerie) {
  const r = esquemaValores.safeParse(valores)
  if (!r.success) throw new ErrorEntrenamiento(r.error.issues[0]?.message ?? 'Valores inválidos')
  return r.data
}

async function obtenerSerieEnCurso(id: string, base: BaseFit): Promise<Serie> {
  const serie = await base.series.get(id)
  if (!serie) throw new ErrorEntrenamiento('La serie no existe')
  await obtenerEnCursoPorId(serie.entrenamientoId, base)
  return serie
}

/** Guarda los valores de una serie (se llama mientras la usuaria escribe). */
export async function actualizarSerie(
  id: string,
  cambios: ValoresSerie & { tipo?: Serie['tipo'] },
  base: BaseFit = baseDefecto,
) {
  const { tipo, ...valores } = cambios
  const v = validarValores(valores)
  await base.transaction('rw', base.entrenamientos, base.series, async () => {
    const serie = await obtenerSerieEnCurso(id, base)
    const nueva: Serie = { ...serie, ...(tipo ? { tipo } : {}) }
    for (const campo of ['pesoKg', 'reps', 'duracionSeg'] as const) {
      if (campo in valores) {
        if (v[campo] === undefined) delete nueva[campo]
        else nueva[campo] = v[campo]
      }
    }
    await base.series.put(nueva)
  })
}

/**
 * Marca la serie como hecha con los valores indicados e inicia el descanso.
 * Devuelve los segundos de descanso iniciados (0 si no corresponde).
 */
export async function completarSerie(
  id: string,
  valores: ValoresSerie,
  descansoSeg: number,
  base: BaseFit = baseDefecto,
): Promise<number> {
  const v = validarValores(valores)
  return base.transaction('rw', base.entrenamientos, base.series, async () => {
    const serie = await obtenerSerieEnCurso(id, base)
    const ahora = Date.now()
    const completada: Serie = { ...serie, completadaEn: ahora }
    for (const campo of ['pesoKg', 'reps', 'duracionSeg'] as const) {
      if (v[campo] !== undefined) completada[campo] = v[campo]
    }
    await base.series.put(completada)
    if (descansoSeg > 0) {
      await base.entrenamientos.update(serie.entrenamientoId, { descanso: { inicio: ahora, fin: ahora + descansoSeg * 1000 } })
    }
    return descansoSeg > 0 ? descansoSeg : 0
  })
}

export async function desmarcarSerie(id: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.entrenamientos, base.series, async () => {
    const serie = await obtenerSerieEnCurso(id, base)
    const { completadaEn: _, ...resto } = serie
    await base.series.put(resto)
  })
}

/** Agrega una serie al final del ejercicio copiando los valores de la última. */
export async function agregarSerie(entrenamientoId: string, ejercicioId: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.entrenamientos, base.series, async () => {
    await obtenerEnCursoPorId(entrenamientoId, base)
    const delEjercicio = (await seriesDe(entrenamientoId, base)).filter((s) => s.ejercicioId === ejercicioId)
    const ultima = delEjercicio.at(-1)
    if (!ultima) throw new ErrorEntrenamiento('El ejercicio no está en el entrenamiento')
    const nueva: Serie = {
      id: nuevoId(),
      entrenamientoId,
      ejercicioId,
      ordenEjercicio: ultima.ordenEjercicio,
      orden: ultima.orden + 1,
      tipo: 'efectiva',
      ...(ultima.pesoKg !== undefined ? { pesoKg: ultima.pesoKg } : {}),
      ...(ultima.reps !== undefined ? { reps: ultima.reps } : {}),
      ...(ultima.duracionSeg !== undefined ? { duracionSeg: ultima.duracionSeg } : {}),
    }
    await base.series.add(nueva)
  })
}

/** Quita una serie. Si era la última del ejercicio, el ejercicio sale del entrenamiento. */
export async function quitarSerie(id: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.entrenamientos, base.series, async () => {
    const serie = await obtenerSerieEnCurso(id, base)
    await base.series.delete(id)
    const restantes = (await seriesDe(serie.entrenamientoId, base)).filter((s) => s.ejercicioId === serie.ejercicioId)
    await base.series.bulkPut(restantes.map((s, i) => ({ ...s, orden: i })))
  })
}

export async function quitarEjercicioDeSesion(entrenamientoId: string, ejercicioId: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.entrenamientos, base.series, async () => {
    await obtenerEnCursoPorId(entrenamientoId, base)
    await base.series
      .where('entrenamientoId')
      .equals(entrenamientoId)
      .filter((s) => s.ejercicioId === ejercicioId)
      .delete()
  })
}

/* ── Descanso ───────────────────────────────────────────────────────────── */

export async function ajustarDescanso(entrenamientoId: string, deltaSeg: number, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.entrenamientos, async () => {
    const e = await obtenerEnCursoPorId(entrenamientoId, base)
    if (!e.descanso) return
    const fin = Math.max(Date.now(), e.descanso.fin + deltaSeg * 1000)
    await base.entrenamientos.update(entrenamientoId, { descanso: { ...e.descanso, fin } })
  })
}

export async function terminarDescanso(entrenamientoId: string, base: BaseFit = baseDefecto) {
  await base.entrenamientos.update(entrenamientoId, { descanso: undefined })
}

/* ── Terminar o descartar ───────────────────────────────────────────────── */

/**
 * Termina el entrenamiento: descarta las series sin completar y guarda la
 * hora de fin. Exige al menos una serie completada.
 */
export async function terminarEntrenamiento(
  id: string,
  opciones: { notas?: string } = {},
  base: BaseFit = baseDefecto,
): Promise<Entrenamiento> {
  return base.transaction('rw', base.entrenamientos, base.series, async () => {
    const e = await obtenerEnCursoPorId(id, base)
    const series = await seriesDe(id, base)
    const hechas = series.filter((s) => s.completadaEn !== undefined)
    if (hechas.length === 0) {
      throw new ErrorEntrenamiento('Completá al menos una serie o descartá el entrenamiento')
    }
    await base.series.bulkDelete(series.filter((s) => s.completadaEn === undefined).map((s) => s.id))
    // Renumerar ejercicios y series para que el historial quede prolijo.
    const porEjercicio = new Map<number, Serie[]>()
    for (const s of hechas) porEjercicio.set(s.ordenEjercicio, [...(porEjercicio.get(s.ordenEjercicio) ?? []), s])
    const ordenadas = [...porEjercicio.entries()].sort(([a], [b]) => a - b)
    await base.series.bulkPut(
      ordenadas.flatMap(([, lista], i) => lista.sort((a, b) => a.orden - b.orden).map((s, j) => ({ ...s, ordenEjercicio: i, orden: j }))),
    )
    const notas = opciones.notas?.trim()
    const terminado: Entrenamiento = { ...e, estado: 'terminado', fin: Date.now(), ...(notas ? { notas } : {}) }
    delete terminado.descanso
    await base.entrenamientos.put(terminado)
    return terminado
  })
}

export async function descartarEntrenamiento(id: string, base: BaseFit = baseDefecto) {
  await base.transaction('rw', base.entrenamientos, base.series, async () => {
    await obtenerEnCursoPorId(id, base)
    await base.series.where('entrenamientoId').equals(id).delete()
    await base.entrenamientos.delete(id)
  })
}

/* ── Resumen ────────────────────────────────────────────────────────────── */

export type Resumen = {
  duracionSeg: number
  seriesCompletadas: number
  ejercicios: number
  /** Suma de peso × repeticiones de las series efectivas. */
  volumenKg: number
}

export function calcularResumen(entrenamiento: Entrenamiento, series: Serie[], ahora = Date.now()): Resumen {
  const hechas = series.filter((s) => s.completadaEn !== undefined)
  return {
    duracionSeg: Math.max(0, Math.round(((entrenamiento.fin ?? ahora) - entrenamiento.inicio) / 1000)),
    seriesCompletadas: hechas.length,
    ejercicios: new Set(hechas.map((s) => s.ejercicioId)).size,
    volumenKg: Math.round(
      hechas.filter((s) => s.tipo === 'efectiva').reduce((t, s) => t + (s.pesoKg ?? 0) * (s.reps ?? 0), 0) * 10,
    ) / 10,
  }
}
