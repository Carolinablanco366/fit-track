import { ListChecks } from 'lucide-react'

import { Proximamente } from '../Proximamente'

export function RutinasPage() {
  return (
    <Proximamente
      titulo="Rutinas"
      icono={ListChecks}
      mensaje="Tus rutinas van a vivir acá"
      texto="Vas a poder organizarlas por días y grupos musculares, con series, repeticiones y descansos."
    />
  )
}
