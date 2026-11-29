import { seccionesMas } from '../../app/navegacion'
import { Proximamente } from '../Proximamente'

const textos: Record<string, { mensaje: string; texto: string }> = {
  '/calendario': {
    mensaje: 'Tu calendario de actividad',
    texto: 'Cada día entrenado se va a marcar con un tono más intenso según tu actividad.',
  },
}

/** Genera las pantallas provisorias de las secciones de "Más". */
export const pantallasPendientes = [...seccionesMas.registro, ...seccionesMas.biblioteca, ...seccionesMas.app]
  .filter((d) => d.ruta in textos)
  .map((d) => {
    const { mensaje, texto } = textos[d.ruta]!
    return {
      path: d.ruta.slice(1),
      element: <Proximamente titulo={d.titulo} icono={d.icono} mensaje={mensaje} texto={texto} volver />,
    }
  })
