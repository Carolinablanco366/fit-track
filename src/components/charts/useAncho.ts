import { useEffect, useRef, useState } from 'react'

/** Ancho del contenedor (se actualiza al rotar o redimensionar). */
export function useAncho<T extends HTMLElement>(inicial = 320) {
  const ref = useRef<T>(null)
  const [ancho, setAncho] = useState(inicial)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => {
      const w = el.getBoundingClientRect().width
      if (w > 0) setAncho(Math.round(w))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const obs = new ResizeObserver(medir)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return [ref, ancho] as const
}

/** Tres valores "redondos" para las líneas de guía entre min y max. */
export function guias(min: number, max: number): number[] {
  const rango = max - min || 1
  const paso = Math.pow(10, Math.floor(Math.log10(rango / 2)))
  const opciones = [1, 2, 2.5, 5, 10].map((m) => m * paso)
  const p = opciones.find((o) => rango / o <= 3) ?? opciones.at(-1)!
  const inicio = Math.ceil(min / p) * p
  const valores: number[] = []
  for (let v = inicio; v <= max + 1e-9; v += p) valores.push(Math.round(v * 100) / 100)
  return valores
}
