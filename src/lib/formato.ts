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

/** 75 → "1:15", 3725 → "1:02:05" */
export function formatearCronometro(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

/** 2700 → "45 min", 4500 → "1 h 15 min" */
export function formatearDuracion(segundos: number): string {
  if (segundos < 60) return 'Menos de 1 min'
  const min = Math.round(segundos / 60)
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** "Noviembre de 2026" */
export function mesAnio(fecha: Date): string {
  return capitalizar(new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(fecha))
}

/** "Mié 25 nov" */
export function fechaCorta(fecha: Date): string {
  const partes = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })
    .formatToParts(fecha)
    .filter((p) => p.type !== 'literal')
    .map((p) => p.value.replace('.', ''))
  return capitalizar(partes.join(' '))
}

/** "25/11/2026" para fechas de récords */
export function fechaNumerica(fecha: Date): string {
  return new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(fecha)
}

/** 1200 → "1,2 mil" (para ejes de gráficos; igual en todos los navegadores) */
export function formatearCompacto(valor: number): string {
  if (Math.abs(valor) < 1000) return formatearNumero(Math.round(valor * 10) / 10)
  return `${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 }).format(valor / 1000)} mil`
}
