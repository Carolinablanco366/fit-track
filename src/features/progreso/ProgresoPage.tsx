import { ChartLine } from 'lucide-react'

import { Proximamente } from '../Proximamente'

export function ProgresoPage() {
  return (
    <Proximamente
      titulo="Progreso"
      icono={ChartLine}
      mensaje="Tus estadísticas"
      texto="Gráficos de fuerza, volumen y frecuencia por grupo muscular, junto con tus récords personales."
    />
  )
}
