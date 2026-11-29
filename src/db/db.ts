import Dexie, { type EntityTable } from 'dexie'

import type {
  DiaRutina,
  Ejercicio,
  EjercicioDia,
  Entrenamiento,
  Medidas,
  Meta,
  PesoCorporal,
  RegistroHabitos,
  Rutina,
  Serie,
} from './tipos'

export const NOMBRE_BASE = 'fit-by-caro'

/**
 * Base de datos local (IndexedDB). Nada sale del dispositivo.
 *
 * Relaciones:
 *   rutinas 1─N diasRutina 1─N ejerciciosDia N─1 ejercicios
 *   entrenamientos 1─N series N─1 ejercicios
 *
 * Para ampliar el esquema se agrega un nuevo `this.version(n)` con los
 * cambios y, si hace falta, un `.upgrade()` que migre los datos existentes.
 */
export class BaseFit extends Dexie {
  declare ejercicios: EntityTable<Ejercicio, 'id'>
  declare rutinas: EntityTable<Rutina, 'id'>
  declare diasRutina: EntityTable<DiaRutina, 'id'>
  declare ejerciciosDia: EntityTable<EjercicioDia, 'id'>
  declare entrenamientos: EntityTable<Entrenamiento, 'id'>
  declare series: EntityTable<Serie, 'id'>
  declare pesosCorporales: EntityTable<PesoCorporal, 'id'>
  declare medidas: EntityTable<Medidas, 'id'>
  declare habitos: EntityTable<RegistroHabitos, 'fecha'>
  declare meta: EntityTable<Meta, 'clave'>

  constructor(nombre = NOMBRE_BASE) {
    super(nombre)
    this.version(1).stores({
      ejercicios: 'id, origen, grupoPrincipal, equipamiento, nombreNormalizado, claveBiblioteca',
      rutinas: 'id, actualizadaEn',
      diasRutina: 'id, rutinaId, [rutinaId+orden]',
      ejerciciosDia: 'id, diaId, ejercicioId, [diaId+orden]',
      entrenamientos: 'id, inicio, estado, rutinaId, diaId',
      series: 'id, entrenamientoId, ejercicioId, [entrenamientoId+ordenEjercicio+orden]',
      pesosCorporales: 'id, fecha',
      medidas: 'id, fecha',
      habitos: 'fecha',
      meta: 'clave',
    })
  }
}

export const db = new BaseFit()

export function nuevoId(): string {
  return crypto.randomUUID()
}

/**
 * Pide al navegador que no borre los datos ante falta de espacio.
 * En iPhone, la app instalada en la pantalla de inicio ya queda protegida.
 */
export async function solicitarPersistencia(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
