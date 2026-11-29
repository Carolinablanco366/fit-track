import { seccionesMas } from '../../app/navegacion'
import { Proximamente } from '../Proximamente'

const textos: Record<string, { mensaje: string; texto: string }> = {
  '/historial': {
    mensaje: 'Sin entrenamientos todavía',
    texto: 'Acá vas a encontrar cada sesión con su detalle, y vas a poder editarla.',
  },
  '/calendario': {
    mensaje: 'Tu calendario de actividad',
    texto: 'Cada día entrenado se va a marcar con un tono más intenso según tu actividad.',
  },
  '/cuerpo': {
    mensaje: 'Peso y medidas',
    texto: 'Registrá tu peso corporal y medidas en cm para ver su evolución.',
  },
  '/habitos': {
    mensaje: 'Agua, sueño y energía',
    texto: 'Un registro diario simple para entender cómo te sentís y cómo rendís.',
  },
  '/ejercicios': {
    mensaje: 'Biblioteca de ejercicios',
    texto: 'Unos 80 ejercicios para empezar, y la posibilidad de crear los tuyos.',
  },
  '/ajustes': {
    mensaje: 'Ajustes',
    texto: 'Objetivo semanal, descanso por defecto y copia de seguridad de tus datos.',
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
