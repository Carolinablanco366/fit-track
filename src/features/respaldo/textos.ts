import type { EstadoCopia, ResumenDatos } from '../../db/respaldo'
import { fechaNumerica } from '../../lib/formato'

export function textoUltimaCopia(e: EstadoCopia): string {
  if (e.ultima === undefined) return 'Todavía no hiciste ninguna copia de seguridad.'
  const hace = e.dias === 0 ? 'hoy' : e.dias === 1 ? 'ayer' : `hace ${e.dias} días`
  return `Última copia: ${fechaNumerica(new Date(e.ultima))} (${hace}).`
}

export function textoRecordatorio(e: EstadoCopia): string {
  return e.ultima === undefined
    ? 'Todavía no hiciste ninguna copia de seguridad.'
    : `Hace ${e.dias} días que no hacés una copia de seguridad.`
}

export const FILAS_RESUMEN: Array<[keyof ResumenDatos, string]> = [
  ['entrenamientos', 'Entrenamientos'],
  ['series', 'Series registradas'],
  ['rutinas', 'Rutinas'],
  ['ejerciciosPropios', 'Ejercicios propios'],
  ['pesos', 'Registros de peso'],
  ['medidas', 'Registros de medidas'],
  ['diasHabitos', 'Días con hábitos'],
]
