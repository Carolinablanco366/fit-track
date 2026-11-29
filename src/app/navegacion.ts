import {
  BookOpen,
  CalendarDays,
  ChartLine,
  Ellipsis,
  History,
  House,
  ListChecks,
  Palette,
  Play,
  Ruler,
  Settings,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react'

export type Destino = { ruta: string; titulo: string; descripcion: string; icono: LucideIcon }

/** Pestañas de la barra inferior. "Entrenar" es el botón central destacado. */
export const pestanas = [
  { ruta: '/', titulo: 'Inicio', icono: House },
  { ruta: '/rutinas', titulo: 'Rutinas', icono: ListChecks },
  { ruta: '/entrenar', titulo: 'Entrenar', icono: Play },
  { ruta: '/progreso', titulo: 'Progreso', icono: ChartLine },
  { ruta: '/mas', titulo: 'Más', icono: Ellipsis },
] as const satisfies ReadonlyArray<{ ruta: string; titulo: string; icono: LucideIcon }>

/** Secciones a las que se llega desde "Más". */
export const seccionesMas = {
  registro: [
    { ruta: '/historial', titulo: 'Historial', descripcion: 'Tus entrenamientos anteriores', icono: History },
    { ruta: '/records', titulo: 'Récords', descripcion: 'Tus mejores marcas por ejercicio', icono: Trophy },
    { ruta: '/calendario', titulo: 'Calendario', descripcion: 'Tu actividad mes a mes', icono: CalendarDays },
    { ruta: '/cuerpo', titulo: 'Cuerpo', descripcion: 'Peso corporal y medidas', icono: Ruler },
    { ruta: '/habitos', titulo: 'Hábitos', descripcion: 'Agua, sueño y energía', icono: Sparkles },
  ],
  biblioteca: [
    { ruta: '/ejercicios', titulo: 'Ejercicios', descripcion: 'Biblioteca y ejercicios propios', icono: BookOpen },
  ],
  app: [
    { ruta: '/ajustes', titulo: 'Ajustes', descripcion: 'Objetivos y copia de seguridad', icono: Settings },
    { ruta: '/estilos', titulo: 'Estilos', descripcion: 'Guía visual de componentes', icono: Palette },
  ],
} satisfies Record<string, Destino[]>

export const rutasMas: string[] = Object.values(seccionesMas)
  .flat()
  .map((d) => d.ruta)
