import type { ModoRegistro } from '../../db/tipos'

/** Columnas de la tabla de series: Serie · Anterior · kg · Reps · ✓ (más angostas en pantallas chicas). */
export function columnasSeries(registro: ModoRegistro): string {
  return registro === 'peso-reps'
    ? 'grid-cols-[2rem_1fr_4.25rem_3.5rem_2.75rem] gap-2 max-[359px]:grid-cols-[1.75rem_1fr_3.5rem_3rem_2.5rem] max-[359px]:gap-1.5'
    : 'grid-cols-[2rem_1fr_5rem_2.75rem] gap-2 max-[359px]:grid-cols-[1.75rem_1fr_4rem_2.5rem] max-[359px]:gap-1.5'
}
