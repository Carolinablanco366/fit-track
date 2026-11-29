import type { Equipamiento, GrupoMuscular, ModoRegistro, Musculo, TipoEjercicio } from './tipos'

/** Textos en español para mostrar en la interfaz. */

export const NOMBRE_GRUPO: Record<GrupoMuscular, string> = {
  gluteos: 'Glúteos',
  cuadriceps: 'Cuádriceps',
  isquiotibiales: 'Isquiotibiales',
  aductores: 'Aductores',
  abductores: 'Abductores',
  gemelos: 'Gemelos',
  espalda: 'Espalda',
  pecho: 'Pecho',
  hombros: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  core: 'Abdomen y core',
}

export const NOMBRE_MUSCULO: Record<Musculo, string> = {
  'gluteo-mayor': 'Glúteo mayor',
  'gluteo-medio': 'Glúteo medio',
  cuadriceps: 'Cuádriceps',
  isquiotibiales: 'Isquiotibiales',
  aductores: 'Aductores',
  abductores: 'Abductores',
  gemelos: 'Gemelos',
  'flexores-cadera': 'Flexores de cadera',
  lumbares: 'Lumbares',
  core: 'Core',
  oblicuos: 'Oblicuos',
  dorsal: 'Dorsal',
  trapecio: 'Trapecio',
  romboides: 'Romboides',
  pecho: 'Pecho',
  'deltoides-anterior': 'Deltoides anterior',
  'deltoides-lateral': 'Deltoides lateral',
  'deltoides-posterior': 'Deltoides posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebrazos: 'Antebrazos',
}

export const NOMBRE_EQUIPAMIENTO: Record<Equipamiento, string> = {
  barra: 'Barra',
  mancuernas: 'Mancuernas',
  maquina: 'Máquina',
  polea: 'Polea',
  multipower: 'Multipower',
  kettlebell: 'Kettlebell',
  banda: 'Banda elástica',
  'peso-corporal': 'Peso corporal',
}

export const NOMBRE_TIPO: Record<TipoEjercicio, string> = {
  compuesto: 'Compuesto',
  aislamiento: 'Aislamiento',
  isometrico: 'Isométrico',
}

export const NOMBRE_REGISTRO: Record<ModoRegistro, string> = {
  'peso-reps': 'Peso y repeticiones',
  reps: 'Solo repeticiones',
  tiempo: 'Tiempo',
}
