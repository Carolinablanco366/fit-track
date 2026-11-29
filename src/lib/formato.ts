const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

/** 82.5 → "82,5" */
export function formatearNumero(valor: number): string {
  return numero.format(valor)
}

/** "82,5" o "82.5" → 82.5. Devuelve null si no es un número válido. */
export function interpretarNumero(texto: string): number | null {
  const limpio = texto.trim().replace(/\s/g, '').replace(',', '.')
  if (limpio === '' || !/^-?\d*\.?\d+$|^-?\d+\.$/.test(limpio)) return null
  const valor = Number(limpio)
  return Number.isFinite(valor) ? valor : null
}

/** "domingo, 29 de noviembre" → "Domingo, 29 de noviembre" */
export function fechaLarga(fecha: Date): string {
  const texto = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(fecha)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** 45 → "45 s", 60 → "1 min", 90 → "1 min 30 s" */
export function formatearSegundos(segundos: number): string {
  if (segundos < 60) return `${segundos} s`
  const min = Math.floor(segundos / 60)
  const s = segundos % 60
  return s === 0 ? `${min} min` : `${min} min ${s} s`
}

export const DIAS_SEMANA_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const

/** [1, 4] → "Lun · Jue" (1 = lunes … 7 = domingo) */
export function formatearDiasSemana(dias: number[] | undefined): string {
  return [...(dias ?? [])]
    .sort((a, b) => a - b)
    .map((d) => DIAS_SEMANA_CORTOS[d - 1])
    .join(' · ')
}
