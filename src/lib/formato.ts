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
