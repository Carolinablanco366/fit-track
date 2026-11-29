import { Play } from 'lucide-react'

import { Proximamente } from '../Proximamente'

export function EntrenarPage() {
  return (
    <Proximamente
      titulo="Entrenar"
      icono={Play}
      mensaje="Modo entrenamiento"
      texto="Vas a registrar peso, repeticiones y series, con temporizador de descanso y tus marcas anteriores."
    />
  )
}
