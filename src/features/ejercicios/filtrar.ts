import type { Ejercicio, Equipamiento, GrupoMuscular, OrigenEjercicio } from '../../db/tipos'
import { normalizar } from '../../lib/texto'

export type Filtros = {
  texto: string
  grupo: GrupoMuscular | null
  equipamiento: Equipamiento | null
  origen: OrigenEjercicio | 'todos'
}

export const FILTROS_INICIALES: Filtros = { texto: '', grupo: null, equipamiento: null, origen: 'todos' }

const orden = new Intl.Collator('es', { sensitivity: 'base' })

/**
 * Búsqueda por nombre (sin importar tildes, mayúsculas ni el orden de las
 * palabras) combinada con filtros por grupo, equipamiento y origen.
 * Los ejercicios archivados nunca se muestran.
 */
export function filtrarEjercicios(lista: Ejercicio[], filtros: Filtros): Ejercicio[] {
  const palabras = normalizar(filtros.texto).split(' ').filter(Boolean)
  return lista
    .filter(
      (e) =>
        !e.archivado &&
        (filtros.grupo === null || e.grupoPrincipal === filtros.grupo) &&
        (filtros.equipamiento === null || e.equipamiento === filtros.equipamiento) &&
        (filtros.origen === 'todos' || e.origen === filtros.origen) &&
        palabras.every((p) => e.nombreNormalizado.includes(p)),
    )
    .sort((a, b) => orden.compare(a.nombre, b.nombre))
}

/** Grupos que cuentan como "día de pierna". */
export const GRUPOS_PIERNA: readonly GrupoMuscular[] = ['gluteos', 'cuadriceps', 'isquiotibiales', 'aductores', 'gemelos']

/**
 * Grupos que se sugieren para un día: los elegidos y, si es un día de pierna,
 * también abductores (las abducciones se hacen en todos los días de pierna).
 */
export function gruposSugeridos(grupos: readonly GrupoMuscular[]): GrupoMuscular[] {
  const resultado = new Set(grupos)
  if (grupos.some((g) => GRUPOS_PIERNA.includes(g))) resultado.add('abductores')
  return [...resultado]
}
